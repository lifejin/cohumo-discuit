package server

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type retainedLogWriter struct {
	mu          sync.Mutex
	dir         string
	prefix      string
	retention   time.Duration
	now         func() time.Time
	currentDate string
	file        *os.File
}

func newRetainedLogWriter(dir, prefix string, retention time.Duration) (*retainedLogWriter, error) {
	w := &retainedLogWriter{
		dir:       dir,
		prefix:    prefix,
		retention: retention,
		now:       time.Now,
	}
	if err := w.rotateLocked(); err != nil {
		return nil, err
	}
	return w, nil
}

func (w *retainedLogWriter) Write(p []byte) (int, error) {
	w.mu.Lock()
	defer w.mu.Unlock()

	if w.currentDate != w.now().UTC().Format(time.DateOnly) {
		if err := w.rotateLocked(); err != nil {
			return 0, err
		}
	}
	return w.file.Write(p)
}

func (w *retainedLogWriter) Close() error {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.file == nil {
		return nil
	}
	err := w.file.Close()
	w.file = nil
	return err
}

func (w *retainedLogWriter) rotateLocked() error {
	now := w.now().UTC()
	date := now.Format(time.DateOnly)
	if err := os.MkdirAll(w.dir, 0755); err != nil {
		return err
	}
	if err := w.purgeExpiredLocked(now); err != nil {
		return err
	}

	file, err := os.OpenFile(
		filepath.Join(w.dir, fmt.Sprintf("%s-%s.log", w.prefix, date)),
		os.O_APPEND|os.O_CREATE|os.O_WRONLY,
		0600,
	)
	if err != nil {
		return err
	}
	if w.file != nil {
		_ = w.file.Close()
	}
	w.file = file
	w.currentDate = date
	return nil
}

func (w *retainedLogWriter) purgeExpiredLocked(now time.Time) error {
	entries, err := os.ReadDir(w.dir)
	if err != nil {
		return err
	}
	cutoff := now.Add(-w.retention)
	prefix := w.prefix + "-"

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		path := filepath.Join(w.dir, name)

		if name == w.prefix+".log" {
			info, err := entry.Info()
			if err != nil {
				return err
			}
			if !info.ModTime().UTC().After(cutoff) {
				if err := os.Remove(path); err != nil && !os.IsNotExist(err) {
					return err
				}
			}
			continue
		}

		if !strings.HasPrefix(name, prefix) || !strings.HasSuffix(name, ".log") {
			continue
		}
		dateString := strings.TrimSuffix(strings.TrimPrefix(name, prefix), ".log")
		date, err := time.Parse(time.DateOnly, dateString)
		if err != nil {
			continue
		}
		// A dated file can contain records through the end of that UTC day.
		if !date.Add(24 * time.Hour).After(cutoff) {
			if err := os.Remove(path); err != nil && !os.IsNotExist(err) {
				return err
			}
		}
	}
	return nil
}
