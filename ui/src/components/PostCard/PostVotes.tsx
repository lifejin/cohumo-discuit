import type { MouseEvent } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { kRound, mfetchjson } from '../../helper';
import { useVoting } from '../../hooks';
import { Post } from '../../serverTypes';
import {
  loginPromptToggled,
  MainState,
  snackAlert,
  snackAlertError,
} from '../../slices/mainSlice';
import { RootState } from '../../store';

export interface PostVotesProps {
  className?: string;
  post: Post;
  sticky?: boolean;
  disabled?: boolean;
  mobile?: boolean;
}

const PostVotes = ({
  className = '',
  post,
  sticky = false,
  disabled = false,
  mobile = false,
}: PostVotesProps) => {
  const viewer = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = viewer !== null;
  const dispatch = useDispatch();

  const { upvotes, downvotes, vote, doVote } = useVoting<Post>(
    post.userVoted ? (post.userVotedUp ? true : false) : null,
    post.upvotes,
    post.downvotes
  );

  const points = upvotes - downvotes;
  const controlsDisabled = disabled;
  const upCls = 'arrow-up';
  const downCls = 'arrow-down';
  const upStyle = vote === true ? { color: 'var(--color-voted)' } : undefined;
  const downStyle = vote === false ? { color: 'var(--color-voted-down)' } : undefined;

  const handleVote = (event: MouseEvent<HTMLButtonElement>, up: boolean) => {
    event.preventDefault();
    event.stopPropagation();
    if (!loggedIn) {
      dispatch(loginPromptToggled());
      return;
    }
    if (post.deleted) {
      dispatch(snackAlert("Can't vote on a deleted post!", 'novotedeletedpost'));
      return;
    }
    doVote(
      up,
      async () =>
        mfetchjson('/api/_postVote', {
          method: 'POST',
          body: JSON.stringify({
            postId: post.id,
            up,
          }),
        }),
      () => undefined,
      (error) => {
        dispatch(snackAlertError(error));
      }
    );
  };

  if (mobile) {
    return (
      <div className="post-votes-m">
        <button
          className={'button-icon post-votes-arrow ' + upCls}
          disabled={controlsDisabled}
          style={upStyle}
          onClick={(event) => handleVote(event, true)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path
              d="m19.707 9.293-7-7a1 1 0 0 0-1.414 0l-7 7A1 1 0 0 0 5 11h3v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V11h3a1 1 0 0 0 .707-1.707z"
              fill="currentColor"
              data-name="Up"
            />
          </svg>
        </button>
        <div
          className="post-votes-no"
          title={`Upvotes: ${upvotes.toLocaleString()} • Downvotes: ${downvotes.toLocaleString()}`}
        >
          {kRound(points)}
        </div>
        <button
          className={'button-icon post-votes-arrow ' + downCls}
          disabled={controlsDisabled}
          style={downStyle}
          onClick={(event) => handleVote(event, false)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path
              d="m19.707 9.293-7-7a1 1 0 0 0-1.414 0l-7 7A1 1 0 0 0 5 11h3v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V11h3a1 1 0 0 0 .707-1.707z"
              fill="currentColor"
              data-name="Up"
            />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className={'post-votes' + (className === '' ? '' : ' ' + className)}>
      <div className={'post-votes-content' + (sticky ? ' is-sticky' : '')}>
        <button
          className={'button-clear post-votes-arrow ' + upCls}
          disabled={controlsDisabled}
          style={upStyle}
          onClick={(event) => handleVote(event, true)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M17.9188 8.17969H11.6888H6.07877C5.11877 8.17969 4.63877 9.33969 5.31877 10.0197L10.4988 15.1997C11.3288 16.0297 12.6788 16.0297 13.5088 15.1997L15.4788 13.2297L18.6888 10.0197C19.3588 9.33969 18.8788 8.17969 17.9188 8.17969Z"
              fill="currentColor"
            />
          </svg>
        </button>
        <div
          className="post-votes-no"
          title={`Upvotes: ${upvotes.toLocaleString()} • Downvotes: ${downvotes.toLocaleString()}`}
        >
          {kRound(points)}
        </div>
        <button
          className={'button-clear post-votes-arrow ' + downCls}
          disabled={controlsDisabled}
          style={downStyle}
          onClick={(event) => handleVote(event, false)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M17.9188 8.17969H11.6888H6.07877C5.11877 8.17969 4.63877 9.33969 5.31877 10.0197L10.4988 15.1997C11.3288 16.0297 12.6788 16.0297 13.5088 15.1997L15.4788 13.2297L18.6888 10.0197C19.3588 9.33969 18.8788 8.17969 17.9188 8.17969Z"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default PostVotes;
