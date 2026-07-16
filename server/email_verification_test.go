package server

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/discuitnet/discuit/config"
	"github.com/discuitnet/discuit/internal/sessions"
	"github.com/discuitnet/discuit/internal/utils"
	"github.com/gorilla/mux"
)

func TestValidEmailAddress(t *testing.T) {
	tests := []struct {
		name  string
		email string
		valid bool
	}{
		{name: "valid", email: "user@example.com", valid: true},
		{name: "empty", email: "", valid: false},
		{name: "display name", email: "User <user@example.com>", valid: false},
		{name: "header injection", email: "user@example.com\r\nBcc: other@example.com", valid: false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := validEmailAddress(test.email); got != test.valid {
				t.Fatalf("validEmailAddress(%q) = %v, want %v", test.email, got, test.valid)
			}
		})
	}
}

func TestEmailVerificationRequired(t *testing.T) {
	tests := []struct {
		name     string
		config   *config.Config
		required bool
	}{
		{
			name:     "development without SMTP",
			config:   &config.Config{IsDevelopment: true},
			required: false,
		},
		{
			name:     "production without SMTP",
			config:   &config.Config{IsDevelopment: false},
			required: true,
		},
		{
			name: "development with local link mode",
			config: &config.Config{
				IsDevelopment:        true,
				DevEmailVerification: true,
			},
			required: true,
		},
		{
			name: "development with SMTP",
			config: &config.Config{
				IsDevelopment: true,
				SMTPHost:      "localhost",
				SMTPUsername:  "user",
				SMTPPassword:  "password",
				SMTPFrom:      "noreply@example.com",
				PublicURL:     "http://localhost:5173",
			},
			required: true,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			s := &Server{config: test.config}
			if got := s.emailVerificationRequired(); got != test.required {
				t.Fatalf("emailVerificationRequired() = %v, want %v", got, test.required)
			}
		})
	}
}

func TestRegisterDevEmailVerificationRoute(t *testing.T) {
	tests := []struct {
		name       string
		config     *config.Config
		registered bool
	}{
		{
			name:       "development enabled",
			config:     &config.Config{IsDevelopment: true, DevEmailVerification: true},
			registered: true,
		},
		{
			name:       "development disabled",
			config:     &config.Config{IsDevelopment: true},
			registered: false,
		},
		{
			name:       "production ignores flag",
			config:     &config.Config{IsDevelopment: false, DevEmailVerification: true},
			registered: false,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			s := &Server{config: test.config, router: mux.NewRouter()}
			s.registerDevEmailVerificationRoute()
			got := s.router.GetRoute("dev-email-verification-link") != nil
			if got != test.registered {
				t.Fatalf("development email verification route registered = %v, want %v", got, test.registered)
			}
		})
	}
}

func TestUnverifiedEmailRequestAllowed(t *testing.T) {
	tests := []struct {
		name    string
		method  string
		target  string
		allowed bool
	}{
		{name: "resend", method: http.MethodPost, target: "/api/email_verification/send", allowed: true},
		{name: "confirm", method: http.MethodPost, target: "/api/email_verification/confirm", allowed: true},
		{name: "settings", method: http.MethodPost, target: "/api/_settings?action=updateProfile", allowed: true},
		{name: "logout", method: http.MethodPost, target: "/api/_login?action=logout", allowed: true},
		{name: "login without logout", method: http.MethodPost, target: "/api/_login", allowed: false},
		{name: "own account deletion", method: http.MethodDelete, target: "/api/users/TestUser", allowed: true},
		{name: "other account deletion", method: http.MethodDelete, target: "/api/users/other", allowed: false},
		{name: "post creation", method: http.MethodPost, target: "/api/posts", allowed: false},
		{name: "vote", method: http.MethodPost, target: "/api/_postVote", allowed: false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			req := newRequest(httptest.NewRequest(test.method, test.target, nil), &sessions.Session{})
			if got := unverifiedEmailRequestAllowed(req, "testuser"); got != test.allowed {
				t.Fatalf("unverifiedEmailRequestAllowed(%s %s) = %v, want %v", test.method, test.target, got, test.allowed)
			}
		})
	}
}

func TestSetCsrfCookieReplacesInvalidToken(t *testing.T) {
	const (
		sessionID = "session-id"
		secret    = "test-secret"
	)
	s := &Server{config: &config.Config{HMACSecret: secret}}
	ses := &sessions.Session{ID: sessionID}
	req := httptest.NewRequest(http.MethodGet, "/api/_initial", nil)
	req.AddCookie(&http.Cookie{Name: "csrftoken", Value: "stale-token"})
	recorder := httptest.NewRecorder()

	s.setCsrfCookie(ses, recorder, req)

	tokens := recorder.Header().Values("Csrf-Token")
	if len(tokens) != 1 {
		t.Fatalf("got %d Csrf-Token headers, want 1", len(tokens))
	}
	valid, err := utils.ValidMAC(sessionID, tokens[0], secret)
	if err != nil || !valid {
		t.Fatalf("replacement CSRF token is invalid: valid=%v err=%v", valid, err)
	}
	if len(recorder.Result().Cookies()) != 1 {
		t.Fatalf("got %d replacement cookies, want 1", len(recorder.Result().Cookies()))
	}
}
