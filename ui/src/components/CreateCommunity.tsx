import PropTypes from 'prop-types';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { communityAboutMaxLength, communityDisplayNameMaxLength, communityNameMaxLength } from '../config';
import { mfetch } from '../helper';
import { useInputUsername } from '../hooks';
import { Community } from '../serverTypes';
import { sidebarCommunitiesUpdated, snackAlertError } from '../slices/mainSlice';
import { RootState } from '../store';
import { ButtonClose } from './Button';
import { FormField } from './Form';
import { InputWithCount, useInputMaxLength } from './Input';
import Modal from './Modal';

const CreateCommunity = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [name, handleNameChange] = useInputUsername(communityNameMaxLength);
  const [displayName, handleDisplayNameChange] = useInputMaxLength(communityDisplayNameMaxLength);
  const [description, handleDescChange] = useInputMaxLength(communityAboutMaxLength);

  const communities = useSelector<RootState>(
    (state) => state.main.sidebarCommunities
  ) as Community[];

  const dispatch = useDispatch();
  const history = useHistory();

  const [formError, setFormError] = useState('');

  const handleCreate = async () => {
    if (name.length < 3) {
      alert('커뮤니티 아이디는 최소 3자 이상이어야 합니다.');
      return;
    }
    if (displayName.trim().length < 1) {
      alert('커뮤니티 표시명을 입력해 주세요.');
      return;
    }
    try {
      const res = await mfetch('/api/communities', {
        method: 'POST',
        body: JSON.stringify({ name, displayName, about: description }),
      });
      if (res.ok) {
        const community = await res.json();
        dispatch(sidebarCommunitiesUpdated([...communities, community]));
        onClose();
        history.push(`/${name}`);
      } else if (res.status === 409) {
        setFormError('이미 사용 중인 커뮤니티 아이디입니다.');
      } else {
        const error = await res.json();
        if (error.code === 'not_enough_points') {
          setFormError(
            `커뮤니티를 만들려면 최소 ${import.meta.env.VITE_FORUMCREATIONREQPOINTS} 포인트가 필요합니다.`
          );
        } else if (error.code === 'max_limit_reached') {
          setFormError('운영할 수 있는 커뮤니티 수 한도에 도달했습니다.');
        } else {
          throw new Error(JSON.stringify(error));
        }
      }
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-card modal-form modal-create-comm">
        <div className="modal-card-head">
          <div className="modal-card-title">커뮤니티 만들기</div>
          <ButtonClose onClick={onClose} />
        </div>
        <div className="form modal-card-content flex-column inner-gap-1">
          <FormField
            label="커뮤니티 아이디"
            description="URL에 사용되는 고유 아이디입니다. 나중에 변경할 수 없습니다."
          >
            <InputWithCount
              value={name}
              onChange={handleNameChange}
              maxLength={communityNameMaxLength}
              style={{ marginBottom: '0' }}
              autoFocus
            />
          </FormField>
          <FormField
            label="커뮤니티 표시명"
            description="화면에 표시되는 커뮤니티 이름입니다."
          >
            <InputWithCount
              value={displayName}
              onChange={handleDisplayNameChange}
              maxLength={communityDisplayNameMaxLength}
              style={{ marginBottom: '0' }}
            />
          </FormField>
          <FormField
            label="설명"
            description="커뮤니티가 어떤 곳인지 짧게 소개해 주세요."
          >
            <InputWithCount
              value={description}
              onChange={handleDescChange}
              textarea
              rows={4}
              maxLength={communityAboutMaxLength}
            />
          </FormField>
          {formError !== '' && (
            <div className="form-field">
              <div className="form-error text-center">{formError}</div>
            </div>
          )}
          <FormField>
            <button onClick={handleCreate} className="button-main" style={{ width: '100%' }}>
              만들기
            </button>
          </FormField>
        </div>
      </div>
    </Modal>
  );
};

CreateCommunity.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default CreateCommunity;
