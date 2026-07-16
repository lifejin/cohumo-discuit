import { useEffect, useState } from 'react';
import {
  AnalyticsConsentValue,
  readAnalyticsConsent,
  writeAnalyticsConsent,
} from '../analyticsConsentStorage';
import { ButtonClose } from './Button';
import { Checkbox } from './Input';
import Modal from './Modal';

const gtmContainerID = 'GTM-MNDBK9WN';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const pushGoogleConsent = (
  analyticsStorage: AnalyticsConsentValue,
  command: 'default' | 'update' = 'default'
) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push([
    'consent',
    command,
    {
      analytics_storage: analyticsStorage,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
  ]);
};

const loadGoogleTagManager = () => {
  if (
    window.location.pathname === '/verify-email' ||
    window.location.pathname === '/delete-account' ||
    document.getElementById('google-tag-manager')
  ) {
    return;
  }

  pushGoogleConsent('granted');
  window.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = document.createElement('script');
  script.id = 'google-tag-manager';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${gtmContainerID}`;
  script.onerror = () => script.remove();
  document.head.appendChild(script);
};

const clearGoogleAnalyticsCookies = () => {
  const hostnameParts = window.location.hostname.split('.');
  const parentDomain = hostnameParts.length > 1 ? hostnameParts.slice(-2).join('.') : null;
  const domains = [
    null,
    window.location.hostname,
    parentDomain,
    parentDomain && `.${parentDomain}`,
  ];

  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0]?.trim();
    if (!name?.startsWith('_ga')) return;
    domains.forEach((domain) => {
      const domainAttribute = domain ? `; Domain=${domain}` : '';
      document.cookie = `${name}=; Max-Age=0; Path=/${domainAttribute}; SameSite=Lax`;
    });
  });
};

const saveChoiceAndReload = (value: AnalyticsConsentValue) => {
  writeAnalyticsConsent(value);
  if (value === 'denied') {
    pushGoogleConsent('denied', 'update');
    clearGoogleAnalyticsCookies();
  }
  window.location.reload();
};

const AnalyticsPreferencesModal = ({
  open,
  onClose,
  initialAnalyticsEnabled,
}: {
  open: boolean;
  onClose: () => void;
  initialAnalyticsEnabled: boolean;
}) => {
  const [analyticsEnabled, setAnalyticsEnabled] = useState(initialAnalyticsEnabled);

  useEffect(() => {
    if (open) setAnalyticsEnabled(initialAnalyticsEnabled);
  }, [open, initialAnalyticsEnabled]);

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-card analytics-preferences-modal">
        <div className="modal-card-head">
          <div className="modal-card-title">개인정보 설정</div>
          <ButtonClose onClick={onClose} />
        </div>
        <div className="modal-card-content">
          <div className="analytics-preference">
            <Checkbox
              label="필수 저장 기술"
              variant="switch"
              checked
              disabled
              readOnly
            />
            <p>로그인 유지, 보안, 기본 설정 저장 등 서비스 제공에 필요하며 끌 수 없습니다.</p>
          </div>
          <div className="analytics-preference">
            <Checkbox
              label="방문 분석"
              variant="switch"
              checked={analyticsEnabled}
              onChange={(event) => setAnalyticsEnabled(event.target.checked)}
            />
            <p>
              Google Analytics와 설치형 PWA 실행 집계로 서비스 이용 현황을 파악합니다. 선택하지
              않아도 서비스 이용에는 제한이 없습니다.
            </p>
          </div>
        </div>
        <div className="modal-card-actions">
          <button
            type="button"
            className="button-main"
            onClick={() => saveChoiceAndReload(analyticsEnabled ? 'granted' : 'denied')}
          >
            선택 저장
          </button>
          <button type="button" onClick={onClose}>
            취소
          </button>
        </div>
      </div>
    </Modal>
  );
};

export const AnalyticsConsentSettings = () => {
  const consent = readAnalyticsConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="analytics-consent-settings">
      <p>
        현재 선택:{' '}
        {consent === 'granted' ? '모두 허용' : consent === 'denied' ? '필수만 사용' : '미선택'}
      </p>
      <div className="analytics-consent-actions">
        <button type="button" onClick={() => setSettingsOpen(true)}>
          설정 변경
        </button>
      </div>
      <AnalyticsPreferencesModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialAnalyticsEnabled={consent === 'granted'}
      />
    </div>
  );
};

const AnalyticsConsent = () => {
  const consent = readAnalyticsConsent();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (consent === 'granted') loadGoogleTagManager();
  }, [consent]);

  if (consent !== null) return null;

  return (
    <aside className="analytics-consent" aria-label="방문 분석 선택">
      <div>
        <strong>선택적 방문 분석 안내</strong>
        <p>
          서비스 개선을 위해 Google Analytics와 설치형 PWA 실행 집계를 사용하려 합니다. 동의하지
          않아도 모든 서비스를 이용할 수 있으며, 선택은 개인정보 처리방침에서 바꿀 수 있습니다.
        </p>
      </div>
      <div className="analytics-consent-actions">
        <button
          type="button"
          onClick={() => saveChoiceAndReload('granted')}
          className="button-main"
        >
          모두 허용
        </button>
        <button type="button" onClick={() => saveChoiceAndReload('denied')}>
          필수만 사용
        </button>
        <button type="button" onClick={() => setSettingsOpen(true)}>
          설정
        </button>
      </div>
      <AnalyticsPreferencesModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialAnalyticsEnabled={false}
      />
    </aside>
  );
};

export default AnalyticsConsent;
