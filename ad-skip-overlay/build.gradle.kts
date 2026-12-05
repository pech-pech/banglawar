// AGP 9 has built-in Kotlin support: do NOT apply org.jetbrains.kotlin.android (AGP 9 rejects it).
plugins {
    id("com.android.application") version "9.5.3" apply false
}
