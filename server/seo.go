package server

import (
	"encoding/xml"
	"log"
	"net/http"
	"net/url"
	"strings"
	"time"

	"golang.org/x/net/html"
)

const (
	seoSiteURL       = "https://cohumo.com"
	maxSitemapURLs   = 5000
	staticSitemapURL = 7
)

type sitemapURLSet struct {
	XMLName xml.Name     `xml:"urlset"`
	Xmlns   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

type sitemapURL struct {
	Location string `xml:"loc"`
	LastMod  string `xml:"lastmod,omitempty"`
}

func (s *Server) serveSitemap(w http.ResponseWriter, r *http.Request) {
	urls := []sitemapURL{
		{Location: seoSiteURL + "/"},
		{Location: seoSiteURL + "/communities"},
		{Location: seoSiteURL + "/about"},
		{Location: seoSiteURL + "/guidelines"},
		{Location: seoSiteURL + "/terms"},
		{Location: seoSiteURL + "/privacy-policy"},
		{Location: seoSiteURL + "/rights-report"},
	}

	rows, err := s.db.QueryContext(r.Context(), `
		SELECT name, created_at
		FROM communities
		WHERE deleted_at IS NULL
		ORDER BY created_at DESC
		LIMIT ?`, maxSitemapURLs-staticSitemapURL)
	if err != nil {
		http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
		log.Printf("Error querying communities for sitemap: %v\n", err)
		return
	}
	for rows.Next() {
		var name string
		var createdAt time.Time
		if err := rows.Scan(&name, &createdAt); err != nil {
			rows.Close()
			http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
			return
		}
		urls = append(urls, sitemapURL{
			Location: seoSiteURL + "/" + url.PathEscape(name),
			LastMod:  createdAt.Format("2006-01-02"),
		})
	}
	if err := rows.Close(); err != nil {
		log.Printf("Error closing community sitemap rows: %v\n", err)
	}
	if err := rows.Err(); err != nil {
		http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
		return
	}

	postLimit := maxSitemapURLs - len(urls)
	if postLimit < 0 {
		postLimit = 0
	}
	postRows, err := s.db.QueryContext(r.Context(), `
		SELECT communities.name, posts.public_id, COALESCE(posts.edited_at, posts.created_at)
		FROM posts
		INNER JOIN communities ON communities.id = posts.community_id
		WHERE posts.deleted = FALSE AND communities.deleted_at IS NULL
		ORDER BY posts.created_at DESC
		LIMIT ?`, postLimit)
	if err != nil {
		http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
		log.Printf("Error querying posts for sitemap: %v\n", err)
		return
	}
	defer postRows.Close()
	for postRows.Next() {
		var community, publicID string
		var modifiedAt time.Time
		if err := postRows.Scan(&community, &publicID, &modifiedAt); err != nil {
			http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
			return
		}
		urls = append(urls, sitemapURL{
			Location: seoSiteURL + "/" + url.PathEscape(community) + "/post/" + url.PathEscape(publicID),
			LastMod:  modifiedAt.Format("2006-01-02"),
		})
	}
	if err := postRows.Err(); err != nil {
		http.Error(w, "Unable to generate sitemap", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=600")
	w.Write([]byte(xml.Header))
	if err := xml.NewEncoder(w).Encode(sitemapURLSet{
		Xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9",
		URLs:  urls,
	}); err != nil {
		log.Printf("Error encoding sitemap: %v\n", err)
	}
}

func appendBreadcrumbJSONLD(doc *html.Node, siteURL, community, postTitle string) {
	items := []map[string]any{
		{"@type": "ListItem", "position": 1, "name": "홈", "item": siteURL + "/"},
		{"@type": "ListItem", "position": 2, "name": community, "item": siteURL + "/" + url.PathEscape(community)},
	}
	if postTitle != "" {
		items = append(items, map[string]any{"@type": "ListItem", "position": 3, "name": postTitle})
	}
	appendJSONLD(doc, map[string]any{
		"@context":        "https://schema.org",
		"@type":           "BreadcrumbList",
		"itemListElement": items,
	})
}

func shouldNoIndex(path string) bool {
	for _, prefix := range []string{
		"/admin", "/login", "/moderating", "/notifications", "/search", "/settings", "/subscriptions",
	} {
		if path == prefix || strings.HasPrefix(path, prefix+"/") {
			return true
		}
	}
	return false
}

func isPublicStaticPath(path string) bool {
	switch path {
	case "/all", "/communities", "/markdown_guide", "/moderator-guidelines", "/rights-report":
		return true
	default:
		return false
	}
}

func metaDescription(body string, limit int) string {
	text := strings.Join(strings.Fields(body), " ")
	runes := []rune(text)
	if len(runes) <= limit {
		return text
	}
	return strings.TrimSpace(string(runes[:limit])) + "…"
}
