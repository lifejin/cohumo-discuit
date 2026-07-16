import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import DashboardPage from '../../components/Dashboard/DashboardPage';
import PageLoading from '../../components/PageLoading';
import SimpleFeed, { SimpleFeedItem } from '../../components/SimpleFeed';
import { TableRow } from '../../components/Table';
import { mfetchjson } from '../../helper';
import { useLoading } from '../../hooks';
import { Community } from '../../serverTypes';
import { snackAlert, snackAlertError } from '../../slices/mainSlice';

interface CommunitiesState {
  communities: Community[] | null;
  next: string | null;
}

export default function Communities() {
  const [loading, setLoading] = useLoading('loading');
  const [saving, setSaving] = useState(false);
  const [savedOrder, setSavedOrder] = useState<string[]>([]);
  const [communitiesState, setCommunitiesState] = useState<CommunitiesState>({
    communities: null,
    next: null,
  });

  const dispatch = useDispatch();
  useEffect(() => {
    const f = async () => {
      try {
        const res = (await mfetchjson('/api/communities')) as Community[];
        setCommunitiesState((prev) => {
          return {
            ...prev,
            communities: res,
            next: null,
          };
        });
        setSavedOrder(res.map((community) => community.id));
        setLoading('loaded');
      } catch (error) {
        dispatch(snackAlertError(error));
        setLoading('error');
      }
    };
    f();
  }, []);

  const moveCommunity = (communityId: string, offset: -1 | 1) => {
    setCommunitiesState((prev) => {
      if (!prev.communities) return prev;
      const currentIndex = prev.communities.findIndex((community) => community.id === communityId);
      const nextIndex = currentIndex + offset;
      if (currentIndex < 0 || nextIndex < 0 || nextIndex >= prev.communities.length) return prev;
      const communities = [...prev.communities];
      [communities[currentIndex], communities[nextIndex]] = [
        communities[nextIndex],
        communities[currentIndex],
      ];
      return { ...prev, communities };
    });
  };

  const handleSave = async () => {
    const communityIds = (communitiesState.communities || []).map((community) => community.id);
    setSaving(true);
    try {
      await mfetchjson('/api/_admin', {
        method: 'POST',
        body: JSON.stringify({ action: 'set_community_display_order', communityIds }),
      });
      setSavedOrder(communityIds);
      dispatch(snackAlert('커뮤니티 노출 순서를 저장했습니다.'));
    } catch (error) {
      dispatch(snackAlertError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleRenderItem = (item: Community): React.ReactNode => {
    const community = item;
    const communities = communitiesState.communities || [];
    const index = communities.findIndex((candidate) => candidate.id === community.id);
    return (
      <TableRow columns={3} style={{ gridTemplateColumns: '64px minmax(0, 1fr) 160px' }}>
        <div className="table-column">{index + 1}</div>
        <Link className="table-column" to={`/${community.name}`}>
          {community.displayName || community.name}
        </Link>
        <div className="table-column" style={{ display: 'flex', gap: '8px' }}>
          <Button type="button" disabled={index <= 0} onClick={() => moveCommunity(community.id, -1)}>
            위
          </Button>
          <Button
            type="button"
            disabled={index < 0 || index >= communities.length - 1}
            onClick={() => moveCommunity(community.id, 1)}
          >
            아래
          </Button>
        </div>
      </TableRow>
    );
  };

  if (loading !== 'loaded') {
    return <PageLoading />;
  }

  const feedItems: SimpleFeedItem<Community>[] = (communitiesState.communities || []).map(
    (community) => {
      return { item: community, key: community.id };
    }
  );
  const changed = feedItems.map(({ item }) => item.id).join(',') !== savedOrder.join(',');

  return (
    <DashboardPage
      className="dashboard-page-communities document"
      title="커뮤니티 노출 순서"
      titleRightContent={
        <Button color="main" disabled={!changed} loading={saving} onClick={handleSave}>
          저장
        </Button>
      }
    >
      <p>위·아래 버튼으로 사이드바에 표시할 커뮤니티 순서를 정한 뒤 저장하세요.</p>
      <SimpleFeed className="table" items={feedItems} onRenderItem={handleRenderItem} />
    </DashboardPage>
  );
}
