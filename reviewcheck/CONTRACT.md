# ReviewCheck build contract (2026-12-04)

Native Android app, Kotlin, plain Views (no Compose), one Gradle module `app`.
Root: `reviewcheck/` in repo pech-pech/banglawar. Package `com.pechpech.reviewcheck`.
Source root: `reviewcheck/app/src/main/java/com/pechpech/reviewcheck/`. Tests: `reviewcheck/app/src/test/java/com/pechpech/reviewcheck/`.

What it does: user taps Share on a product in the Amazon app and picks ReviewCheck. A small pop-up card shows the trust-adjusted rating from Null Fake (first) or FakeFind (backup). App icon opens a history list of past checks. Stores: amazon.com and amazon.co.uk only. Private, no ads, no analytics, no accounts.

## Rules for every maker
- Touch ONLY the files listed under your name. One owner per file. Need something from another file? Use the signature below exactly; do not edit the other file.
- Do not wait for anyone, do not ask questions. Unsure = pick the simplest thing, add a line `// admin default: ...`.
- Kotlin only. Libraries allowed: OkHttp 4.x (`okhttp3`), kotlinx-coroutines-android, AndroidX core-ktx, appcompat, lifecycle-viewmodel-ktx / lifecycle-runtime-ktx, activity-ktx, recyclerview, Google Material (`com.google.android.material`), `org.json` (Android built-in; unit tests get `org.json:json` as testImplementation), JUnit 4. No Jsoup, no Room, no Compose, no Hilt, no Retrofit.
- `core/` and `source/` classes must not import `android.*` (so they run in plain JVM unit tests). Parsing is done with regex on HTML/text.
- minSdk 26, compileSdk 36, targetSdk 36, JVM target 17.
- No Gradle is available to you unless you are Maker F. Self-test = re-read your code against this contract, and write JUnit tests that the integrator will run.
- Return: file paths + 3 lines (done / guesses made / known gaps).

## Shared types (owner: Maker A, file `core/Model.kt`), exact text

```kotlin
package com.pechpech.reviewcheck.core

enum class Store(val host: String, val nullFakeSlug: String, val fakeFindSlug: String, val label: String) {
    US("www.amazon.com", "us", "us", "amazon.com"),
    UK("www.amazon.co.uk", "gb", "uk", "amazon.co.uk")
}

data class ProductRef(val asin: String, val store: Store) {
    val amazonUrl: String get() = "https://${store.host}/dp/$asin"
}

sealed class ParseResult {
    data class Ok(val ref: ProductRef) : ParseResult()
    data class NeedsResolve(val shortUrl: String) : ParseResult()
    data class UnsupportedStore(val host: String) : ParseResult()
    object NoLink : ParseResult()
}

data class Rating(
    val source: String,            // "Null Fake" or "FakeFind"
    val adjustedRating: Double?,   // 0.0-5.0
    val amazonRating: Double?,     // 0.0-5.0
    val reviewCount: Int?,         // Amazon review count if known
    val grade: String?,            // "A".."F" (Null Fake)
    val trustScore: Int?,          // 1..10 (FakeFind)
    val fakePercent: Double?,      // 0..100 (Null Fake)
    val analyzedOn: String?,       // as shown by the source, e.g. "Nov 8, 2026" or "2026-12-04"
    val title: String?,            // product title
    val reportUrl: String
)

sealed class SourceResult {
    data class Found(val rating: Rating) : SourceResult()
    data class NoGrade(val source: String, val reportUrl: String?, val reason: String) : SourceResult()
    data class Error(val source: String, val reportUrl: String?, val message: String, val httpCode: Int?) : SourceResult()
}

interface RatingSource {
    val name: String
    /** Page a human can open in a browser for this product (may be a search/analyze page). */
    fun browserUrl(ref: ProductRef): String
    suspend fun fetch(ref: ProductRef, log: DebugLog, onProgress: (String) -> Unit = {}): SourceResult
}

class DebugLog {
    private val lines = mutableListOf<String>()
    @Synchronized fun add(line: String) { lines.add(line) }
    @Synchronized fun text(): String = lines.joinToString("\n")
}

sealed class CheckOutcome {
    data class Success(val ref: ProductRef, val rating: Rating) : CheckOutcome()
    data class NoGrade(val ref: ProductRef, val nullFakeUrl: String, val fakeFindUrl: String) : CheckOutcome()
    data class Unsupported(val host: String) : CheckOutcome()
    object NoLink : CheckOutcome()
    data class Failed(val ref: ProductRef?, val message: String) : CheckOutcome()
}
```

## Files and owners

