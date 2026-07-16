import clsx from 'clsx';
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { mfetchjson } from '../../helper';
import { Community } from '../../serverTypes';
import { communityAdded } from '../../slices/communitiesSlice';
import { loginPromptToggled, MainState, snackAlertError } from '../../slices/mainSlice';
import { RootState } from '../../store';

export interface JoinButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  community: Community;
}

const JoinButton = ({ className, community, ...rest }: JoinButtonProps) => {
  const loggedIn =
    (useSelector<RootState>((state) => state.main.user) as MainState['user']) !== null;
  const dispatch = useDispatch();

  const joined = community ? community.userJoined : false;
  const handleFollow = async () => {
    if (!loggedIn) {
      dispatch(loginPromptToggled());
      return;
    }
    const message = `커뮤니티에서 탈퇴하면 '${community.name}'의 운영자 권한을 잃게 됩니다. 정말 탈퇴하시겠습니까?`;
    if (community.userMod && !confirm(message)) {
      return;
    }
    try {
      const rcomm = await mfetchjson('/api/_joinCommunity', {
        method: 'POST',
        body: JSON.stringify({ communityId: community.id, leave: joined }),
      });
      dispatch(communityAdded(rcomm));
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  return (
    <button onClick={handleFollow} className={clsx(!joined && 'button-main', className)} {...rest}>
      {joined ? '가입됨' : '가입'}
    </button>
  );
};

export default JoinButton;
