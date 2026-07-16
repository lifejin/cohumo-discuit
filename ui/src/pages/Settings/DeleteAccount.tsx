import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { ButtonClose } from '../../components/Button';
import { FormField } from '../../components/Form';
import Input, { InputPassword } from '../../components/Input';
import Modal from '../../components/Modal';
import { APIError, mfetch } from '../../helper';
import { User } from '../../serverTypes';
import { snackAlertError } from '../../slices/mainSlice';

const DeleteAccount = ({ user }: { user: User }) => {
  const dispatch = useDispatch();

  const [open, setOpen] = useState(false);
  const handleClose = () => setOpen(false);

  const [confirm, setConfirm] = useState('');
  const [password, _setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const setPassword = (password: string) => {
    _setPassword(password);
    setPasswordError(false);
  };
  const handleOnDelete = async () => {
    try {
      const res = await mfetch(`/api/users/${user.username}`, {
        method: 'DELETE',
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        if (res.status === 403) {
          setPasswordError(true);
          return;
        }
        throw new APIError(res.status, await res.json());
      }
      alert('계정이 성공적으로 삭제되었습니다!');
      // Send the user to the home page.
      window.location.href = window.location.origin;
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  return (
    <>
      <button className="button-red" onClick={() => setOpen(true)}>
        계정 삭제
      </button>
      <Modal open={open} onClose={handleClose}>
        <div className="modal-card">
          <div className="modal-card-head">
            <div className="modal-card-title">계정 삭제</div>
            <ButtonClose onClick={handleClose} />
          </div>
          <div className="form modal-card-content">
            <div className="form-field">
              <p>삭제한 계정은 복구할 수 없습니다. 신중하게 진행해 주세요.</p>
            </div>
            <FormField
              label="비밀번호:"
              error={passwordError ? '비밀번호가 올바르지 않습니다.' : undefined}
            >
              <InputPassword value={password} onChange={(e) => setPassword(e.target.value)} />
            </FormField>
            <FormField label="계속하려면 '삭제'를 입력하세요:">
              <Input type="text" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </FormField>
          </div>
          <div className="modal-card-actions">
            <button className="button-red" onClick={handleOnDelete} disabled={confirm !== '삭제'}>
              삭제
            </button>
            <button onClick={handleClose}>취소</button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default DeleteAccount;
