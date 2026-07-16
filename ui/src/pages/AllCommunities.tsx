import clsx from 'clsx';
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import Button, { ButtonClose } from '../components/Button';
import CommunityProPic from '../components/CommunityProPic';
import Dropdown from '../components/Dropdown';
import Feed from '../components/Feed';
import { FormField } from '../components/Form';
import Input, { InputWithCount, useInputMaxLength } from '../components/Input';
import MarkdownBody from '../components/MarkdownBody';
import MiniFooter from '../components/MiniFooter';
import Modal from '../components/Modal';
import ShowMoreBox from '../components/ShowMoreBox';
import Sidebar from '../components/Sidebar';
import { communityNameMaxLength } from '../config';
import { mfetch, mfetchjson } from '../helper';
import { useInputUsername } from '../hooks';
import { CommunitiesSort, Community } from '../serverTypes';
import { FeedItem } from '../slices/feedsSlice';
import {
  allCommunitiesSearchQueryChanged,
  allCommunitiesSortChanged,
  loginPromptToggled,
  MainState,
  snackAlert,
  snackAlertError,
} from '../slices/mainSlice';
import { RootState } from '../store';
import { SVGClose, SVGSearch } from '../SVGs';
import LoginForm from '../views/LoginForm';
import JoinButton from './Community/JoinButton';
import { selectCommunity } from '../slices/communitiesSlice';
import { isInfiniteScrollingDisabled } from './Settings/devicePrefs';

const prepareText = (isMobile = false) => {
  const x = isMobile ? '아래 양식을 작성해' : '아래 버튼을 눌러';
  return `커뮤니티는 현재 요청을 통해서만 만들 수 있습니다. ${x} 새 커뮤니티를 요청할 수 있으며, 검토 후 적절하다고 판단되면 커뮤니티가 생성되고 요청자가 해당 커뮤니티의 운영자로 추가됩니다.`;
};

const AllCommunities = () => {
  const dispatch = useDispatch();

  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = user !== null;

  const searchQuery = useSelector<RootState>(
    (state) => state.main.allCommunitiesSearchQuery
  ) as MainState['allCommunitiesSearchQuery'];
  const [isSearching, setIsSearching] = useState(searchQuery !== '');
  const setSearchQuery = (query: string) => {
    dispatch(allCommunitiesSearchQueryChanged(query));
  };
  useEffect(() => {
    if (!isSearching) {
      setSearchQuery('');
    }
  }, [isSearching]);

  const sort = useSelector<RootState>(
    (state) => state.main.allCommunitiesSort
  ) as MainState['allCommunitiesSort'];
  const setSort = (sort: CommunitiesSort) => {
    dispatch(allCommunitiesSortChanged(sort));
  };

  const fetchCommunities = async () => {
    const res = (await mfetchjson(`/api/communities?sort=${sort}`)) as Community[];
    const items = res.map((community) => new FeedItem(community, 'community', community.id));
    return {
      items: items,
      next: null,
    };
  };

  const handleRenderItem = (item: FeedItem<Community>) => {
    if (
      searchQuery !== '' &&
      !item.item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) {
      return null;
    }
    return <ListItem community={item.item} />;
  };

  const renderSearchBox = () => {
    return (
      <div className="communities-search">
        <Input
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          autoFocus
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsSearching(false);
            }
          }}
        />
      </div>
    );
  };

  const renderSortDropdown = () => {
    const sortOptions = {
      new: '최신순',
      old: '오래된순',
      size: '인기순',
      name_asc: 'A-Z',
      name_dsc: 'Z-A',
    };
    return (
      <Dropdown target={<Button>{sortOptions[sort]}</Button>} aligned="right">
        <div className="dropdown-list">
          {Object.keys(sortOptions)
            .filter((key) => key !== sort)
            .map((_key) => {
              const key = _key as CommunitiesSort;
              return (
                <Button
                  className="button-clear dropdown-item"
                  onClick={() => setSort(key)}
                  key={key}
                >
                  {sortOptions[key]}
                </Button>
              );
            })}
        </div>
      </Dropdown>
    );
  };

  return (
    <div className="page-content page-comms wrap page-grid">
      <Sidebar />
      <main>
        <div className="page-comms-header card card-padding">
          <div className="left">{isSearching ? renderSearchBox() : <h1>모든 커뮤니티</h1>}</div>
          <div className="right">
            <Button
              className={clsx('comms-search-button', !isSearching && 'is-search-svg')}
              icon={isSearching ? <SVGClose /> : <SVGSearch />}
              onClick={() => setIsSearching((v) => !v)}
            />
            {!isSearching && renderSortDropdown()}
            {!isSearching && (
              <RequestCommunityButton className="button-main is-m comms-new-button" isMobile>
                새 커뮤니티
              </RequestCommunityButton>
            )}
          </div>
        </div>
        <div className="comms-list">
          <Feed<Community>
            feedId={'all-communities-' + sort}
            onFetch={fetchCommunities}
            onRenderItem={handleRenderItem}
            infiniteScrollingDisabled={isInfiniteScrollingDisabled()}
            noMoreItemsText="표시할 커뮤니티가 없습니다"
          />
        </div>
      </main>
      <aside className="sidebar-right">
        {!loggedIn && (
          <div className="card card-sub card-padding">
            <LoginForm />
          </div>
        )}
        <CommunityCreationCard />
        <MiniFooter />
      </aside>
    </div>
  );
};

