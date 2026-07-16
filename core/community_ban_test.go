package core

import (
	"testing"
	"time"

	msql "github.com/discuitnet/discuit/internal/sql"
)

func TestCommunityBanActive(t *testing.T) {
	now := time.Date(2026, time.July, 15, 12, 0, 0, 0, time.UTC)
	tests := []struct {
		name    string
		expires msql.NullTime
		active  bool
	}{
		{name: "no expiration", expires: msql.NullTime{}, active: true},
		{name: "future expiration", expires: msql.NewNullTime(now.Add(time.Minute)), active: true},
		{name: "expiration reached", expires: msql.NewNullTime(now), active: false},
		{name: "past expiration", expires: msql.NewNullTime(now.Add(-time.Minute)), active: false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := communityBanActive(test.expires, now); got != test.active {
				t.Fatalf("communityBanActive() = %v, want %v", got, test.active)
			}
		})
	}
}
