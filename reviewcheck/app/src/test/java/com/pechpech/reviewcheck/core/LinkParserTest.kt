package com.pechpech.reviewcheck.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LinkParserTest {
    private fun ok(asin: String, store: Store) = ParseResult.Ok(ProductRef(asin, store))

    @Test fun dpUs() = assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://www.amazon.com/dp/B07FZ8S74R"))

    @Test fun dpUk() = assertEquals(ok("B07FZ8S74R", Store.UK), LinkParser.parseUrl("https://www.amazon.co.uk/dp/B07FZ8S74R"))

    @Test fun titleSlugBeforeDp() = assertEquals(
        ok("B0D836988S", Store.US),
        LinkParser.parseUrl("https://www.amazon.com/CMF-Buds-Pro-2-Earbuds/dp/B0D836988S/ref=sr_1_1?th=1")
    )

    @Test fun gpProduct() = assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://www.amazon.com/gp/product/B07FZ8S74R"))

    @Test fun gpAwD() = assertEquals(ok("B07FZ8S74R", Store.UK), LinkParser.parseUrl("https://www.amazon.co.uk/gp/aw/d/B07FZ8S74R/"))

    @Test fun gpAwReviews() = assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://www.amazon.com/gp/aw/reviews/B07FZ8S74R"))

    @Test fun productReviews() = assertEquals(
        ok("B07FZ8S74R", Store.US),
        LinkParser.parseUrl("https://www.amazon.com/product-reviews/B07FZ8S74R?ie=UTF8")
    )

    @Test fun obidos() = assertEquals(
        ok("B07FZ8S74R", Store.US),
        LinkParser.parseUrl("https://www.amazon.com/exec/obidos/ASIN/B07FZ8S74R/ref=nosim")
    )

    @Test fun bareAndMobileAndSmileHosts() {
        assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://amazon.com/dp/B07FZ8S74R"))
        assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://m.amazon.com/dp/B07FZ8S74R"))
        assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://smile.amazon.com/dp/B07FZ8S74R"))
        assertEquals(ok("B07FZ8S74R", Store.UK), LinkParser.parseUrl("https://amazon.co.uk/dp/B07FZ8S74R"))
    }

    @Test fun hostIsCaseInsensitive() =
        assertEquals(ok("B07FZ8S74R", Store.UK), LinkParser.parseUrl("HTTPS://WWW.Amazon.CO.UK/dp/B07FZ8S74R"))

    @Test fun lowerCaseAsinIsUppercased() =
        assertEquals(ok("B07FZ8S74R", Store.US), LinkParser.parseUrl("https://www.amazon.com/dp/b07fz8s74r"))

    @Test fun queryStringIgnored() = assertEquals(
        ok("B07FZ8S74R", Store.US),
        LinkParser.parseUrl("https://www.amazon.com/dp/B07FZ8S74R?psc=1&ref_=ast_sto_dp_puis#reviews")
    )

    @Test fun asinTooLongIsNotAnAsin() =
        assertEquals(ParseResult.NoLink, LinkParser.parseUrl("https://www.amazon.com/dp/B07FZ8S74RXX"))

    @Test fun shortLinks() {
        for (host in listOf("a.co", "amzn.to", "amzn.eu", "amzn.com", "amzn.asia", "amzn.in")) {
            val url = "https://$host/d/abc123"
            assertEquals(host, ParseResult.NeedsResolve(url), LinkParser.parseUrl(url))
        }
    }

    @Test fun unsupportedStore() {
        assertEquals(ParseResult.UnsupportedStore("www.amazon.de"), LinkParser.parseUrl("https://www.amazon.de/dp/B07FZ8S74R"))
        assertEquals(ParseResult.UnsupportedStore("www.amazon.ca"), LinkParser.parseUrl("https://www.amazon.ca/gp/product/B07FZ8S74R"))
        assertEquals(ParseResult.UnsupportedStore("www.amazon.com.au"), LinkParser.parseUrl("https://www.amazon.com.au/dp/B07FZ8S74R"))
    }

    @Test fun notAmazonIsNoLink() =
        assertEquals(ParseResult.NoLink, LinkParser.parseUrl("https://example.com/dp/B07FZ8S74R"))

    @Test fun supportedStoreWithoutAsinIsNoLink() =
        assertEquals(ParseResult.NoLink, LinkParser.parseUrl("https://www.amazon.com/gp/cart/view.html"))

    @Test fun extractUrlFromShareTextWithTitle() {
        val text = "Check out CMF Buds Pro 2, Wireless Earbuds https://www.amazon.com/dp/B0D836988S?ref=x."
        assertEquals("https://www.amazon.com/dp/B0D836988S?ref=x", LinkParser.extractUrl(text))
        assertEquals(ok("B0D836988S", Store.US), LinkParser.parse(text))
    }

    @Test fun extractUrlTrimsTrailingPunctuation() {
        assertEquals("https://a.co/d/xyz", LinkParser.extractUrl("see (https://a.co/d/xyz)!"))
    }

    @Test fun extractUrlFirstWins() {
        assertEquals(
            "https://www.amazon.co.uk/dp/B07FZ8S74R",
            LinkParser.extractUrl("https://www.amazon.co.uk/dp/B07FZ8S74R and https://www.amazon.com/dp/B0D836988S")
        )
    }

    @Test fun noLinkInText() {
        assertNull(LinkParser.extractUrl("no link here"))
        assertEquals(ParseResult.NoLink, LinkParser.parse("no link here"))
        assertEquals(ParseResult.NoLink, LinkParser.parse(""))
    }

    @Test fun parseShortLinkInText() =
        assertEquals(ParseResult.NeedsResolve("https://a.co/d/0abcDEF"), LinkParser.parse("Cool thing https://a.co/d/0abcDEF"))
}
