package server

import (
	"bytes"
	"context"
	"crypto/tls"
	"database/sql"
	"errors"
	"fmt"
	"html/template"
	"log"
	"mime"
	"net"
	"net/http"
	"net/mail"
	"net/smtp"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/discuitnet/discuit/core"
	"github.com/discuitnet/discuit/internal/httperr"
	"github.com/discuitnet/discuit/internal/httputil"
)

func (s *Server) emailVerificationEnabled() bool {
	return s.config.SMTPHost != "" && s.config.SMTPUsername != "" &&
		s.config.SMTPPassword != "" && s.config.SMTPFrom != "" && s.config.PublicURL != ""
}

func (s *Server) devEmailVerificationEnabled() bool {
	return s.config.IsDevelopment && s.config.DevEmailVerification
}

func (s *Server) emailVerificationRequired() bool {
	return !s.config.IsDevelopment || s.emailVerificationEnabled() || s.devEmailVerificationEnabled()
}

func (s *Server) checkEmailVerificationAccess(r *request) error {
	if !r.loggedIn || r.req.Method == http.MethodGet {
		return nil
	}
	if !s.emailVerificationRequired() {
		return nil
	}

	var (
		username         string
		email            sql.NullString
		emailConfirmedAt sql.NullTime
	)
	if err := s.db.QueryRowContext(r.ctx, `
		SELECT username, email, email_confirmed_at
		FROM users
		WHERE id = ? AND deleted_at IS NULL`, *r.viewer).Scan(&username, &email, &emailConfirmedAt); err != nil {
		return err
	}
	if email.Valid && emailConfirmedAt.Valid {
		return nil
	}
	if unverifiedEmailRequestAllowed(r, username) {
		return nil
	}
	return errEmailVerificationRequired
}

func unverifiedEmailRequestAllowed(r *request, username string) bool {
	path := r.req.URL.Path
	switch path {
	case "/api/email_verification/send", "/api/email_verification/confirm", "/api/dev/email_verification/link", "/api/account_deletion", "/api/_settings", "/api/analytics":
		return true
	case "/api/_login":
		return r.req.URL.Query().Get("action") == "logout"
	}
	return r.req.Method == http.MethodDelete &&
		strings.EqualFold(path, "/api/users/"+username)
}

func validEmailAddress(value string) bool {
	address, err := mail.ParseAddress(value)
	return err == nil && strings.EqualFold(address.Address, value)
}

func (s *Server) sendEmailVerification(ctx context.Context, user *core.User) error {
	if !s.emailVerificationEnabled() || !user.Email.Valid || user.EmailConfirmedAt.Valid {
		return nil
	}
	token, err := core.CreateEmailVerificationToken(ctx, s.db, user.ID, user.Email.String)
	if err != nil {
		return err
	}
	return s.sendVerificationEmail(user.Email.String, token)
}

func (s *Server) sendVerificationEmail(recipient, token string) error {
	from, err := mail.ParseAddress(s.config.SMTPFrom)
	if err != nil {
		return fmt.Errorf("invalid SMTP from address: %w", err)
	}
	to, err := mail.ParseAddress(recipient)
	if err != nil || !strings.EqualFold(to.Address, recipient) {
		return errors.New("invalid recipient email address")
	}

	verificationURL := strings.TrimRight(s.config.PublicURL, "/") + "/verify-email?token=" + url.QueryEscape(token)
	textBody := "Cohumo 이메일 인증\n\n아래 링크를 열어 이메일 인증을 완료해 주세요.\n" + verificationURL + "\n\n이 링크는 30분 동안 유효합니다."
	htmlBody := `<h1>Cohumo 이메일 인증</h1><p>아래 버튼을 눌러 이메일 인증을 완료해 주세요.</p><p><a href="` + template.HTMLEscapeString(verificationURL) + `">이메일 인증하기</a></p><p>이 링크는 30분 동안 유효합니다.</p>`

	var message bytes.Buffer
	message.WriteString("From: " + from.String() + "\r\n")
	message.WriteString("To: " + (&mail.Address{Address: to.Address}).String() + "\r\n")
	message.WriteString("Subject: " + mime.BEncoding.Encode("UTF-8", "Cohumo 이메일 인증") + "\r\n")
	message.WriteString("Date: " + time.Now().Format(time.RFC1123Z) + "\r\n")
	message.WriteString("MIME-Version: 1.0\r\n")
	boundary := "cohumo-email-verification"
	message.WriteString("Content-Type: multipart/alternative; boundary=" + boundary + "\r\n\r\n")
	message.WriteString("--" + boundary + "\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n")
	message.WriteString(textBody + "\r\n")
	message.WriteString("--" + boundary + "\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n")
	message.WriteString(htmlBody + "\r\n")
	message.WriteString("--" + boundary + "--\r\n")

	address := s.config.SMTPHost + ":" + strconv.Itoa(s.config.SMTPPort)
	connection, err := net.DialTimeout("tcp", address, 10*time.Second)
	if err != nil {
		return err
	}
	defer connection.Close()
	if err = connection.SetDeadline(time.Now().Add(20 * time.Second)); err != nil {
		return err
	}

	client, err := smtp.NewClient(connection, s.config.SMTPHost)
	if err != nil {
		return err
	}
	defer client.Close()
	if supported, _ := client.Extension("STARTTLS"); !supported {
		return errors.New("SMTP server does not support STARTTLS")
	}
	if err = client.StartTLS(&tls.Config{ServerName: s.config.SMTPHost, MinVersion: tls.VersionTLS12}); err != nil {
		return err
	}
	auth := smtp.PlainAuth("", s.config.SMTPUsername, s.config.SMTPPassword, s.config.SMTPHost)
	if err = client.Auth(auth); err != nil {
		return err
	}
	if err = client.Mail(from.Address); err != nil {
		return err
	}
	if err = client.Rcpt(to.Address); err != nil {
		return err
	}
	data, err := client.Data()
	if err != nil {
		return err
	}
	if _, err = data.Write(message.Bytes()); err != nil {
		data.Close()
		return err
	}
	if err = data.Close(); err != nil {
		return err
	}
	return client.Quit()
}