### Maker A: links + pipeline
- `core/Model.kt` (text above, verbatim)
- `core/LinkParser.kt`
  ```kotlin
  object LinkParser {
      fun extractUrl(text: String): String?          // first http(s) URL in shared text, trailing punctuation trimmed
      fun parse(sharedText: String): ParseResult     // extractUrl then parseUrl; NoLink if none
      fun parseUrl(url: String): ParseResult
  }
  ```
  Rules: ASIN = 10 chars `[A-Z0-9]{10}` taken from path forms `/dp/ASIN`, `/gp/product/ASIN`, `/gp/aw/d/ASIN`, `/gp/aw/reviews/ASIN`, `/product-reviews/ASIN`, `/exec/obidos/ASIN/ASIN`, also with a title slug before `/dp/`. Hosts: `amazon.com`, `www.amazon.com`, `smile.amazon.com`, `m.amazon.com` = US; same with `.co.uk` = UK. Any other `amazon.<tld>` host with an ASIN = `UnsupportedStore(host)`. Short hosts `a.co`, `amzn.to`, `amzn.eu`, `amzn.com`, `amzn.asia`, `amzn.in` = `NeedsResolve(url)`. Case-insensitive host; upper-case the ASIN.
- `core/ShortLinkResolver.kt`
  ```kotlin
  class ShortLinkResolver(private val client: okhttp3.OkHttpClient) {
      /** Follows up to 6 redirects by hand (GET, no auto-follow). Returns the first URL that LinkParser.parseUrl
          reads as Ok or UnsupportedStore, else the last URL seen, else null. Blocking IO runs on Dispatchers.IO. */
      suspend fun resolve(shortUrl: String, log: DebugLog): String?
  }
  ```
- `core/Http.kt`
  ```kotlin
  object Http {
      const val USER_AGENT = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"
      val client: okhttp3.OkHttpClient    // 15 s connect, 30 s read, followRedirects true, adds USER_AGENT + Accept-Language en
      val noRedirectClient: okhttp3.OkHttpClient  // same but followRedirects false / followSslRedirects false
  }
  ```
- `core/CheckRunner.kt`
  ```kotlin
  class CheckRunner(
      private val resolver: ShortLinkResolver,
      private val sources: List<RatingSource>,   // order = priority: Null Fake, then FakeFind
      private val log: DebugLog
  ) {
      suspend fun run(sharedText: String, onProgress: (String) -> Unit = {}): CheckOutcome
  }
  ```
  Flow: log `shared: <raw text>`; parse; if NeedsResolve then resolve and parseUrl again; Unsupported/NoLink returned as is. For each source in order: `onProgress("Checking <name>...")`, fetch; first `Found` wins = Success. If none Found: if every result is `Error` then `Failed(ref, "<messages joined>")`, else `NoGrade(ref, sources[0].browserUrl(ref), sources[1].browserUrl(ref))`. Log every step (asin, store, each result). Never throws: catch and return Failed.
- Tests: `core/LinkParserTest.kt` (at least 15 cases: each path form, both stores, short links, text with title before the link, unsupported store, no link, lower-case asin, query strings), `core/CheckRunnerTest.kt` (fake sources: first found; first no-grade second found; both no-grade; both error). Use `kotlinx.coroutines.runBlocking` in tests.

### Maker B: Null Fake source
- `source/NullFakeSource.kt`: `class NullFakeSource(private val client: okhttp3.OkHttpClient) : RatingSource` with `name = "Null Fake"`.
  - `browserUrl(ref)` = `https://nullfake.com/amazon/${ref.store.nullFakeSlug}/${ref.asin}`
  - `fetch`: GET that URL (redirects followed to the slug URL). HTTP 404 = `NoGrade("Null Fake", url, "not analyzed yet")`. Other non-200 = Error with httpCode. 200 = `NullFakeParser.parse(html, finalUrl)`. IOException = Error. Log URL + status.
