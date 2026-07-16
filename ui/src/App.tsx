import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Redirect, Route, Switch, useHistory, useLocation } from 'react-router-dom';
import { getGlobalAppData } from './appData';
import AppUpdate from './AppUpdate';
import { analyticsConsentGranted } from './analyticsConsentStorage';
import AnalyticsConsent from './components/AnalyticsConsent';
import BottomNavbar from './components/BottomNavbar';
import { ButtonClose } from './components/Button';
import CreateCommunity from './components/CreateCommunity';
import ExampleDashboard from './components/Dashboard/ExampleDashboard';
import LoginPrompt from './components/LoginPrompt';
import Modal from './components/Modal';
import Navbar from './components/Navbar';
import NotificationsView from './components/Navbar/NotificationsView';
import SaveToListModal from './components/SaveToListModal';
import Sidebar from './components/Sidebar';
import Signup from './components/Signup';
import Snacks from './components/Snacks';
import { isDeviceStandalone, mfetchjson } from './helper';
import { useCanonicalTag, useIsMobile, useLoading, useWindowWidth } from './hooks';
import { installKoreanDomTranslator } from './i18n/ko';
import About from './pages/About';
import AdminDashboard from './pages/AdminDashboard';
import AllCommunities from './pages/AllCommunities';
import AppLoading from './pages/AppLoading';
import Community from './pages/Community';
import DeleteAccount from './pages/DeleteAccount';
import Guidelines from './pages/Guidelines';
import Home from './pages/Home';
import { List, Lists } from './pages/Lists';
import Login from './pages/Login';
import MarkdownGuide from './pages/MarkdownGuide';
import ModeratorGuidelines from './pages/ModeratorGuidelines';
import Modtools from './pages/Modtools';
import NotFound from './pages/NotFound';
import Offline from './pages/Offline';
import Post from './pages/Post';
import PrivacyPolicy from './pages/PrivacyPolicy';
import RightsReport from './pages/RightsReport';
import Search from './pages/Search';
import Settings from './pages/Settings';
import { getDevicePreference } from './pages/Settings/devicePrefs';
import Terms from './pages/Terms';
import User from './pages/User';
import VerifyEmail from './pages/VerifyEmail';
import PushNotifications from './PushNotifications';
import {
  createCommunityModalOpened,
  initialFieldsSet,
  loginModalOpened,
  MainState,
  markNotificationAsSeen,
  signupModalOpened,
  snackAlert,
  userLoggedIn,
} from './slices/mainSlice';
import { RootState } from './store';
import LoginForm from './views/LoginForm';

// Value taken from _mixins.scss file.
const tabletBreakpoint = 1170;

