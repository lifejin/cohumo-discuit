package core

import (
	"context"
	"database/sql"
	"fmt"
	"regexp"
	"strings"
	"unicode"

	"github.com/discuitnet/discuit/internal/uid"
)

const MinPostSearchQueryLength = 2

var titleSearchExtensionPattern = regexp.MustCompile(`(?i)\.(jpg|jpeg|png|gif|webp|mp4|webm)$`)

func NormalizePostSearchTitle(title string) string {
	text := strings.ToLower(strings.TrimSpace(title))
	text = titleSearchExtensionPattern.ReplaceAllString(text, "")

	var b strings.Builder
	for _, r := range text {
		if r == 'ㅋ' || r == 'ㅎ' || r == 'ㅠ' || r == 'ㅜ' {
			continue
		}
		if unicode.IsSpace(r) || unicode.IsPunct(r) || unicode.IsSymbol(r) {
			continue
		}
		b.WriteRune(unicode.ToLower(r))
	}
	return b.String()
}

func SearchPostsByTitle(ctx context.Context, db *sql.DB, viewer *uid.ID, queryText string, limit int, next *uid.ID) (*FeedResultSet, error) {
	normalizedQuery := NormalizePostSearchTitle(queryText)
	if len([]rune(normalizedQuery)) < MinPostSearchQueryLength {
		return &FeedResultSet{}, nil
	}

	loggedIn := viewer != nil
	args := []any{}
	if loggedIn {
		args = append(args, viewer, viewer)
	}

	where := "WHERE posts.deleted = FALSE AND (posts.search_title LIKE ? ESCAPE '\\\\' OR lower(posts.title) LIKE ? ESCAPE '\\\\') "
	args = append(args, "%"+escapeLike(normalizedQuery)+"%", "%"+escapeLike(strings.ToLower(strings.TrimSpace(queryText)))+"%")
	if loggedIn {
		where, args = whereMutedAndHidden(where, "posts", args, *viewer, true)
	}
	if next != nil {
		where += "AND posts.id <= ? "
		args = append(args, next)
	}
	where += "ORDER BY posts.id DESC LIMIT ?"
	args = append(args, limit+1)

	rows, err := db.QueryContext(ctx, buildSelectPostQuery(loggedIn, where), args...)
	if err != nil {
		return nil, fmt.Errorf("db error on title search query with args (%v): %w", args, err)
	}

	posts, err := scanPosts(ctx, db, rows, viewer)
	if err != nil {
		if err == errPostNotFound {
			return &FeedResultSet{}, nil
		}
		return nil, err
	}
	return newFeedResultSet(posts, limit, FeedSortLatest), nil
}

func escapeLike(value string) string {
	value = strings.ReplaceAll(value, `\`, `\\`)
	value = strings.ReplaceAll(value, `%`, `\%`)
	value = strings.ReplaceAll(value, `_`, `\_`)
	return value
}
