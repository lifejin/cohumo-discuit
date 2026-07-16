import clsx from 'clsx';
import PropTypes from 'prop-types';
import { useCallback, useEffect, useRef, useState } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { usernameMaxLength } from '../config';
import { APIError, mfetch, validEmail } from '../helper';
import { useDelayedEffect } from '../hooks';
import { loginModalOpened, snackAlertError } from '../slices/mainSlice';
import { RootState } from '../store';
import { ButtonClose } from './Button';
import { Form, FormField } from './Form';
import Input, { InputPassword, InputWithCount } from './Input';
import Modal from './Modal';

const errors = [
  '아이디를 입력하세요.',
  '비밀번호를 입력하세요.',
  '아이디가 너무 짧습니다.',
  '올바른 이메일 주소를 입력하세요.',
  '비밀번호가 너무 약합니다.',
  '비밀번호 확인을 입력하세요.',
  '비밀번호가 일치하지 않습니다.',
  '닉네임을 입력하세요.',
  '아이디는 영문, 숫자, 밑줄(_)만 사용할 수 있습니다.',
  '이메일을 입력하세요.',
];

const validUsernamePattern = /^[A-Za-z0-9_]+$/;

const Signup = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const dispatch = useDispatch();

  const signupsDisabled = useSelector<RootState>((state) => state.main.signupsDisabled) as boolean;
  const emailVerificationRequired = useSelector<RootState>(
    (state) => state.main.emailVerificationRequired
  ) as boolean;

  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  useEffect(() => {
    setNicknameError(null);
  }, [nickname]);
  const checkUsernameExists = useCallback(async () => {
    if (username === '') return true;
    if (!validUsernamePattern.test(username)) {
      setUsernameError(errors[8]);
      return true;
    }
    try {
      const res = await mfetch(`/api/users/${username}`);
      if (!res.ok) {
        if (res.status === 404) {
          setUsernameError(null);
          return false;
        }
        throw new APIError(res.status, await res.json());
      }
      setUsernameError(`${username}은 이미 사용 중입니다.`);
      return true;
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  }, [dispatch, username]);
  useDelayedEffect(checkUsernameExists);

  const handleUsernameChange: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement> = (
    event
  ) => {
    const value = event.target.value.slice(0, usernameMaxLength);
    setUsername(value);
    if (value === '' || validUsernamePattern.test(value)) {
      setUsernameError(null);
    } else {
      setUsernameError(errors[8]);
    }
  };

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  useEffect(() => {
    setEmailError(null);
  }, [email]);

  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  useEffect(() => {
    setPasswordError(null);
  }, [password]);

  const [repeatPassword, setRepeatPassword] = useState('');
  const [repeatPasswordError, setRepeatPasswordError] = useState<string | null>(null);
  useEffect(() => {
    setRepeatPasswordError(null);
  }, [repeatPassword]);

  const [birthDate, setBirthDate] = useState('');
  const [birthDateError, setBirthDateError] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const CAPTCHA_ENABLED = import.meta.env.VITE_CAPTCHASITEKEY ? true : false;
  const captchaRef = useRef<ReCAPTCHA>(null);
  const handleCaptchaVerify = (token: string | null) => {
    if (!token) {
      dispatch(snackAlertError(new Error('Empty captcha token')));
      return;
    }
    signInUser(username, nickname, email, password, birthDate, token);
  };
  const signInUser = async (
    username: string,
    nickname: string,
    email: string,
    password: string,
    birthDate: string,
    captchaToken?: string
  ) => {
    try {
      const res = await mfetch('/api/_signup', {
        method: 'POST',
        body: JSON.stringify({
          username,
          nickname,
          email,
          password,
          birthDate,
          termsAccepted: String(termsAccepted),
          privacyAccepted: String(privacyAccepted),
          captchaToken,
        }),
      });
      if (!res.ok) throw new APIError(res.status, await res.json());
      if (emailVerificationRequired && res.headers.get('Email-Verification-Sent') === 'false') {
        window.sessionStorage.setItem('email_verification_send_failed', 'true');
      }
      window.location.reload();
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };
  const handleCaptchaError = (error: unknown) => {
    dispatch(snackAlertError(error));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    let errFound = false;
    if (!username) {
      errFound = true;
      setUsernameError(errors[0]);
    } else if (username.length < 4) {
      errFound = true;
      setUsernameError(errors[2]);
    } else if (!validUsernamePattern.test(username)) {
      errFound = true;
      setUsernameError(errors[8]);
    } else if ((await checkUsernameExists()) === true) {
      errFound = true;
    }
    if (!password) {
      errFound = true;
      setPasswordError(errors[1]);
    } else if (password.length < 8) {
      errFound = true;
      setPasswordError(errors[4]);
    }
    if (!repeatPassword) {
      errFound = true;
      setRepeatPasswordError(errors[5]);
    } else if (password !== repeatPassword) {
      errFound = true;
      setRepeatPasswordError(errors[6]);
    }
    if (!email) {
      errFound = true;
      setEmailError(errors[9]);
    } else if (!validEmail(email)) {
      errFound = true;
      setEmailError(errors[3]);
    }
    if (!nickname.trim()) {
      errFound = true;
      setNicknameError(errors[7]);
    }
    if (!birthDate) {
      errFound = true;
      setBirthDateError('생년월일을 입력하세요.');
    } else {
      const birth = new Date(`${birthDate}T00:00:00`);
      const today = new Date();
      const cutoff = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
      if (Number.isNaN(birth.getTime()) || birth > today) {
        errFound = true;
        setBirthDateError('올바른 생년월일을 입력하세요.');
      } else if (birth > cutoff) {
        errFound = true;
        setBirthDateError('만 14세 미만은 가입할 수 없습니다.');
      }
    }
    if (!termsAccepted || !privacyAccepted) {
      errFound = true;
      setConsentError('약관과 개인정보 수집·이용에 모두 동의해야 합니다.');
    }
    if (errFound) {
      return;
    }
    if (!CAPTCHA_ENABLED) {
      signInUser(username, nickname, email, password, birthDate);
      return;
    }
    if (!captchaRef.current) {
      dispatch(snackAlertError(new Error('captcha API not found')));
      return;
    }
    captchaRef.current.execute();
  };

  const handleOnLogin = (event: React.MouseEvent) => {
    event.preventDefault();
    onClose();
    dispatch(loginModalOpened());
  };

  return (
    <>
      <Helmet>
        <style>{`.grecaptcha-badge { visibility: hidden; }`}</style>
      </Helmet>
      <Modal open={open} onClose={onClose} noOuterClickClose={false}>
        <div className={clsx('modal-card modal-signup', signupsDisabled && 'is-disabled')}>
          <div className="modal-card-head">
            <div className="modal-card-title">가입하기</div>
            <ButtonClose onClick={onClose} />
          </div>
          <Form className="modal-card-content" onSubmit={handleSubmit}>
            {signupsDisabled && (
              <div className="modal-signup-disabled">
                현재 새 계정 만들기가 일시적으로 비활성화되어 있습니다. 나중에 다시 확인해 주세요.
              </div>
            )}
            <FormField
              className="is-username"
              label="아이디"
              description="로그인에 사용하는 고유 아이디입니다. 프로필 URL에 사용되며 변경할 수 없습니다."
              error={usernameError || undefined}
            >
              <InputWithCount
                maxLength={usernameMaxLength}
                value={username}
                onChange={handleUsernameChange}
                onBlur={() => checkUsernameExists()}
                autoFocus
                autoComplete="username"
                disabled={signupsDisabled}
              />
            </FormField>
            <FormField
              label="닉네임"
              description="다른 사람에게 표시되는 이름입니다."
              error={nicknameError || undefined}
            >
              <InputWithCount
                maxLength={32}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                disabled={signupsDisabled}
              />
            </FormField>
            <FormField
              label="이메일"
              description="가입 후 이메일 인증을 완료해야 게시글과 댓글 등 회원 기능을 사용할 수 있습니다."
              error={emailError || undefined}
            >
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={signupsDisabled}
              />
            </FormField>
            <FormField label="비밀번호" error={passwordError || undefined}>
              <InputPassword
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                disabled={signupsDisabled}
              />
            </FormField>
            <FormField label="비밀번호 확인" error={repeatPasswordError || undefined}>
              <InputPassword
                value={repeatPassword}
                onChange={(e) => {
                  setRepeatPassword(e.target.value);
                }}
                autoComplete="new-password"
                disabled={signupsDisabled}
              />
            </FormField>
            <FormField
              label="생년월일"
              description="만 14세 이상 여부 확인에만 사용하며 생년월일 자체는 저장하지 않습니다."
              error={birthDateError || undefined}
            >
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="bday"
                placeholder="예: 2000-01-01"
                maxLength={10}
                value={birthDate}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 8);
                  const formatted =
                    digits.length <= 4
                      ? digits
                      : digits.length <= 6
                        ? `${digits.slice(0, 4)}-${digits.slice(4)}`
                        : `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
                  setBirthDate(formatted);
                  setBirthDateError(null);
                }}
                disabled={signupsDisabled}
              />
            </FormField>
            {CAPTCHA_ENABLED && (
              <div style={{ margin: 0 }}>
                <ReCAPTCHA
                  ref={captchaRef}
                  sitekey={import.meta.env.VITE_CAPTCHASITEKEY}
                  onChange={handleCaptchaVerify}
                  size="invisible"
                  onError={handleCaptchaError}
                />
              </div>
            )}
            <FormField error={consentError || undefined}>
              <div className="signup-consents">
                <div className="checkbox modal-signup-terms">
                  <Input
                    id="signup-terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => {
                      setTermsAccepted(event.target.checked);
                      setConsentError(null);
                    }}
                    disabled={signupsDisabled}
                  />
                  <label htmlFor="signup-terms">
                    <a target="_blank" href="/terms">
                      서비스 약관
                    </a>
                    에 동의합니다. (필수)
                  </label>
                </div>
                <div className="checkbox modal-signup-terms">
                  <Input
                    id="signup-privacy"
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(event) => {
                      setPrivacyAccepted(event.target.checked);
                      setConsentError(null);
                    }}
                    disabled={signupsDisabled}
                  />
                  <label htmlFor="signup-privacy">
                    <a target="_blank" href="/privacy-policy">
                      개인정보 수집·이용
                    </a>
                    에 동의합니다. (필수)
                  </label>
                </div>
              </div>
              <p className="modal-signup-terms is-captcha">
                이 사이트는 reCAPTCHA로 보호되며 Google{' '}
                <a href="https://policies.google.com/privacy-policy" target="_blank">
                  개인정보 처리방침
                </a>{' '}
                및{' '}
                <a href="https://policies.google.com/terms" target="_blank">
                  서비스 약관
                </a>{' '}
                이 적용됩니다.
              </p>
            </FormField>
            <FormField className="is-submit">
              <input type="submit" className="button button-main" value="가입하기" />
              <button className="button-link" onClick={handleOnLogin} disabled={signupsDisabled}>
                이미 계정이 있나요? 로그인
              </button>
            </FormField>
          </Form>
        </div>
      </Modal>
    </>
  );
};

Signup.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default Signup;