- `source/NullFakeParser.kt`: `object NullFakeParser { fun parse(html: String, reportUrl: String): SourceResult }`
  Observed live page (2026-12-04), inside `<div id="analysis-results" ...>`:
  ```html
  <div class="text-center p-6 rounded-lg bg-green-100"> <div class="text-4xl font-bold text-green-600 mb-2"> A </div> <div class="text-sm text-gray-600">Authenticity Grade</div> </div>
  ... <div class="text-2xl font-bold text-gray-900">5.00%</div> <div class="text-sm text-gray-600">Fake Reviews</div>
  ... <div class="text-2xl font-bold text-gray-900">4.80</div> <div class="text-sm text-gray-600">Original Rating</div>
  ... <div class="text-2xl font-bold text-green-600">4.70</div> <div class="text-sm text-gray-600">Adjusted Rating</div>
  ```
  Colour classes vary by grade, so match on the label: the value is the text of the `<div>` just before the label `<div>`. Robust approach: strip tags to text tokens, then take the token before each label ("Authenticity Grade", "Fake Reviews", "Original Rating", "Adjusted Rating"). Page text also has `ASIN: B0D836988S` and `Analysis Date: Nov 8, 2026`; `<title>` like `CMF Buds Pro 2 Wireless Earbud Review Verification: 5.00% Fake | Grade A Trust Score`; product title is the page `<h1>` (fall back to JSON-LD `"name"`). Meta description contains `reveals 5.00% fake reviews out of 10 analyzed`.
  No-grade page (seen for Echo Dot B07FZ8S74R): grade `U`, `0.00%`, Original `0.00`, Adjusted `0.00`, text "No reviews could be extracted for analysis". Rule: grade not in A..F, or adjusted rating is 0.0 or missing = `NoGrade("Null Fake", reportUrl, "no reviews extracted")`. Missing `analysis-results` block = NoGrade with reason "page format not recognised".
  Found = `Rating(source="Null Fake", adjustedRating, amazonRating=original, reviewCount=null, grade, trustScore=null, fakePercent, analyzedOn, title, reportUrl)`.
- Tests: `source/NullFakeParserTest.kt` with HTML fixtures as Kotlin raw strings in `source/NullFakeFixtures.kt` (test source set): graded page (values above), grade-U page, garbage page. Build the fixtures from the snippet above with realistic surrounding markup (nav, h1, ASIN line, Analysis Date line).

### Maker C: FakeFind source
- `source/FakeFindSource.kt`: `class FakeFindSource(private val client: okhttp3.OkHttpClient) : RatingSource` with `name = "FakeFind"`.
  - `browserUrl(ref)` = `https://fakefind.ai/analyze?url=` + URL-encoded `ref.amazonUrl` (this page auto-starts analysis in a browser).
  - Observed live API (2026-12-04):
    - `POST https://fakefind.ai/api/analyze`, header `content-type: application/json`, body `{"url":"https://www.amazon.com/dp/B07FZ8S74R"}`. For an already analysed product: `200 {"status":"ready","path":"/amazon/us/B07FZ8S74R/echo-dot-3rd-gen-2018-release-smart-speaker-with"}`.
    - For a new product the browser lands on `/amazon/us/<ASIN>/<slug>?job=<uuid>` and polls `GET https://fakefind.ai/api/jobs/<uuid>` which returns e.g. `{"status":"done","stage":"done","progress":{},"error":null,"path":"/amazon/us/B0D836988S/cmf-buds-pro-2-wireless-earbuds-with-smart-dial-50db"}`. The exact POST response for the queued case was NOT captured. Code defensively: read the job id from any of the JSON keys `job`, `jobId`, `job_id`, `id`, or from a `job=` query parameter inside `path` / `url` / `redirect`. Log the raw response body (first 500 chars) so the real shape shows up in Copy report.
    - Poll every 3 s, up to 90 s. `onProgress("FakeFind analysing... <stage>")`. `status` done/ready + path = fetch page. Non-null `error` or status failed/error = `NoGrade("FakeFind", browserUrl, error text)`. Timeout = `NoGrade(..., "still analysing, try again")`.
    - Result page `GET https://fakefind.ai<path>` is server-rendered. Slug is required (no slug = 404), so always use the `path` from the API.
  - HTTP 4xx/5xx from the API = Error with httpCode. IOException = Error.
- `source/FakeFindParser.kt`: `object FakeFindParser { fun parse(html: String, reportUrl: String): SourceResult }`
  Observed: body text with tags replaced by `|` reads
  `...|Analyzed |just now|Trust Score|Review Grade|Trust Score| (opens Amazon)|How much you can trust ... manipulated.|10|/10|Switch to letter grade|Amazon Rating|(|3,552|)| (opens Amazon)|4.3|FakeFind Rating| (opens Amazon)|Amazon's star rating recalculated ... think.|4.3|Buy on Amazon...`
  Apostrophes may arrive as `&#x27;`. JSON-LD on the page: `{"@type":"Product","name":"<title>",...,"review":{"@type":"Review",...,"datePublished":"2026-12-04","reviewBody":"...","reviewRating":{"@type":"Rating","ratingValue":10,"bestRating":10,"worstRating":1}}}`. Meta description: `Trust Score 10/10. <summary>`.
  Parse: strip `<script>`, `<style>`, `<svg>` blocks and tags to `|`-separated tokens. trustScore = integer token before `/10` after "Trust Score" (fallback JSON-LD ratingValue, fallback meta description). After "Amazon Rating": review count = digits-with-commas token in brackets, amazonRating = next token matching `\d\.\d`. After "FakeFind Rating": adjustedRating = next token matching `^\d\.\d$`. title from JSON-LD Product `name` (fallback `<title>` before " – "). analyzedOn from JSON-LD `datePublished`.
  Error page text: "We Couldn't Finish This Analysis" = NoGrade with the sentence that follows. No "FakeFind Rating" found = NoGrade "page format not recognised".
  Found = `Rating(source="FakeFind", adjustedRating, amazonRating, reviewCount, grade=null, trustScore, fakePercent=null, analyzedOn, title, reportUrl)`.
