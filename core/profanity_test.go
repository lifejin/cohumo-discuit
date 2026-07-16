package core

import "testing"

func TestContainsProfanity(t *testing.T) {
	tests := []struct {
		name string
		text string
		want bool
	}{
		{name: "plain Korean profanity", text: "이건 시발 테스트", want: true},
		{name: "spaced Korean profanity", text: "시 발", want: true},
		{name: "symbol separated Korean profanity", text: "ㅅ-ㅂ", want: true},
		{name: "plain English profanity", text: "what the fuck", want: true},
		{name: "clean Korean text", text: "일상적인 테스트 문장입니다", want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := ContainsProfanity(tt.text); got != tt.want {
				t.Fatalf("ContainsProfanity(%q) = %v, want %v", tt.text, got, tt.want)
			}
		})
	}
}

func TestSanitizeProfanity(t *testing.T) {
	tests := []struct {
		name string
		text string
		want string
	}{
		{name: "plain profanity", text: "이건 시발 테스트", want: "이건 고운말 테스트"},
		{name: "spaced profanity", text: "시 발 금지", want: "고운말 금지"},
		{name: "symbol separated profanity", text: "ㅅ-ㅂ 금지", want: "고운말 금지"},
		{name: "clean text", text: "깨끗한 본문", want: "깨끗한 본문"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := SanitizeProfanityWithRules(tt.text, defaultProfanityRules); got != tt.want {
				t.Fatalf("SanitizeProfanityWithRules(%q) = %q, want %q", tt.text, got, tt.want)
			}
		})
	}
}
