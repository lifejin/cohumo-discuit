import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import StaticPage from '../components/StaticPage';
import { APIError, mfetchjson } from '../helper';
import { userLoggedIn } from '../slices/mainSlice';

type VerificationStatus = 'checking' | 'success' | 'expired' | 'used' | 'invalid' | 'error';

const VerifyEmail = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const [status, setStatus] = useState<VerificationStatus>('checking');

  useEffect(() => {
    const token = new URLSearchParams(location.search).get('token');
    if (!token) {
      setStatus('invalid');
      return;
    }

    const confirm = async () => {
      try {
        await mfetchjson('/api/email_verification/confirm', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        setStatus('success');
        try {
          dispatch(userLoggedIn(await mfetchjson('/api/_user')));
        } catch {
          // The verification link also works when the user is logged out.
        }
      } catch (error) {
        if (error instanceof APIError) {
          const code = (error.json as { code?: string }).code;
          if (code === 'email_verification_expired') setStatus('expired');
          else if (code === 'email_verification_used') setStatus('used');
          else if (code === 'email_verification_invalid') setStatus('invalid');
          else setStatus('error');
        } else {
          setStatus('error');
        }
      }
    };

    confirm();
  }, [dispatch, location.search]);

  const messages: Record<VerificationStatus, string> = {
    checking: '이메일 인증을 확인하고 있습니다.',
    success: '이메일 인증이 완료되었습니다.',
    expired: '인증 링크가 만료되었습니다. 계정 설정에서 인증 메일을 다시 요청해 주세요.',
    used: '이미 사용된 인증 링크입니다.',
    invalid: '유효하지 않은 인증 링크입니다.',
    error: '이메일 인증 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
  };

  return (
    <StaticPage className="" title="이메일 인증">
      <main className="document">
        <h1>이메일 인증</h1>
        <p>{messages[status]}</p>
        {status !== 'checking' && (
          <p>
            <Link to={status === 'success' ? '/' : '/settings'}>
              {status === 'success' ? '홈으로 이동' : '계정 설정으로 이동'}
            </Link>
          </p>
        )}
      </main>
    </StaticPage>
  );
};

export default VerifyEmail;