func (s *Server) resendEmailVerification(w *responseWriter, r *request) error {
	if !r.loggedIn {
		return errNotLoggedIn
	}
	if !s.emailVerificationEnabled() {
		return &httperr.Error{HTTPStatus: http.StatusServiceUnavailable, Code: "email_verification_unavailable", Message: "Email verification is unavailable."}
	}
	if err := s.rateLimit(r, "email_verification_send_1_"+r.viewer.String(), time.Minute, 1); err != nil {
		return err
	}
	if err := s.rateLimit(r, "email_verification_send_2_"+r.viewer.String(), time.Hour, 5); err != nil {
		return err
	}

	user, err := core.GetUser(r.ctx, s.db, *r.viewer, r.viewer)
	if err != nil {
		return err
	}
	if !user.Email.Valid {
		return httperr.NewBadRequest("email_required", "An email address is required.")
	}
	if user.EmailConfirmedAt.Valid {
		return w.writeString(`{"success":true,"alreadyConfirmed":true}`)
	}
	if err = s.sendEmailVerification(r.ctx, user); err != nil {
		return err
	}
	log.Printf("sent email verification for user %s", user.ID)
	return w.writeString(`{"success":true}`)
}

func (s *Server) confirmEmailVerification(w *responseWriter, r *request) error {
	if err := s.rateLimit(r, "email_verification_confirm_"+httputil.GetIP(r.req), time.Hour, 20); err != nil {
		return err
	}
	values, err := r.unmarshalJSONBodyToStringsMap(true)
	if err != nil {
		return err
	}
	if err = core.ConfirmEmailVerificationToken(r.ctx, s.db, values["token"]); err != nil {
		switch {
		case errors.Is(err, core.ErrExpiredEmailVerificationToken):
			return httperr.NewBadRequest("email_verification_expired", "Email verification link has expired.")
		case errors.Is(err, core.ErrUsedEmailVerificationToken):
			return httperr.NewBadRequest("email_verification_used", "Email verification link has already been used.")
		case errors.Is(err, core.ErrInvalidEmailVerificationToken):
			return httperr.NewBadRequest("email_verification_invalid", "Email verification link is invalid.")
		default:
			return err
		}
	}
	return w.writeString(`{"success":true}`)
}

func (s *Server) createDevEmailVerificationLink(w *responseWriter, r *request) error {
	if !s.devEmailVerificationEnabled() {
		return httperr.NewNotFound("not_found", "API endpoint not found.")
	}
	if !r.loggedIn {
		return errNotLoggedIn
	}

	user, err := core.GetUser(r.ctx, s.db, *r.viewer, r.viewer)
	if err != nil {
		return err
	}
	if !user.Email.Valid {
		return httperr.NewBadRequest("email_required", "An email address is required.")
	}
	if user.EmailConfirmedAt.Valid {
		return w.writeJSON(struct {
			AlreadyConfirmed bool `json:"alreadyConfirmed"`
		}{AlreadyConfirmed: true})
	}

	token, err := core.CreateEmailVerificationToken(r.ctx, s.db, user.ID, user.Email.String)
	if err != nil {
		return err
	}
	log.Printf("created local development email verification link for user %s", user.ID)
	return w.writeJSON(struct {
		VerificationURL string `json:"verificationURL"`
	}{VerificationURL: "/verify-email?token=" + url.QueryEscape(token)})
}

func (s *Server) trySendEmailVerification(ctx context.Context, user *core.User) bool {
	if s.devEmailVerificationEnabled() {
		if !user.Email.Valid || user.EmailConfirmedAt.Valid {
			return false
		}
		if _, err := core.CreateEmailVerificationToken(ctx, s.db, user.ID, user.Email.String); err != nil {
			log.Printf("failed to create local development email verification token for user %s: %v", user.ID, err)
			return false
		}
		log.Printf("created local development email verification token for user %s", user.ID)
		return true
	}
	if !s.emailVerificationEnabled() {
		log.Printf("email verification is disabled; skipped sending verification for user %s", user.ID)
		return false
	}
	if err := s.sendEmailVerification(ctx, user); err != nil {
		log.Printf("failed to send email verification for user %s: %v", user.ID, err)
		return false
	}
	log.Printf("sent email verification for user %s", user.ID)
	return true
}