- Tests: `source/FakeFindParserTest.kt` + `source/FakeFindFixtures.kt` (test source set): result page, error page, garbage; plus a test of the job-id extraction helper (make it an `internal fun extractJobId(json: String): String?` in FakeFindSource.kt, and `internal fun extractPath(json: String): String?`).

### Maker D: share pop-up card
- `ui/ShareActivity.kt`, `ui/ShareViewModel.kt`, `res/layout/activity_share.xml`, `res/values/strings_share.xml`
- `ShareActivity : AppCompatActivity` uses theme `@style/Theme.ReviewCheck.Dialog` (declared by Maker F). Reads `Intent.ACTION_SEND` `EXTRA_TEXT` (also accept `EXTRA_SUBJECT` appended, and `intent.dataString` for ACTION_VIEW). Handles `onNewIntent`.
- `ShareViewModel : ViewModel` builds `DebugLog`, `CheckRunner(ShortLinkResolver(Http.noRedirectClient), listOf(NullFakeSource(Http.client), FakeFindSource(Http.client)), log)`, runs it in `viewModelScope`, exposes `StateFlow<UiState>` (`Loading(progress: String)`, `Done(outcome: CheckOutcome)`). Survives rotation and fold/unfold. On Success or NoGrade it saves a `HistoryEntry` through `HistoryStore(applicationContext).add(...)` (use `AndroidViewModel`).
- Card layout, single column, max width 480dp, works at 344dp wide, scrolls if short:
  - Success: product title (2 lines max), adjusted rating very large (e.g. "4.3") with label "Adjusted rating", then rows: "Amazon rating 4.7 (1,037,128)", "Grade A" or "Trust 10/10", "Fake reviews 5.00%" (hide rows whose value is null), "Checked <analyzedOn>", "Source: <source>". Buttons: "Open full report" (opens rating.reportUrl in browser), "Copy report", "Close".
  - Loading: spinner + progress text.
  - NoGrade: "No grade yet" + one line reason, buttons "Open Null Fake", "Open FakeFind", "Retry", "Copy report", "Close".
  - Unsupported: "Store not supported: <host>. ReviewCheck handles amazon.com and amazon.co.uk." + Copy report + Close.
  - NoLink: "No Amazon link found in shared text." + Copy report + Close.
  - Failed: message + Retry + Copy report + Close.
- Copy report = clipboard text: `ReviewCheck <BuildConfig.VERSION_NAME>` + outcome summary + `log.text()`.
- All user-visible strings in `strings_share.xml`.

### Maker E: history
- `history/HistoryEntry.kt`, `history/HistoryStore.kt`, `ui/MainActivity.kt`, `ui/HistoryAdapter.kt`, `res/layout/activity_main.xml`, `res/layout/item_history.xml`, `res/values/strings_main.xml`
  ```kotlin
  package com.pechpech.reviewcheck.history
  data class HistoryEntry(
      val timeMs: Long, val asin: String, val storeLabel: String, val title: String?,
      val source: String?, val adjustedRating: Double?, val amazonRating: Double?,
      val grade: String?, val trustScore: Int?, val fakePercent: Double?,
      val reportUrl: String?, val amazonUrl: String, val noGrade: Boolean
  ) {
      fun toJson(): org.json.JSONObject
      companion object {
          fun fromJson(o: org.json.JSONObject): HistoryEntry
          fun from(outcome: com.pechpech.reviewcheck.core.CheckOutcome, nowMs: Long): HistoryEntry?  // Success and NoGrade only, else null
      }
  }
  class HistoryStore(context: android.content.Context) {
      fun all(): List<HistoryEntry>      // newest first
      fun add(entry: HistoryEntry)       // newest first, same asin+storeLabel replaces the old row, cap 200
      fun delete(timeMs: Long)
      fun clear()
  }
  ```
  Storage: `filesDir/history.json` (JSON array), synchronized, corrupt file = empty list.