getGlobalAppData().historyLength = 0;

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    return installKoreanDomTranslator();
  }, []);

  // Note that window.navigator.onLine cannot always be trusted. It's false
  // value can be trusted, but it's true value cannot be.
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  useEffect(() => {
    const listner = () => {
      const online = window.navigator.onLine;
      if (online) {
        setTimeout(() => setIsOnline(online), 2000);
      } else {
        setIsOnline(online);
      }
    };
    window.addEventListener('online', listner);
    window.addEventListener('offline', listner);
    return () => {
      window.removeEventListener('online', listner);
      window.removeEventListener('offline', listner);
    };
  }, []);

  const [loading, setLoading] = useLoading();
  useEffect(() => {
    if (!isOnline) return;
    (async function () {
      // See if user is logged in. This is the first API call.
      try {
        // const initial = await mfetchjson('/api/_initial');
        const res = await fetch('/api/_initial');

        if (!res.ok) {
          if (res.status === 408) {
            setIsOnline(false);
            return;
          }
          throw new Error(await res.text());
        }

        const initial = await res.json();

        // Save CSRF token in localStorage because service workers don't cache
        // Cookies.
        const csrfToken = res.headers.get('Csrf-Token');
        if (csrfToken) {
          window.localStorage.setItem('csrftoken', csrfToken);
        }
        dispatch(initialFieldsSet(initial));
        if (
          initial.emailVerificationRequired &&
          window.sessionStorage.getItem('email_verification_send_failed') === 'true'
        ) {
          window.sessionStorage.removeItem('email_verification_send_failed');
          dispatch(
            snackAlert(
              '가입은 완료됐지만 인증 메일을 보내지 못했습니다. 설정에서 다시 보내주세요.',
              'email_verification_send_failed',
              7000
            )
          );
        } else if (!initial.emailVerificationRequired) {
          window.sessionStorage.removeItem('email_verification_send_failed');
        }
      } catch (err) {
        console.error(err);
        dispatch(snackAlert('Something went wrong.'));
      }
      setLoading('loaded');
    })();
  }, [isOnline, dispatch, setLoading]);

  // Analytics.
  useEffect(() => {
    if (!isOnline || !analyticsConsentGranted()) return;
    const f = async () => {
      if (isDeviceStandalone()) {
        // Track PWA use.
        try {
          await mfetchjson(`/api/analytics`, {
            method: 'POST',
            body: JSON.stringify({
              event: 'pwa_use',
            }),
          });
        } catch (error) {
          console.error(error);
        }
      }
    };
    f();
  }, [isOnline]);

  // Check if there're new notifications every 5 secs.
  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const emailVerificationRequired = useSelector<RootState>(
    (state) => state.main.emailVerificationRequired
  ) as boolean;
  const loggedIn = user !== null;
  useEffect(() => {
    if (loggedIn) {
      const timerId = setInterval(async () => {
        try {
          const rUser = await mfetchjson(`/api/_user`);
          dispatch(userLoggedIn(rUser));
        } catch (error) {
          console.error(error);
        }
      }, 5000);
      return () => clearInterval(timerId);
    }
  }, [loggedIn, dispatch]);

  const width = useWindowWidth();

  const notifsNewCount = useSelector<RootState>(
    (state) => state.main.notifications.newCount
  ) as MainState['notifications']['newCount'];
  const notifsNewCountStr = notifsNewCount > 0 ? `(${notifsNewCount}) ` : '';
  const titleTemplate = `${notifsNewCountStr} %s - ${import.meta.env.VITE_SITENAME}`;

  const loginModalOpen = useSelector<RootState>(
    (state) => state.main.loginModalOpen
  ) as MainState['loginModalOpen'];
  const signupModalOpen = useSelector<RootState>(
    (state) => state.main.signupModalOpen
  ) as MainState['signupModalOpen'];

  const createCommunityOpen = useSelector<RootState>(
    (state) => state.main.createCommunityModalOpen
  ) as MainState['createCommunityModalOpen'];

  // Offline page is only rendered if the user goes to a new page while the
  // internet connectivity is lost.
  const [showOfflinePage, setShowOfflinePage] = useState(!window.navigator.onLine);
  const location = useLocation();
  useEffect(() => {
    setShowOfflinePage(!window.navigator.onLine);
  }, [location]);
  useEffect(() => {
    if (isOnline) setShowOfflinePage(false);
  }, [isOnline]);

  // Device preferences:
  const settingsChanged = useSelector<RootState>(
    (state) => state.main.settingsChanged
  ) as MainState['settingsChanged'];
  useEffect(() => {
    if (getDevicePreference('font') === 'system') {
      document.documentElement.classList.add('is-system-font');
      return () => {
        document.documentElement.classList.remove('is-system-font');
      };
    }
  }, [settingsChanged]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const notifId = params.get('fromNotif');
    if (notifId) {
      dispatch(markNotificationAsSeen(notifId));
    }
  }, [location, dispatch]);

  const isMobile = useIsMobile(true);

  if (!isOnline && showOfflinePage) {
    return <Offline />;
  }

  if (loading === 'initial') {
    return null;
  } else if (loading === 'loading') {
    return <AppLoading />;
  }

  const deviceStandalone = isDeviceStandalone();

  return (
    <>
      <Helmet
        defaultTitle={`${notifsNewCountStr} ${import.meta.env.VITE_SITENAME}`}
        titleTemplate={titleTemplate}
      >
        <meta property="og:site_name" content={import.meta.env.VITE_SITENAME} />
      </Helmet>
      <ScrollToTop />
      <CanonicalTag />
      <Navbar />
      {emailVerificationRequired && loggedIn && !user.emailConfirmedAt && (
        <div className="email-verification-banner" role="status">
          <span>
            {user.email
              ? '이메일 인증 전에는 게시글·댓글 작성과 투표 등 회원 기능이 제한됩니다.'
              : '회원 기능을 사용하려면 이메일을 등록하고 인증해야 합니다.'}
          </span>
          <Link to="/settings">이메일 인증하기</Link>
        </div>
      )}
      {isMobile && deviceStandalone && <BottomNavbar />}
      <AppUpdate />
      <AnalyticsConsent />
      <PushNotifications />
      {width <= tabletBreakpoint && <Sidebar mobile />}
      <AppSwitch />
      <Snacks />
      <SaveToListModal />
      <LoginPrompt />
      <Signup open={signupModalOpen} onClose={() => dispatch(signupModalOpened(false))} />
      <Modal
        open={loginModalOpen}
        onClose={() => dispatch(loginModalOpened(false))}
        noOuterClickClose={false}
      >
        <div className="modal-card modal-form modal-login">
          <div className="modal-card-head">
            <div className="modal-card-title">Login</div>
            <ButtonClose onClick={() => dispatch(loginModalOpened(false))} />
          </div>
          <LoginForm isModal />
          <div className="login-account-delete">
            정지되어 로그인할 수 없나요?{' '}
            <Link to="/delete-account" onClick={() => dispatch(loginModalOpened(false))}>
              계정 삭제
            </Link>
          </div>
        </div>
      </Modal>
      <CreateCommunity
        open={createCommunityOpen}
        onClose={() => dispatch(createCommunityModalOpened(false))}
      />
    </>
  );
};

