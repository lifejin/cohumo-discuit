import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import Feed from '../components/Feed';
import MiniFooter from '../components/MiniFooter';
import { MemorizedPostCard } from '../components/PostCard/PostCard';
import Sidebar from '../components/Sidebar';
import { mfetchjson } from '../helper';
import { FeedItem } from '../slices/feedsSlice';
import { MainState } from '../slices/mainSlice';
import { Post } from '../slices/postsSlice';
import { RootState } from '../store';
import LoginForm from '../views/LoginForm';
import WelcomeBanner from '../views/WelcomeBanner';

function normalizeSearchTitle(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKC')
    .replace(/\.(jpg|jpeg|png|gif|webp|mp4|webm)$/i, '')
    .replace(/[ㅋㅎㅠㅜ]+/g, '')
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

const Search = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const query = params.get('q') || '';
  const normalizedQuery = normalizeSearchTitle(query);
  const canSearch = normalizedQuery.length >= 2;
  const feedId = `/api/search/posts?q=${encodeURIComponent(query)}`;

  const user = useSelector<RootState>((state) => state.main.user) as MainState['user'];
  const loggedIn = user !== null;
  const layout = useSelector<RootState>(
    (state) => state.main.feedLayout
  ) as MainState['feedLayout'];
  const compact = layout === 'compact';

  const handleFetch = async (next?: string | null) => {
    if (!canSearch) {
      return { items: [], next: null };
    }
    const searchParams = new URLSearchParams();
    searchParams.set('q', query);
    if (next) {
      searchParams.set('next', next);
    }
    const res = (await mfetchjson(`/api/search/posts?${searchParams.toString()}`)) as {
      posts: Post[] | null;
      next: string | null;
    };
    const feedItems: FeedItem<Post>[] = (res.posts ?? []).map(
      (post) => new FeedItem(post, 'post', post.publicId)
    );
    return {
      items: feedItems,
      next: res.next,
    };
  };

  const handleRenderItem = (item: FeedItem<Post>, index: number) => {
    return (
      <MemorizedPostCard
        initialPost={item.item}
        index={index}
        disableEmbeds={Boolean(user && user.embedsOff)}
        compact={compact}
        feedItemKey={item.key}
        canHideFromFeed
      />
    );
  };

  return (
    <div className="page-content page-search wrap page-grid">
      <Helmet>
        <title>{query ? `"${query}" 검색` : '검색'}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Sidebar />
      <main className="posts">
        <div className="search-content">
          <p>{query ? `"${query}" 검색 결과` : '검색어를 입력하세요.'}</p>
        </div>
        <Feed<Post>
          feedId={feedId}
          compact={compact}
          onFetch={handleFetch}
          onRenderItem={handleRenderItem}
          emptyItemsText={canSearch ? '검색 결과가 없습니다.' : '두 글자 이상 입력하세요.'}
        />
      </main>
      <aside className="sidebar-right is-custom-scrollbar is-v2'">
        {!loggedIn && (
          <div className="card card-sub card-padding">
            <LoginForm />
          </div>
        )}
        <WelcomeBanner />
        <MiniFooter />
      </aside>
    </div>
  );
};

export default Search;
