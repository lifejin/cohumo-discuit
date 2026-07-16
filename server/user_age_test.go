package server

import (
	"testing"
	"time"
)

func TestValidateSignupBirthDate(t *testing.T) {
	now := time.Date(2026, time.July, 13, 12, 0, 0, 0, time.FixedZone("Asia/Seoul", 9*60*60))

	tests := []struct {
		name      string
		birthDate string
		wantError bool
	}{
		{name: "exactly 14", birthDate: "2012-07-13"},
		{name: "over 14", birthDate: "2012-07-12"},
		{name: "under 14", birthDate: "2012-07-14", wantError: true},
		{name: "future", birthDate: "2027-01-01", wantError: true},
		{name: "invalid", birthDate: "not-a-date", wantError: true},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			err := validateSignupBirthDate(test.birthDate, now)
			if (err != nil) != test.wantError {
				t.Fatalf("validateSignupBirthDate() error = %v, wantError = %v", err, test.wantError)
			}
		})
	}
}