export default App;

const AppSwitch = () => {
  const location = useLocation();
  const isFeedRoute = isFeedPath(location.pathname);
  const isPostRoute = isPostPath(location.pathname);
  const [cachedFeedLocation, setCachedFeedLocation] = useState<typeof location | null>(
    isFeedRoute ? location : null
  );

  useLayoutEffect(() => {
    if (isFeedRoute) {
      setCachedFeedLocation(location);
    } else if (!isPostRoute) {
      setCachedFeedLocation(null);
    }
  }, [isFeedRoute, isPostRoute, location]);

  const keptAliveFeedLocation = isFeedRoute
    ? location
    : isPostRoute
      ? cachedFeedLocation
      : null;

  return (
    <>
      {keptAliveFeedLocation && (
        <div
          aria-hidden={!isFeedRoute || undefined}
          style={{ display: isFeedRoute ? 'contents' : 'none' }}
        >
          <Switch location={keptAliveFeedLocation}>
            <Route exact path={['/', '/subscriptions', '/all']}>
              <Home />
            </Route>
            <Route exact path="/:name">
              <Community />
            </Route>
          </Switch>
        </div>
      )}
      <Switch>
        {import.meta.env.MODE !== 'production' && (
          <Route path="/test-dashboard">
            <ExampleDashboard />
          </Route>
        )}
        <Route exact path="/search">
          <Search />
        </Route>
        <ProtectedRoute path="/notifications">
          <div className="page-content page-notifications wrap">
            <NotificationsView />
          </div>
        </ProtectedRoute>
        <Route path="/new">
          <NotFound />
        </Route>
        <ProtectedRoute path="/settings">
          <Settings />
        </ProtectedRoute>
        <Route exact path="/login">
          <Login />
        </Route>
        <Route exact path="/delete-account">
          <DeleteAccount />
        </Route>
        <Route exact path={['/', '/subscriptions', '/all']} />
        {/* Moderating feed is hidden for now. See FUTURE_NOTES.md. */}
        <Route exact path="/moderating">
          <NotFound />
        </Route>
        <Route exact path="/communities">
          <AllCommunities />
        </Route>
        <ProtectedRoute path="/admin">
          <AdminDashboard />
        </ProtectedRoute>
        <Route exact path="/about">
          <About />
        </Route>
        <Route exact path="/guidelines">
          <Guidelines />
        </Route>
        <Route exact path="/moderator-guidelines">
          <ModeratorGuidelines />
        </Route>
        <Route exact path="/terms">
          <Terms />
        </Route>
        <Route exact path="/privacy-policy">
          <PrivacyPolicy />
        </Route>
        <Route exact path="/rights-report">
          <RightsReport />
        </Route>
        <Route exact path="/verify-email">
          <VerifyEmail />
        </Route>
        <Route exact path="/markdown_guide">
          <MarkdownGuide />
        </Route>
        <Route exact path="/@:username">
          <User />
        </Route>
        <Route exact path="/@:username/lists">
          <Lists />
        </Route>
        <Route exact path="/@:username/lists/:listName">
          <List />
        </Route>
        <Route exact path="/:name" />
        <ProtectedRoute path="/:name/modtools">
          <Modtools />
        </ProtectedRoute>
        <Route exact path={['/:name/post/:id', '/:name/post/:id/:commentId']}>
          <Post />
        </Route>
        <Route path="*">
          <NotFound />
        </Route>
      </Switch>
    </>
  );
};

