package com.pechpech.reviewcheck.source

object NullFakeFixtures {
    val GRADED = """
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>CMF Buds Pro 2 Wireless Earbud Review Verification: 5.00% Fake | Grade A Trust Score</title>
<meta name="description" content="Analysis of CMF Buds Pro 2 reveals 5.00% fake reviews out of 10 analyzed.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"CMF Buds Pro 2"}</script>
<style>.x { color: red; }</style>
</head>
<body>
<nav class="flex"><a href="/">Null Fake</a> <a href="/pricing">Pricing</a></nav>
<main>
<h1 class="text-3xl font-bold">CMF Buds Pro 2 Wireless Earbud, Smart Dial &amp; ANC 50dB</h1>
<p class="text-sm">ASIN: B0D836988S</p>
<p class="text-sm">Analysis Date: Nov 8, 2026</p>
<div id="analysis-results" class="space-y-4">
  <div class="text-center p-6 rounded-lg bg-green-100"> <div class="text-4xl font-bold text-green-600 mb-2"> A </div> <div class="text-sm text-gray-600">Authenticity Grade</div> </div>
  <div class="grid grid-cols-3 gap-4">
    <div class="text-center"><div class="text-2xl font-bold text-gray-900">5.00%</div> <div class="text-sm text-gray-600">Fake Reviews</div></div>
    <div class="text-center"><div class="text-2xl font-bold text-gray-900">4.80</div> <div class="text-sm text-gray-600">Original Rating</div></div>
    <div class="text-center"><div class="text-2xl font-bold text-green-600">4.70</div> <div class="text-sm text-gray-600">Adjusted Rating</div></div>
  </div>
</div>
</main>
<footer><a href="/privacy">Privacy</a></footer>
</body>
</html>
""".trimIndent()

    val GRADE_U = """
<!DOCTYPE html>
<html lang="en">
<head><title>Echo Dot Review Verification: 0.00% Fake | Grade U Trust Score</title></head>
<body>
<nav><a href="/">Null Fake</a></nav>
<h1>Echo Dot (3rd Gen) Smart speaker with Alexa</h1>
<p>ASIN: B07FZ8S74R</p>
<p>Analysis Date: Dec 4, 2026</p>
<div id="analysis-results" class="space-y-4">
  <div class="text-center p-6 rounded-lg bg-gray-100"> <div class="text-4xl font-bold text-gray-600 mb-2"> U </div> <div class="text-sm text-gray-600">Authenticity Grade</div> </div>
  <div class="text-2xl font-bold text-gray-900">0.00%</div> <div class="text-sm text-gray-600">Fake Reviews</div>
  <div class="text-2xl font-bold text-gray-900">0.00</div> <div class="text-sm text-gray-600">Original Rating</div>
  <div class="text-2xl font-bold text-gray-600">0.00</div> <div class="text-sm text-gray-600">Adjusted Rating</div>
  <p>No reviews could be extracted for analysis</p>
</div>
</body>
</html>
""".trimIndent()

    val GARBAGE = """
<html><head><title>Oops</title></head>
<body><h1>Something went wrong</h1><p>Please try again later.</p></body></html>
""".trimIndent()

    /** Same graded layout but different attribute order, extra whitespace, a worse grade. */
    val GRADED_C_REORDERED = """
<html><body>
<h1>
   Widget &#x27;Pro&#39; &quot;Max&quot; &lt;2&gt;
</h1>
<section class='r' id = 'analysis-results'>
<div class="bg-yellow-100 text-center">
  <div class="text-yellow-600 text-4xl">
     C
  </div>
  <div class="text-sm">Authenticity Grade</div>
</div>
<div class="x"><span>31.50%</span></div><div class="y">Fake Reviews</div>
<div class="x">4.50</div><div class="y">Original Rating</div>
<div class="x">3.60</div><div class="y">Adjusted Rating</div>
</section>
<p>Analysis Date:</p><p>Dec 1, 2026</p>
</body></html>
""".trimIndent()
}
