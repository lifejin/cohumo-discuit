package server

import (
	"github.com/discuitnet/discuit/core"
	"github.com/discuitnet/discuit/internal/uid"
)

// /api/search/posts [GET]
func (s *Server) searchPosts(w *responseWriter, r *request) error {
	query := r.urlQueryParams()
	limit, err := getFeedLimit(query, s.config.PaginationLimit, s.config.PaginationLimitMax)
	if err != nil {
		return err
	}

	var next *uid.ID
	nextText := query.Get("next")
	if nextText == "null" || nextText == "undefined" {
		nextText = ""
	}
	if nextText != "" {
		next = new(uid.ID)
		if err = next.UnmarshalText([]byte(nextText)); err != nil {
			return core.ErrInvalidFeedCursor
		}
	}

	set, err := core.SearchPostsByTitle(r.ctx, s.db, r.viewer, query.Get("q"), limit, next)
	if err != nil {
		return err
	}
	if set.Posts == nil {
		set.Posts = []*core.Post{}
	}

	return w.writeJSON(set)
}
