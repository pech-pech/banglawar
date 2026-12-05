package com.pechpech.reviewcheck.source

object FakeFindFixtures {

    val RESULT_PAGE = """
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Echo Dot (3rd Gen) Smart Speaker &ndash; FakeFind</title>
<meta name="description" content="Trust Score 10/10. Reviews look genuine and the Amazon&#x27;s rating holds up."/>
<style>.x{color:red}</style>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Echo Dot (3rd Gen, 2018 release) - Smart speaker with Alexa &amp; more","review":{"@type":"Review","author":{"@type":"Organization","name":"FakeFind"},"datePublished":"2026-12-04","reviewBody":"Looks fine","reviewRating":{"@type":"Rating","ratingValue":10,"bestRating":10,"worstRating":1}}}</script>
<script>window.__NEXT_DATA__ = {"a":"Trust Score 3/10"};</script>
</head><body>
<nav><a href="/">FakeFind</a><a href="/about">About</a></nav>
<main><h1>Echo Dot (3rd Gen)</h1>
<div>Analyzed <span>just now</span></div>
<div><span>Trust Score</span><span>Review Grade</span></div>
<a href="https://www.amazon.com/dp/B07FZ8S74R">Trust Score</a><span> (opens Amazon)</span>
<p>How much you can trust the reviews, from 1 to 10, higher means less manipulated.</p>
<div class="big"><svg width="10" height="10"><path d="M0 0"/></svg>10<span>/10</span></div>
<button>Switch to letter grade</button>
<div><span>Amazon Rating</span><span>(</span><span>3,552</span><span>)</span><span> (opens Amazon)</span></div>
<div class="r">4.3</div>
<div>FakeFind Rating<span> (opens Amazon)</span></div>
<p>Amazon&#x27;s star rating recalculated to weigh trusted reviews more, our best guess of what real buyers think.</p>
<div class="r">4.3</div>
<a href="https://www.amazon.com/dp/B07FZ8S74R">Buy on Amazon</a>
</main></body></html>
""".trimIndent()

    val ERROR_PAGE = """
<!DOCTYPE html><html><head><title>FakeFind</title></head><body>
<nav><a href="/">FakeFind</a></nav>
<main><h1>We Couldn&#x27;t Finish This Analysis</h1>
<p>Amazon blocked the request while we were collecting reviews.</p>
<a href="/">Try another product</a></main></body></html>
""".trimIndent()

    val GARBAGE_PAGE = "<html><body><h1>Hello</h1><p>Nothing to see 4.5 here</p></body></html>"

    /** Result page with no JSON-LD and no meta description: exercises token and title fallbacks. */
    val RESULT_PAGE_NO_JSONLD = """
<html><head><title>Cool Gadget &ndash; FakeFind</title></head><body>
<div>Trust Score</div><div>7</div><div>/10</div>
<div>Amazon Rating</div><div>(</div><div>12</div><div>)</div><div>3.9</div>
<div>FakeFind Rating</div><div>3.1</div>
</body></html>
""".trimIndent()
}
