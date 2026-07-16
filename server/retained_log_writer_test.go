package server

import (
	"bytes"
	"errors"
	"log"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func TestRetainedLogWriterRotatesAndPurgesExpiredFiles(t *testing.T) {
	dir := t.TempDir()
	now := time.Date(2026, time.June, 1, 12, 0, 0, 0, time.UTC)
	w := &retainedLogWriter{
		dir:       dir,
		prefix:    "http",
		retention: 30 * 24 * time.Hour,
		now:       func() time.Time { return now },
	}
	if err := w.rotateLocked(); err != nil {
		t.Fatal(err)
	}
	if _, err := w.Write([]byte("first\n")); err != nil {
		t.Fatal(err)
	}

	oldLegacyPath := filepath.Join(dir, "http.log")
	if err := os.WriteFile(oldLegacyPath, []byte("legacy\n"), 0644); err != nil {
		t.Fatal(err)
	}
	oldTime := now.Add(-31 * 24 * time.Hour)
	if err := os.Chtimes(oldLegacyPath, oldTime, oldTime); err != nil {
		t.Fatal(err)
	}

	now = now.Add(31 * 24 * time.Hour)
	if _, err := w.Write([]byte("second\n")); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = w.Close() })

	for _, name := range []string{"http-2026-06-01.log", "http.log"} {
		if _, err := os.Stat(filepath.Join(dir, name)); !os.IsNotExist(err) {
			t.Fatalf("expected %s to be removed, got %v", name, err)
		}
	}
	if _, err := os.Stat(filepath.Join(dir, "http-2026-07-02.log")); err != nil {
		t.Fatalf("expected current log file to exist: %v", err)
	}
}

func TestRetainedLogWriterKeepsRecentLegacyFile(t *testing.T) {
	dir := t.TempDir()
	legacyPath := filepath.Join(dir, "http500.log")
	if err := os.WriteFile(legacyPath, []byte("recent\n"), 0644); err != nil {
		t.Fatal(err)
	}

	w, err := newRetainedLogWriter(dir, "http500", 30*24*time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = w.Close() })

	if _, err := os.Stat(legacyPath); err != nil {
		t.Fatalf("expected recent legacy log file to remain: %v", err)
	}
}

func TestSanitizeLogValue(t *testing.T) {
	got := sanitizeLogValue("line\r\nbreak\t한글", 12)
	if got != "line  break " {
		t.Fatalf("unexpected sanitized value: %q", got)
	}
}

func TestRequestLogFieldsExcludeQueryAndSession(t *testing.T) {
	r := httptest.NewRequest("GET", "https://cohumo.com/verify-email?token=secret", nil)
	r.Header.Set("Cookie", "DSID=session-secret")
	r.Header.Set("User-Agent", "browser\r\ninjected")

	line := constructLogLine(requestLogFields(r, time.Second), "")
	for _, secret := range []string{"token=secret", "session-secret", "\r", "\n"} {
		if bytes.Contains([]byte(line), []byte(secret)) {
			t.Fatalf("request log contains %q: %s", secret, line)
		}
	}
}

func TestInternalServerErrorLogExcludesSensitiveRequestData(t *testing.T) {
	var output bytes.Buffer
	s := &Server{http500Logger: log.New(&output, "", 0)}
	r := httptest.NewRequest("GET", "https://cohumo.com/verify-email?token=secret", nil)
	r.Header.Set("Authorization", "Bearer authorization-secret")
	r.Header.Set("Cookie", "DSID=session-secret")

	s.logInternalServerError(r, errors.New("test error"))
	line := output.String()
	for _, secret := range []string{"token=secret", "authorization-secret", "session-secret", "Authorization", "Cookie"} {
		if bytes.Contains([]byte(line), []byte(secret)) {
			t.Fatalf("500 log contains %q: %s", secret, line)
		}
	}
	if !bytes.Contains([]byte(line), []byte(`"path":"/verify-email"`)) {
		t.Fatalf("500 log does not contain the sanitized path: %s", line)
	}
}
