import clsx from 'clsx';
import { useDispatch, useSelector } from 'react-redux';
import { MainState, signupModalOpened } from '../slices/mainSlice';
import { RootState } from '../store';

export interface WelcomeBannerProps extends React.HTMLAttributes<HTMLDivElement> {
  hideIfMember?: boolean;
}

const WelcomeBanner = ({
  className,
  children,
  hideIfMember = false,
  ...props
}: WelcomeBannerProps) => {
  const dispatch = useDispatch();

  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = user !== null;

  if (hideIfMember && loggedIn) {
    return null;
  }

  return (
    <div
      className={clsx(
        'card card-sub card-padding home-welcome',
        !loggedIn && 'is-guest',
        className
      )}
      {...props}
    >
      <div className="home-welcome-text">
        <div className="home-welcome-join">Cohumo</div>
        <div className="home-welcome-subtext">
          커뮤니티 유머와 짤을 한곳에 모아 보는 공간입니다. 누구나 댓글로 함께 웃을 수 있어요.
          <br />
          <br />
          설정에 따라 전체 또는 구독한 커뮤니티 글을 볼 수 있습니다.
          <br />
          비로그인 사용자는 전체 커뮤니티 글이 표시됩니다.
          <br />
          기본은 인기순이며 최신순·활동순·기간별 인기순과 출처 필터를 지원합니다.
        </div>
      </div>
      <div className="home-welcome-buttons">
        <>{children}</>
        {!loggedIn && (
          <button onClick={() => dispatch(signupModalOpened())}>가입하고 댓글 쓰기</button>
        )}
      </div>
    </div>
  );
};

export default WelcomeBanner;
