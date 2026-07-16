import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  getNotificationsPermissions,
  shouldAskForNotificationsPermissions,
} from '../../PushNotifications';
import CommunityProPic from '../../components/CommunityProPic';
import Dropdown from '../../components/Dropdown';
import { FormField, FormSection } from '../../components/Form';
import ImageEditModal from '../../components/ImageEditModal';
import Input, { Checkbox } from '../../components/Input';
import CommunityLink from '../../components/PostCard/CommunityLink';
import {
  APIError,
  isDeviceStandalone,
  mfetch,
  mfetchjson,
  selectImageCopyURL,
  validEmail,
} from '../../helper';
import { useIsChanged } from '../../hooks';
import { Mute, Mutes, MuteType } from '../../serverTypes';
import {
  MainState,
  mutesAdded,
  settingsChanged,
  snackAlert,
  snackAlertError,
  topNavbarAutohideDisabledChanged,
  unmuteCommunity,
  unmuteUser,
  userLoggedIn,
} from '../../slices/mainSlice';
import { RootState } from '../../store';
import ChangePassword from './ChangePassword';
import DeleteAccount from './DeleteAccount';
import { getDevicePreference, setDevicePreference } from './devicePrefs';

const Settings = () => {
  const dispatch = useDispatch();
  const user = (useSelector<RootState>((state) => state.main.user) as MainState['user'])!;
  const loggedIn = user !== null;
  const emailVerificationRequired = useSelector<RootState>(
    (state) => state.main.emailVerificationRequired
  ) as boolean;
  const devEmailVerification = useSelector<RootState>(
    (state) => state.main.devEmailVerification
  ) as boolean;

  const mutes = useSelector<RootState>((state) => state.main.mutes) as MainState['mutes'];
  const [aboutMe, setAboutMe] = useState(user.aboutMe || '');
  const [email, setEmail] = useState(user.email || '');
  const [sendingEmailVerification, setSendingEmailVerification] = useState(false);
  const [creatingDevVerificationLink, setCreatingDevVerificationLink] = useState(false);
  const [devVerificationURL, setDevVerificationURL] = useState('');

  const handleSendEmailVerification = async () => {
    setSendingEmailVerification(true);
    try {
      await mfetchjson('/api/email_verification/send', { method: 'POST' });
      dispatch(snackAlert('인증 메일을 보냈습니다.', 'email_verification_sent'));
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setSendingEmailVerification(false);
    }
  };

  const handleCreateDevVerificationLink = async () => {
    setCreatingDevVerificationLink(true);
    try {
      const result = await mfetchjson<{
        verificationURL?: string;
        alreadyConfirmed?: boolean;
      }>('/api/dev/email_verification/link', { method: 'POST' });
      if (result.alreadyConfirmed) {
        dispatch(snackAlert('이미 인증된 이메일입니다.', 'email_already_verified'));
        return;
      }
      setDevVerificationURL(result.verificationURL || '');
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setCreatingDevVerificationLink(false);
    }
  };

  const [notifsSettings, _setNotifsSettings] = useState({
    upvoteNotifs: !user.upvoteNotificationsOff,
    replyNotifs: !user.replyNotificationsOff,
  });
  const setNotifsSettings = (key: string, val: unknown) => {
    _setNotifsSettings((prev) => {
      return {
        ...prev,
        [key]: val,
      };
    });
  };

  const homeFeedOptions = {
    all: 'All',
    subscriptions: 'Subscriptions',
  };

  const [homeFeed, setHomeFeed] = useState(user.homeFeed);

  const [rememberFeedSort, setRememberFeedSort] = useState(user.rememberFeedSort);
  const [enableEmbeds, setEnableEmbeds] = useState(!user.embedsOff);
  const [showUserProfilePictures, setShowUserProfilePictures] = useState(
    !user.hideUserProfilePictures
  );
  const [requireAltText, setRequireAltText] = useState(user.requireAltText);

  const fontOptions = {
    custom: 'Custom', // value -> display name
    system: 'System',
  };

  // Per-device preferences:
  const [font, setFont] = useState(
    (getDevicePreference('font') ?? 'custom') as keyof typeof fontOptions
  );
  const [infiniteScrollingDisabed, setInfinitedScrollingDisabled] = useState(
    getDevicePreference('infinite_scrolling_disabled') === 'true'
  );
  const [topNavbarAutohideDisabled, setTopNavbarAutohideDisabled] = useState(
    getDevicePreference('top_navbar_autohide_disabled') === 'true'
  );

  const [changed, resetChanged] = useIsChanged([
    aboutMe /*, email*/,
    notifsSettings,
    homeFeed,
    rememberFeedSort,
    enableEmbeds,
    email,
    showUserProfilePictures,
    font,
    infiniteScrollingDisabed,
    requireAltText,
    topNavbarAutohideDisabled,
  ]);

  const applicationServerKey = useSelector<RootState>(
    (state) => state.main.vapidPublicKey
  ) as MainState['vapidPublicKey'];
  const [notificationsPermissions, setNotificationsPermissions] = useState<string>(
    window.Notification && Notification.permission
  );
  useEffect(() => {
    let cleanupFunc: () => void,
      cancelled = false;
    const f = async () => {
      if ('permissions' in navigator) {
        const status = await navigator.permissions.query({ name: 'notifications' });
        const listener = () => {
          if (!cancelled) {
            setNotificationsPermissions(status.state);
          }
        };
        status.addEventListener('change', listener);
        cleanupFunc = () => status.removeEventListener('change', listener);
      }
    };
    f();
    return () => {
      cancelled = true;
      if (cleanupFunc) cleanupFunc();
    };
  }, []);
  const [canEnableWebPushNotifications, setCanEnableWebPushNotifications] = useState(
    shouldAskForNotificationsPermissions(loggedIn, applicationServerKey, false)
  );
  useEffect(() => {
    setCanEnableWebPushNotifications(
      shouldAskForNotificationsPermissions(loggedIn, applicationServerKey, false)
    );
  }, [notificationsPermissions]);

  const handleEnablePushNotifications = async () => {
    await getNotificationsPermissions(loggedIn, applicationServerKey!);
  };

  const deviceStandalone = isDeviceStandalone();

  const handleSave = async () => {
    if (email === '' || !validEmail(email)) {
      dispatch(snackAlert('올바른 이메일 주소를 입력해 주세요.'));
      return;
    }
    // Save device preferences first:
    setDevicePreference('font', font);
    setDevicePreference('infinite_scrolling_disabled', infiniteScrollingDisabed ? 'true' : 'false');
    if (deviceStandalone) {
      setDevicePreference(
        'top_navbar_autohide_disabled',
        topNavbarAutohideDisabled ? 'true' : 'false'
      );
      dispatch(topNavbarAutohideDisabledChanged(topNavbarAutohideDisabled));
    }
    try {
      const res = await mfetch(`/api/_settings?action=updateProfile`, {
        method: 'POST',
        body: JSON.stringify({
          aboutMe,
          upvoteNotificationsOff: !notifsSettings.upvoteNotifs,
          replyNotificationsOff: !notifsSettings.replyNotifs,
          homeFeed,
          rememberFeedSort,
          embedsOff: !enableEmbeds,
          email,
          hideUserProfilePictures: !showUserProfilePictures,
          requireAltText,
        }),
      });
      if (!res.ok) throw new APIError(res.status, await res.json());
      const ruser = await res.json();
      dispatch(userLoggedIn(ruser));
      if (emailVerificationRequired && res.headers.get('Email-Verification-Sent') === 'false') {
        dispatch(
          snackAlert(
            '설정은 저장됐지만 인증 메일을 보내지 못했습니다. 다시 보내기를 이용해 주세요.',
            'email_verification_send_failed',
            7000
          )
        );
      } else {
        dispatch(snackAlert('Settings saved.', 'settings_saved'));
      }
      resetChanged();
      dispatch(settingsChanged());
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  const proPicAPIEndpoint = `/api/users/${user.username}/pro_pic`;
  const [profilePicModalOpen, setProfilePicModalOpen] = useState(false);
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  const [isDeletingPic, setIsDeletingPic] = useState(false);

  const handleUploadProfilePic = async (file: File) => {
    if (isUploadingPic) return;

    try {
      setIsUploadingPic(true);
      const formData = new FormData();
      formData.append('image', file);

      const ruser = await mfetchjson(proPicAPIEndpoint, {
        method: 'POST',
        body: formData,
      });

      dispatch(userLoggedIn(ruser));
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setIsUploadingPic(false);
    }
  };

  const handleDeleteProfilePic = async () => {
    if (isDeletingPic) return;

    try {
      setIsDeletingPic(true);
      const ruser = await mfetchjson(proPicAPIEndpoint, {
        method: 'DELETE',
      });

      dispatch(userLoggedIn(ruser));
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setIsDeletingPic(false);
    }
  };

  const handleSaveProfilePicAlt = async (altText: string) => {
    try {
      if (!user.proPic) return dispatch(snackAlert('No profile picture to update.'));
      const proPicId = user.proPic.id;
      await mfetchjson(`/api/images/${proPicId}`, {
        method: 'PUT',
        body: JSON.stringify({ altText }),
      });

      user.proPic.altText = altText;
      dispatch(snackAlert('Alt text saved.'));
      setProfilePicModalOpen(false);
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  const handleUnmute = async (mute: Mute) => {
    // try {
    //   await mfetchjson(`/api/mutes/${mute.id}`, {
    //     method: 'DELETE',
    //   });
    //   setMutes((mutes) => {
    //     let array, fieldName;
    //     if (mute.type === 'community') {
    //       array = mutes.communityMutes;
    //       fieldName = 'communityMutes';
    //     } else {
    //       array = mutes.userMutes;
    //       fieldName = 'userMutes';
    //     }
    //     array = array.filter((m) => m.id !== mute.id);
    //     return {
    //       ...mutes,
    //       [fieldName]: array,
    //     };
    //   });
    // } catch (error) {
    //   dispatch(snackAlertError(error));
    // }
    if (mute.type === 'community') {
      const community = mute.mutedCommunity!;
      dispatch(unmuteCommunity(community.id, community.name));
    } else {
      const user = mute.mutedUser!;
      dispatch(unmuteUser(user.id, user.username));
    }
  };

  const handleUnmuteAll = async (type: MuteType) => {
    try {
      await mfetchjson(`/api/mutes?type=${type || ''}`, {
        method: 'DELETE',
      });
      const newMutes: Mutes = {
        ...mutes,
      };
      if (type === 'user') {
        newMutes.userMutes = [];
      } else if (type === 'community') {
        newMutes.communityMutes = [];
      }
      dispatch(mutesAdded(newMutes));
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  const renderMute = (mute: Mute) => {
    if (mute.type === 'community') {
      const community = mute.mutedCommunity!;
      return (
        <div className="mute-list-item">
          <CommunityLink
            name={community.name}
            displayName={community.displayName}
            proPic={community.proPic}
          />
          <button onClick={() => handleUnmute(mute)}>Unmute</button>
        </div>
      );
    }
    if (mute.type === 'user') {
      const user = mute.mutedUser!;
      return (
        <div>
          <Link to={`/@${user.username}`}>{user.nickname || user.username}</Link>
          <button onClick={() => handleUnmute(mute)}>Unmute</button>
        </div>
      );
    }
    return 'Unkonwn muting type.';
  };

  const communityMutes = mutes.communityMutes || [];
  const userMutes = mutes.userMutes || [];

  return (
    <div className="page-content wrap page-settings">
      <Helmet>
        <title>Settings</title>
      </Helmet>
      <div className="form account-settings card">
        <h1>Account settings</h1>
        <FormSection>
          <FormSection>
            <div className="settings-propic">
              <CommunityProPic
                name={user.nickname || user.username}
                proPic={user.proPic}
                size="standard"
              />
              <button onClick={() => setProfilePicModalOpen(true)}>Edit profile picture</button>
            </div>
          </FormSection>
          <FormField label="Nickname">
            <Input value={user.nickname || user.username} disabled />
          </FormField>
          <FormField label="User ID" description="User ID cannot be changed.">
            <Input value={user.username || ''} disabled />
          </FormField>
          <FormField
            label="이메일"
            description={
              devEmailVerification
                ? '로컬 인증 테스트 모드입니다. 아래에서 실제 토큰 링크를 생성해 인증할 수 있습니다.'
                : !emailVerificationRequired
                  ? '로컬 개발 환경에서는 이메일 인증과 인증 메일 발송이 비활성화되어 있습니다.'
                  : email === ''
                    ? '필수 항목입니다. 이메일 인증 전에는 회원 기능이 제한됩니다.'
                    : user.email !== email
                      ? '변경 사항을 저장하면 새 주소로 인증 메일을 보냅니다.'
                      : user.emailConfirmedAt
                        ? '인증된 이메일입니다.'
                        : '아직 인증되지 않은 이메일입니다.'
            }
          >
            <div className="settings-email-input-row">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {emailVerificationRequired &&
                email !== '' &&
                user.email === email &&
                !user.emailConfirmedAt &&
                (devEmailVerification ? (
                  <button
                    type="button"
                    onClick={handleCreateDevVerificationLink}
                    disabled={creatingDevVerificationLink}
                  >
                    {creatingDevVerificationLink ? '생성 중...' : '로컬 인증 링크 만들기'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendEmailVerification}
                    disabled={sendingEmailVerification}
                  >
                    {sendingEmailVerification ? '발송 중...' : '인증 메일 다시 보내기'}
                  </button>
                ))}
            </div>
            {devVerificationURL && (
              <div className="settings-email-actions">
                <a href={devVerificationURL}>생성된 링크로 이메일 인증하기</a>
              </div>
            )}
          </FormField>
          <FormField label="About me">
            <textarea
              rows={5}
              placeholder="Write something about yourself..."
              value={aboutMe}
              onChange={(e) => setAboutMe(e.target.value)}
            />
          </FormField>
          <FormField>
            <ChangePassword />
          </FormField>
          <FormField>
            <DeleteAccount user={user} />
          </FormField>
        </FormSection>
        <FormSection heading="Preferences">
          <FormField className="is-preference" label="Home feed">
            <Dropdown
              aligned="right"
              target={<button className="select-bar-dp-target">{homeFeedOptions[homeFeed]}</button>}
            >
              <div className="dropdown-list">
                {Object.keys(homeFeedOptions)
                  .filter((key) => key != homeFeed)
                  .map((_key) => {
                    const key = _key as keyof typeof homeFeedOptions;
                    return (
                      <div key={key} className="dropdown-item" onClick={() => setHomeFeed(key)}>
                        {homeFeedOptions[key]}
                      </div>
                    );
                  })}
              </div>
            </Dropdown>
          </FormField>
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Remember last feed sort"
              checked={rememberFeedSort}
              onChange={(e) => setRememberFeedSort(e.target.checked)}
            />
          </FormField>
          <FormField
            className="is-preference is-switch"
            description="YouTube 영상을 페이지 안에서 불러옵니다. 끄면 Google로 영상 요청을 보내지 않습니다."
          >
            <Checkbox
              label="Enable embeds"
              variant="switch"
              checked={enableEmbeds}
              onChange={(e) => setEnableEmbeds(e.target.checked)}
            />
          </FormField>
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Show user profile pictures"
              checked={showUserProfilePictures}
              onChange={(e) => setShowUserProfilePictures(e.target.checked)}
            />
          </FormField>
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Require alt text when posting images"
              checked={requireAltText}
              onChange={(e) => setRequireAltText(e.target.checked)}
            />
          </FormField>
        </FormSection>
        <FormSection heading="Device preferences">
          <FormField className="is-preference" label="Font">
            <Dropdown
              aligned="right"
              target={<button className="select-bar-dp-target">{fontOptions[font]}</button>}
            >
              <div className="dropdown-list">
                {Object.keys(fontOptions).map((_key) => {
                  const key = _key as keyof typeof fontOptions;
                  return (
                    <div key={key} className="dropdown-item" onClick={() => setFont(key)}>
                      {fontOptions[key]}
                    </div>
                  );
                })}
              </div>
            </Dropdown>
          </FormField>
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Enable infinite scrolling"
              checked={!infiniteScrollingDisabed}
              onChange={(e) => setInfinitedScrollingDisabled(!e.target.checked)}
            />
          </FormField>
          {deviceStandalone && (
            <FormField className="is-preference is-switch">
              <Checkbox
                variant="switch"
                label="Auto-hide top navbar"
                checked={!topNavbarAutohideDisabled}
                onChange={(e) => setTopNavbarAutohideDisabled(!e.target.checked)}
              />
            </FormField>
          )}
        </FormSection>
        <FormSection heading="Notifications">
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Enable upvote notifications"
              checked={notifsSettings.upvoteNotifs}
              onChange={(e) => setNotifsSettings('upvoteNotifs', e.target.checked)}
            />
          </FormField>
          <FormField className="is-preference is-switch">
            <Checkbox
              variant="switch"
              label="Enable reply notifications"
              checked={notifsSettings.replyNotifs}
              onChange={(e) => setNotifsSettings('replyNotifs', e.target.checked)}
            />
          </FormField>
          {canEnableWebPushNotifications && (
            <FormField>
              <button onClick={handleEnablePushNotifications} style={{ alignSelf: 'flex-start' }}>
                Enable push notifications
              </button>
            </FormField>
          )}
        </FormSection>
        <FormSection heading="Muted communities">
          <div className="mutes-list">
            {communityMutes.length === 0 && <div>None</div>}
            {communityMutes.map((mute) => renderMute(mute))}
            {communityMutes.length > 0 && (
              <button
                style={{ alignSelf: 'flex-end' }}
                onClick={() => handleUnmuteAll('community')}
              >
                Unmute all
              </button>
            )}
          </div>
        </FormSection>
        <FormSection heading="Muted users">
          <div className="mutes-list">
            {userMutes.length === 0 && <div>None</div>}
            {userMutes.map((mute) => renderMute(mute))}
            {userMutes.length > 0 && (
              <button style={{ alignSelf: 'flex-end' }} onClick={() => handleUnmuteAll('user')}>
                Unmute all
              </button>
            )}
          </div>
        </FormSection>
        <FormField>
          <button
            className="button-main"
            disabled={!changed}
            onClick={handleSave}
            style={{ width: '100%' }}
          >
            Save
          </button>
        </FormField>
      </div>

      <ImageEditModal
        open={profilePicModalOpen}
        onClose={() => setProfilePicModalOpen(false)}
        title="Edit profile picture"
        imageUrl={user.proPic ? selectImageCopyURL('medium', user.proPic) : undefined}
        altText={user.proPic?.altText}
        onUpload={handleUploadProfilePic}
        onDelete={handleDeleteProfilePic}
        onSave={handleSaveProfilePicAlt}
        uploading={isUploadingPic}
        deleting={isDeletingPic}
      />
    </div>
  );
};

export default Settings;
