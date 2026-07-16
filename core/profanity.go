package core

import (
	"context"
	"database/sql"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode"

	"github.com/discuitnet/discuit/internal/httperr"
)

const profanityReplacement = "고운말"
const profanityRulesCacheTTL = 30 * time.Second

type ProfanityFilterRule struct {
	ID          int    `json:"id"`
	Phrase      string `json:"phrase"`
	Replacement string `json:"replacement"`
}

var profanityRulesCache = struct {
	sync.Mutex
	rules     []ProfanityFilterRule
	expiresAt time.Time
}{}

var defaultProfanityRules = []ProfanityFilterRule{
	{Phrase: "씨발", Replacement: profanityReplacement},
	{Phrase: "시발", Replacement: profanityReplacement},
	{Phrase: "ㅅㅂ", Replacement: profanityReplacement},
	{Phrase: "ㅆㅂ", Replacement: profanityReplacement},
	{Phrase: "개새끼", Replacement: profanityReplacement},
	{Phrase: "새끼", Replacement: profanityReplacement},
	{Phrase: "병신", Replacement: profanityReplacement},
	{Phrase: "븅신", Replacement: profanityReplacement},
	{Phrase: "ㅂㅅ", Replacement: profanityReplacement},
	{Phrase: "좆", Replacement: profanityReplacement},
	{Phrase: "ㅈ같", Replacement: profanityReplacement},
	{Phrase: "지랄", Replacement: profanityReplacement},
	{Phrase: "염병", Replacement: profanityReplacement},
	{Phrase: "꺼져", Replacement: profanityReplacement},
	{Phrase: "fuck", Replacement: profanityReplacement},
	{Phrase: "fucking", Replacement: profanityReplacement},
	{Phrase: "shit", Replacement: profanityReplacement},
	{Phrase: "bitch", Replacement: profanityReplacement},
	{Phrase: "asshole", Replacement: profanityReplacement},
}

func normalizeProfanityText(s string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(s) {
		if unicode.IsSpace(r) || unicode.IsPunct(r) || unicode.IsSymbol(r) {
			continue
		}
		b.WriteRune(r)
	}
	return b.String()
}

func ContainsProfanity(s string) bool {
	normalized := normalizeProfanityText(s)
	if normalized == "" {
		return false
	}
	for _, rule := range defaultProfanityRules {
		if strings.Contains(normalized, normalizeProfanityText(rule.Phrase)) {
			return true
		}
	}
	return false
}

func GetProfanityFilterRules(ctx context.Context, db *sql.DB) ([]ProfanityFilterRule, error) {
	if db == nil {
		return defaultProfanityRules, nil
	}
	if rules, ok := getCachedProfanityFilterRules(); ok {
		return rules, nil
	}
	rows, err := db.QueryContext(ctx, "select id, phrase, replacement from profanity_filters order by id")
	if err != nil {
		return defaultProfanityRules, nil
	}
	defer rows.Close()

	var rules []ProfanityFilterRule
	for rows.Next() {
		var rule ProfanityFilterRule
		if err := rows.Scan(&rule.ID, &rule.Phrase, &rule.Replacement); err != nil {
			return nil, err
		}
		rules = append(rules, rule)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(rules) == 0 {
		rules = defaultProfanityRules
	}
	setCachedProfanityFilterRules(rules)
	return copyProfanityFilterRules(rules), nil
}

func InvalidateProfanityFilterRulesCache() {
	profanityRulesCache.Lock()
	defer profanityRulesCache.Unlock()
	profanityRulesCache.rules = nil
	profanityRulesCache.expiresAt = time.Time{}
}

func getCachedProfanityFilterRules() ([]ProfanityFilterRule, bool) {
	profanityRulesCache.Lock()
	defer profanityRulesCache.Unlock()
	if profanityRulesCache.rules == nil || time.Now().After(profanityRulesCache.expiresAt) {
		return nil, false
	}
	return copyProfanityFilterRules(profanityRulesCache.rules), true
}

func setCachedProfanityFilterRules(rules []ProfanityFilterRule) {
	profanityRulesCache.Lock()
	defer profanityRulesCache.Unlock()
	profanityRulesCache.rules = copyProfanityFilterRules(rules)
	profanityRulesCache.expiresAt = time.Now().Add(profanityRulesCacheTTL)
}

func copyProfanityFilterRules(rules []ProfanityFilterRule) []ProfanityFilterRule {
	return append([]ProfanityFilterRule(nil), rules...)
}

func SanitizeProfanity(ctx context.Context, db *sql.DB, s string) string {
	rules, err := GetProfanityFilterRules(ctx, db)
	if err != nil {
		rules = defaultProfanityRules
	}
	return SanitizeProfanityWithRules(s, rules)
}

func SanitizeProfanityWithRules(s string, rules []ProfanityFilterRule) string {
	rules = append([]ProfanityFilterRule(nil), rules...)
	sort.SliceStable(rules, func(i, j int) bool {
		return len([]rune(normalizeProfanityText(rules[i].Phrase))) > len([]rune(normalizeProfanityText(rules[j].Phrase)))
	})
	for _, rule := range rules {
		if strings.TrimSpace(rule.Phrase) == "" {
			continue
		}
		replacement := rule.Replacement
		if replacement == "" {
			replacement = profanityReplacement
		}
		s = profanityPattern(rule.Phrase).ReplaceAllString(s, replacement)
	}
	return s
}

func profanityPattern(word string) *regexp.Regexp {
	var b strings.Builder
	b.WriteString("(?i)")
	for i, r := range word {
		if i > 0 {
			b.WriteString(`[\s\p{P}\p{S}]*`)
		}
		b.WriteString(regexp.QuoteMeta(string(r)))
	}
	return regexp.MustCompile(b.String())
}

func ValidateNoProfanity(fields ...string) error {
	for _, field := range fields {
		if ContainsProfanity(field) {
			return httperr.NewBadRequest("profanity-not-allowed", "비속어가 포함되어 있습니다.")
		}
	}
	return nil
}