- `MainActivity : AppCompatActivity`, theme `@style/Theme.ReviewCheck`, launcher. Top: text field "Paste Amazon link" + "Check" button (starts `ShareActivity` with `ACTION_SEND`, `text/plain`, `EXTRA_TEXT`). Below: RecyclerView of history, each row: title (2 lines), big adjusted rating or "No grade", small line "Amazon 4.7 · Grade A · amazon.com · 4 Dec". Tap row = open reportUrl (or amazonUrl) in browser. Long-press = delete that row (confirm dialog). Menu or button "Clear history" (confirm). Empty state text: "Share a product from the Amazon app to ReviewCheck." Reload list in `onResume`. Single column, max width 480dp content, works at 344dp.
- Tests: `history/HistoryEntryTest.kt` (toJson/fromJson round trip incl. nulls; `from()` for Success, NoGrade, others null).

### Maker F: Gradle project + manifest + Mac build
- `reviewcheck/settings.gradle.kts`, `reviewcheck/build.gradle.kts`, `reviewcheck/gradle.properties`, `reviewcheck/gradle/libs.versions.toml` (optional), `reviewcheck/gradlew`, `reviewcheck/gradlew.bat`, `reviewcheck/gradle/wrapper/*`, `reviewcheck/.gitignore`, `reviewcheck/app/build.gradle.kts`, `reviewcheck/app/proguard-rules.pro`, `reviewcheck/app/src/main/AndroidManifest.xml`, `res/values/strings.xml` (only `app_name` = "ReviewCheck"), `res/values/themes.xml`, `res/values-night/themes.xml`, `res/values/colors.xml`, launcher icon (adaptive, vector only: `res/drawable/ic_launcher_foreground.xml`, `res/mipmap-anydpi-v26/ic_launcher.xml`, background colour), `reviewcheck/build-mac.sh`, `reviewcheck/README.md`.
- applicationId `com.pechpech.reviewcheck`, versionCode 1, versionName "0.1.0", `buildFeatures { buildConfig = true }`. Release build: minify off. Signing: release signingConfig reads `RC_KEYSTORE`, `RC_KEYSTORE_PASSWORD`, `RC_KEY_ALIAS`, `RC_KEY_PASSWORD` from environment / `~/.gradle/gradle.properties` / a git-ignored `keystore.properties`; if absent, release falls back to the debug signing config so the build never fails.
- Manifest: `INTERNET` permission. `ui.MainActivity` exported launcher. `ui.ShareActivity` exported, `android:theme="@style/Theme.ReviewCheck.Dialog"`, `android:excludeFromRecents="true"`, `android:taskAffinity=""`, `android:launchMode="singleTop"`, `android:label="ReviewCheck"`, intent filter `ACTION_SEND` + `CATEGORY_DEFAULT` + mimeType `text/plain`. Do not set `resizeableActivity` or screen orientation. `android:usesCleartextTraffic="false"`.
- Themes: `Theme.ReviewCheck` (parent `Theme.Material3.DayNight.NoActionBar`), `Theme.ReviewCheck.Dialog` (parent `Theme.Material3.DayNight.Dialog`, `windowNoTitle`, `windowMinWidthMajor/Minor` about 90%, rounded, close on touch outside).
- Toolchain: use versions that are verifiably current and work together. Reported on 2026-12-04: Gradle 9.9.3, AGP 9.5.3, JDK 21 in the cloud container, SDK platform 36, build-tools 36.x. VERIFY by really building; if a version does not resolve, step down to one that does and note it in README. Install the Android SDK in the cloud container under `/opt/android-sdk` or `$HOME/android-sdk` (cmdline-tools from dl.google.com; the proxy CA is already in the Java trust store) and prove `./gradlew :app:assembleDebug` works on a scratch copy holding your files plus stub `MainActivity`/`ShareActivity`. Leave the SDK installed and write its path into README for the integrator (`local.properties` is git-ignored).
- `build-mac.sh`: builds release APK (falls back to debug signing as above), creates the keystore on first run at `~/Downloads/builds/reviewcheck-release.keystore` if missing (keytool, random password stored in `~/Downloads/builds/reviewcheck-keystore.properties`, chmod 600, never in the repo), then copies the APK to `~/Downloads/builds/ReviewCheck-<versionName>.apk` and prints its path and SHA-256. Finds the SDK via `ANDROID_HOME`, `~/Library/Android/sdk`, or the Homebrew cmdline-tools location.

### Integrator (after all makers)
Merge check, `./gradlew :app:testDebugUnitTest :app:assembleDebug` in the cloud, fix compile/test breaks with minimal edits, one QA pass (blockers only), commit + push.
