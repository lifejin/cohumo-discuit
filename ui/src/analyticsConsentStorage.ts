const consentStorageKey = 'cohumo_analytics_consent_v1';
const consentLifetime = 365 * 24 * 60 * 60 * 1000;

export type AnalyticsConsentValue = 'granted' | 'denied';

interface StoredAnalyticsConsent {
  value: AnalyticsConsentValue;
  decidedAt: number;
}

export const readAnalyticsConsent = (): AnalyticsConsentValue | null => {
  try {
    const stored = JSON.parse(
      window.localStorage.getItem(consentStorageKey) || 'null'
    ) as StoredAnalyticsConsent | null;
    if (
      !stored ||
      (stored.value !== 'granted' && stored.value !== 'denied') ||
      !Number.isFinite(stored.decidedAt) ||
      Date.now() - stored.decidedAt >= consentLifetime
    ) {
      window.localStorage.removeItem(consentStorageKey);
      return null;
    }
    return stored.value;
  } catch {
    return null;
  }
};

export const writeAnalyticsConsent = (value: AnalyticsConsentValue) => {
  try {
    window.localStorage.setItem(
      consentStorageKey,
      JSON.stringify({ value, decidedAt: Date.now() } satisfies StoredAnalyticsConsent)
    );
  } catch {
    // The current-page choice still applies when browser storage is unavailable.
  }
};

export const analyticsConsentGranted = () => {
  const sensitivePath =
    window.location.pathname === '/verify-email' ||
    window.location.pathname === '/delete-account';
  return !sensitivePath && readAnalyticsConsent() === 'granted';
};