const nonCommunityPaths = new Set([
  '/about',
  '/admin',
  '/communities',
  '/delete-account',
  '/guidelines',
  '/login',
  '/markdown_guide',
  '/moderating',
  '/moderator-guidelines',
  '/new',
  '/notifications',
  '/privacy-policy',
  '/rights-report',
  '/search',
  '/settings',
  '/terms',
  '/test-dashboard',
  '/verify-email',
]);

function isFeedPath(pathname: string) {
  if (pathname === '/' || pathname === '/subscriptions' || pathname === '/all') return true;
  if (nonCommunityPaths.has(pathname) || pathname.startsWith('/@')) return false;
  return /^\/[^/]+\/?$/.test(pathname);
}

function isPostPath(pathname: string) {
  return /^\/[^/]+\/post\/[^/]+(?:\/[^/]+)?\/?$/.test(pathname);
}

/*
 * Redirects the logged out user to the login page.
 *
 */
const ProtectedRoute = ({ children, path }: { children: React.ReactNode; path: string }) => {
  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = user !== null;

  return (
    <Route
      path={path}
      render={({ location }) =>
        loggedIn ? (
          children
        ) : (
          <Redirect
            to={{
              pathname: '/login',
              state: { from: location },
            }}
          />
        )
      }
    />
  );
};

/*
 * Scroll to top when moving between pages unless
 * the user is using back and forward buttons of the
 * browser.
 *
 */
const ScrollToTop = () => {
  const location = useLocation<{ fromBottomNav: boolean }>();
  const history = useHistory();
  const scrollPositions = useRef<{ [key: string]: number }>({});
  const locationKeyRef = useRef('');
  const locationKey = `${location.key || ''}:${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      const previous = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = previous;
      };
    }
  }, []);

  useEffect(() => {
    locationKeyRef.current = locationKey;
  }, [locationKey]);

  useEffect(() => {
    const saveScroll = () => {
      scrollPositions.current[locationKeyRef.current] = window.scrollY;
    };

    saveScroll();
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      saveScroll();
      window.removeEventListener('scroll', saveScroll);
    };
  }, []);

  useLayoutEffect(() => {
    const restoreScroll = (
      scrollY: number,
      anchor?: { postId: string; viewportOffset: number }
    ) => {
      const startedAt = performance.now();
      let frame: number | undefined;
      let cancelled = false;

      const cancel = () => {
        cancelled = true;
        if (frame !== undefined) window.cancelAnimationFrame(frame);
      };

      window.addEventListener('touchstart', cancel, { passive: true, once: true });
      window.addEventListener('wheel', cancel, { passive: true, once: true });

      const tick = () => {
        if (cancelled) return;
        const postCard = anchor
          ? Array.from(document.querySelectorAll<HTMLElement>('[data-feed-post-id]')).find(
              (element) => element.dataset.feedPostId === anchor.postId
            )
          : undefined;

        if (postCard && anchor) {
          window.scrollBy(0, postCard.getBoundingClientRect().top - anchor.viewportOffset);
        } else {
          window.scrollTo(0, scrollY);
        }

        if (performance.now() - startedAt < 1000) {
          frame = window.requestAnimationFrame(tick);
        }
      };
      tick();

      return () => {
        cancel();
        window.removeEventListener('touchstart', cancel);
        window.removeEventListener('wheel', cancel);
      };
    };

    let stopRestoring: (() => void) | undefined;
    if (history.action !== 'POP' && !(location.state && location.state.fromBottomNav)) {
      window.scrollTo(0, 0);
    } else if (history.action === 'POP') {
      stopRestoring = restoreScroll(
        scrollPositions.current[locationKey] || 0,
        getGlobalAppData().feedScrollAnchors?.[locationKey]
      );
    }
    getGlobalAppData().historyLength!++;
    return stopRestoring;
  }, [locationKey, location.state, history]);

  return null;
};

const CanonicalTag = () => {
  const location = useLocation();
  useCanonicalTag(window.location.origin + window.location.pathname, [location]);
  return null;
};