AllCommunities.propTypes = {};

export default AllCommunities;

const CommunityCreationCard = () => {
  return (
    <div className="card card-sub card-padding home-welcome">
      <div className="home-welcome-join">커뮤니티 안내</div>
      <div className="home-welcome-subtext">
        커뮤니티는 관심사별 글을 모아보는 공간입니다. 가입하면 해당 커뮤니티의 글을 내
        피드에서 더 쉽게 확인하고, 사이드바에서 바로 이동할 수 있습니다.
      </div>
    </div>
  );
};

interface RequestCommunityButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isMobile?: boolean;
}

const RequestCommunityButton = ({
  children,
  isMobile = false,
  ...props
}: RequestCommunityButtonProps) => {
  const loggedIn = useSelector<RootState>((state) => state.main.user) !== null;
  const dispatch = useDispatch();

  const [open, setOpen] = useState(false);
  const handleClose = () => setOpen(false);

  const noteLength = 500;

  const [formError, setFormError] = useState('');

  const [name, handleNameChange] = useInputUsername(communityNameMaxLength);
  const [note, handleNoteChange] = useInputMaxLength(noteLength);

  useEffect(() => {
    setFormError('');
  }, [name, note]);

  const handleButtonClick = () => {
    if (!loggedIn) {
      dispatch(loginPromptToggled());
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (name.length < 3) {
      alert('커뮤니티 이름은 최소 3자 이상이어야 합니다.');
      return;
    }
    try {
      const res = await mfetch(`/api/community_requests`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          note,
        }),
      });
      if (res.ok) {
        dispatch(snackAlert('요청이 접수되었습니다!'));
        handleClose();
      } else {
        const error = await res.json();
        dispatch(snackAlert(error.message));
      }
    } catch (error) {
      dispatch(snackAlertError(error));
    }
  };

  return (
    <>
      <Modal open={open} onClose={handleClose}>
        <div className="modal-card modal-form modal-request-comm">
          <div className="modal-card-head">
            <div className="modal-card-title">커뮤니티 요청</div>
            <ButtonClose onClick={handleClose} />
          </div>
          <div className="form modal-card-content flex-column inner-gap-1">
            <div className="form-field">{isMobile && <p>{prepareText(true)}</p>}</div>
            <FormField label="커뮤니티 이름" description="커뮤니티 이름은 나중에 변경할 수 없습니다.">
              <InputWithCount
                value={name}
                onChange={handleNameChange}
                maxLength={communityNameMaxLength}
                style={{ marginBottom: '0' }}
                autoFocus
              />
            </FormField>
            <FormField label="메모" description="관리자에게 남길 선택 메시지입니다.">
              <InputWithCount
                value={note}
                onChange={handleNoteChange}
                textarea
                rows={4}
                maxLength={noteLength}
              />
            </FormField>
            {formError !== '' && (
              <div className="form-field">
                <div className="form-error text-center">{formError}</div>
              </div>
            )}
            <FormField>
              <button className="button-main" onClick={handleSubmit} style={{ width: '100%' }}>
                커뮤니티 요청하기
              </button>
            </FormField>
          </div>
        </div>
      </Modal>
      <button onClick={handleButtonClick} {...props}>
        {children}
      </button>
    </>
  );
};

const ListItem = React.memo(function ListItem({ community }: { community: Community }) {
  const updatedCommunity = useSelector(selectCommunity(community.name)) || community;
  const to = `/${updatedCommunity.name}`;
  const displayName = updatedCommunity.displayName || updatedCommunity.name;

  const history = useHistory();
  const ref = useRef(null);

  const handleClick: React.MouseEventHandler = (event) => {
    if ((event.target as Element).tagName !== 'BUTTON') {
      history.push(to);
    }
  };

  return (
    <div
      ref={ref}
      className="comms-list-item card"
      onClick={handleClick}
      style={{ minHeight: '100px' }}
    >
      <div className="comms-list-item-left">
        <CommunityProPic
          className="is-no-hover"
          name={updatedCommunity.name}
          proPic={updatedCommunity.proPic}
          size="large"
        />
      </div>
      <div className="comms-list-item-right">
        <div className="comms-list-item-name">
          <a
            href={to}
            className="link-reset comms-list-item-name-name"
            onClick={(e) => e.preventDefault()}
          >
            {displayName}
          </a>
          <JoinButton className="comms-list-item-join" community={updatedCommunity} />
        </div>
        <div className="comms-list-item-count">{`멤버 ${updatedCommunity.noMembers}명`}</div>
        <div className="comms-list-item-about">
          <ShowMoreBox maxHeight="120px" childrenHash={updatedCommunity.about || ''}>
            <MarkdownBody>{updatedCommunity.about}</MarkdownBody>
          </ShowMoreBox>
        </div>
      </div>
    </div>
  );
});
