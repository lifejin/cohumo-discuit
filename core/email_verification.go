package core

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"time"

	"github.com/discuitnet/discuit/internal/uid"
)

const emailVerificationTokenLifetime = 30 * time.Minute

var (
	ErrInvalidEmailVerificationToken = errors.New("invalid email verification token")
	ErrExpiredEmailVerificationToken = errors.New("expired email verification token")
	ErrUsedEmailVerificationToken    = errors.New("used email verification token")
)

func CreateEmailVerificationToken(ctx context.Context, db *sql.DB, userID uid.ID, email string) (string, error) {
	random := make([]byte, 32)
	if _, err := rand.Read(random); err != nil {
		return "", err
	}
	rawToken := base64.RawURLEncoding.EncodeToString(random)
	tokenHash := sha256.Sum256([]byte(rawToken))

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	if _, err = tx.ExecContext(ctx, "DELETE FROM email_verification_tokens WHERE expires_at < ?", time.Now().UTC()); err != nil {
		return "", err
	}
	if _, err = tx.ExecContext(ctx, "DELETE FROM email_verification_tokens WHERE user_id = ? AND used_at IS NULL", userID); err != nil {
		return "", err
	}
	if _, err = tx.ExecContext(ctx, `
		INSERT INTO email_verification_tokens (token_hash, user_id, email, expires_at)
		VALUES (?, ?, ?, ?)`, tokenHash[:], userID, email, time.Now().UTC().Add(emailVerificationTokenLifetime)); err != nil {
		return "", err
	}
	if err = tx.Commit(); err != nil {
		return "", err
	}
	return rawToken, nil
}

func ConfirmEmailVerificationToken(ctx context.Context, db *sql.DB, rawToken string) error {
	decoded, err := base64.RawURLEncoding.DecodeString(rawToken)
	if err != nil || len(decoded) != 32 {
		return ErrInvalidEmailVerificationToken
	}
	tokenHash := sha256.Sum256([]byte(rawToken))

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var (
		userID  uid.ID
		email   string
		expires time.Time
		usedAt  sql.NullTime
	)
	if err = tx.QueryRowContext(ctx, `
		SELECT user_id, email, expires_at, used_at
		FROM email_verification_tokens
		WHERE token_hash = ?
		FOR UPDATE`, tokenHash[:]).Scan(&userID, &email, &expires, &usedAt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return ErrInvalidEmailVerificationToken
		}
		return err
	}
	if usedAt.Valid {
		return ErrUsedEmailVerificationToken
	}
	if !time.Now().UTC().Before(expires) {
		return ErrExpiredEmailVerificationToken
	}

	result, err := tx.ExecContext(ctx, `
		UPDATE users
		SET email_confirmed_at = ?
		WHERE id = ? AND email = ? AND deleted_at IS NULL`, time.Now().UTC(), userID, email)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows != 1 {
		return ErrInvalidEmailVerificationToken
	}
	if _, err = tx.ExecContext(ctx, "UPDATE email_verification_tokens SET used_at = ? WHERE token_hash = ?", time.Now().UTC(), tokenHash[:]); err != nil {
		return err
	}
	return tx.Commit()
}
