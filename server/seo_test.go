package server

import (
	"strings"
	"testing"

	"golang.org/x/net/html"
)

func TestAppendBreadcrumbJSONLDEscapesContent(t *testing.T) {
	doc, err := html.Parse(strings.NewReader("<html><head></head><body></body></html>"))
	if err != nil {
		t.Fatal(err)
	}

	appendBreadcrumbJSONLD(doc, seoSiteURL, `humor</script>`, "")

	var output strings.Builder
	if err := html.Render(&output, doc); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(output.String(), `humor</script>`) {
		t.Fatal("structured data contains an unescaped closing script tag")
	}
}

func TestMetaDescription(t *testing.T) {
	if got := metaDescription("첫째 줄\n\n둘째   줄", 20); got != "첫째 줄 둘째 줄" {
		t.Fatalf("unexpected whitespace normalization: %q", got)
	}
	if got := metaDescription("가나다라마바사", 4); got != "가나다라…" {
		t.Fatalf("unexpected rune truncation: %q", got)
	}
}

func TestShouldNoIndex(t *testing.T) {
	if !shouldNoIndex("/settings/profile") {
		t.Fatal("settings subpage must be noindex")
	}
	if shouldNoIndex("/humor/post/12345678") {
		t.Fatal("public post must remain indexable")
	}
}

func TestPublicStaticPaths(t *testing.T) {
	if !isPublicStaticPath("/communities") {
		t.Fatal("communities page must remain indexable")
	}
	if !isPublicStaticPath("/rights-report") {
		t.Fatal("rights report page must remain indexable")
	}
	if isPublicStaticPath("/does-not-exist") {
		t.Fatal("unknown page must not be treated as a public static route")
	}
}
