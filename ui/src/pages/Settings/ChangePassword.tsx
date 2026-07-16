import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { ButtonClose } from '../../components/Button';
import { FormField } from '../../components/Form';
import { InputPassword } from '../../components/Input';
import Modal from '../../components/Modal';
import { APIError, mfetch } from '../../helper';
import { snackAlert, snackAlertError } from '../../slices/mainSlice';

const ChangePassword = () => {
  const [open, setOpen] = useState(false);
  const handleClose = () => setOpen(false);

  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  useEffect(() => {
    setPassword('');
    setNewPassword('');
    setRepeatPassword('');
  }, [open]);

  const dispatch = useDispatch();
  const changePassword = async () => {
    if (newPassword !== repeatPassword) {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (newPassword.length < 8) {
      alert('비밀번호가 너무 짧습니다.');
      return;
    }
    try {
      const res = await mfetch('/api/_settings?action=changePassword', {
        method: 'POST',
        body: JSON.stringify({
          password,
          newPassword,
          repeatPassword,
        }),
      });
      if (!res.ok) {
        if (res.status === 401) {
          alert('기존 비밀번호가 올바르지 않습니다.');
          return;
        }
        throw new APIError(res.status, await res.json());
      } else {
        dispatch(snackAlert('비밀번호를 변경했습니다.'));
        setOpen(false);
      }
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} style={{ alignSelf: 'flex-start' }}>
        비밀번호 변경
      </button>
      <Modal open={open} onClose={handleClose}>
        <div className="modal-card modal-change-password">
          <div className="modal-card-head">
            <div className="modal-card-title">비밀번호 변경</div>
            <ButtonClose onClick={handleClose} />
          </div>
          <div
            className="form modal-card-content"
            onKeyDown={(e) => e.key === 'Enter' && changePassword()}
            role="none"
          >
            <FormField label="기존 비밀번호">
              <InputPassword
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
            </FormField>
            <FormField label="새 비밀번호">
              <InputPassword value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </FormField>
            <FormField label="비밀번호 확인">
              <InputPassword
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
              />
            </FormField>
          </div>
          <div className="modal-card-actions">
            <button className="button-main" onClick={changePassword}>
              비밀번호 변경
            </button>
            <button onClick={handleClose}>취소</button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ChangePassword;
