import { useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import ReCAPTCHA from 'react-google-recaptcha';
import { Link } from 'react-router-dom';
import { Form, FormField } from '../components/Form';
import Input, { InputPassword } from '../components/Input';
import { mfetch } from '../helper';

const DeleteAccount = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const captchaEnabled = Boolean(import.meta.env.VITE_CAPTCHASITEKEY);
  const captchaRef = useRef<ReCAPTCHA>(null);

  const deleteAccount = async (captchaToken?: string) => {
    setSubmitting(true);
    setError(undefined);
    try {
      const response = await mfetch('/api/account_deletion', {
        method: 'POST',
        body: JSON.stringify({ username, password, captchaToken }),
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
            : '아이디, 비밀번호 또는 보안 검증을 확인해 주세요.'
        );
        return;
      }
      alert('계정이 성공적으로 삭제되었습니다.');
      window.location.href = window.location.origin;
    } catch {
      setError('계정을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
      captchaRef.current?.reset();
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!username || !password || confirm !== '삭제') return;
    if (captchaEnabled) {
      captchaRef.current?.execute();
    } else {
      void deleteAccount();
    }
  };

  return (
    <div className="page-content page-login page-delete-account wrap">
      <Helmet>
        <title>계정 삭제</title>
        <style>{`.grecaptcha-badge { visibility: hidden; }`}</style>
      </Helmet>
      <div className="card login-card">
        <div className="title">계정 삭제</div>
        <Form className="form delete-account-form" onSubmit={handleSubmit}>
          <p>
            로그인할 수 없는 정지 계정도 여기서 직접 삭제할 수 있습니다. 삭제한 계정은 복구할 수
            없으며, 공개 콘텐츠는 작성자 정보와 분리되어 남을 수 있습니다.
          </p>
          <FormField label="아이디:">
            <Input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              autoFocus
            />
          </FormField>
          <FormField label="비밀번호:" error={error}>
            <InputPassword
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </FormField>
          <FormField label="계속하려면 '삭제'를 입력하세요:">
            <Input value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </FormField>
          {captchaEnabled && (
            <>
              <ReCAPTCHA
                ref={captchaRef}
                sitekey={import.meta.env.VITE_CAPTCHASITEKEY}
                size="invisible"
                onChange={(token) => token && void deleteAccount(token)}
                onErrored={() => setError('보안 검증에 실패했습니다. 다시 시도해 주세요.')}
              />
              <p className="form-description">
                이 사이트는 reCAPTCHA로 보호되며 Google{' '}
                <a href="https://policies.google.com/privacy-policy" target="_blank" rel="noreferrer">
                  개인정보 처리방침
                </a>{' '}
                및{' '}
                <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
                  서비스 약관
                </a>
                이 적용됩니다.
              </p>
            </>
          )}
          <div className="delete-account-actions">
            <button
              className="button-red"
              type="submit"
              disabled={!username || !password || confirm !== '삭제' || submitting}
            >
              {submitting ? '삭제 중…' : '계정 삭제'}
            </button>
            <Link to="/login">로그인으로 돌아가기</Link>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default DeleteAccount;
