import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Compass,
  Heart,
  Loader2,
  MessageCircle,
  RefreshCw,
  X
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import TravelerFeed from '../community/TravelerFeed';
import {
  addCommunityPostComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  listCommunityPosts,
  toggleCommunityCommentLike,
  toggleCommunityPostLike,
  uploadCommunityImages
} from '../../services/community.service';
import { getPublicUserProfile, getPublicUserStats } from '../../services/user.service';
import { getStoredUser } from '../../utils/api';
import { cn } from '../../utils/cn';

const POSTS_PER_PAGE = 10;

const getItemId = (item) => item?.id || item?._id || '';
const getUserId = (user) => user?.id || user?._id || user?.userId || '';
const normalizeList = (payload) => (Array.isArray(payload?.data) ? payload.data : []);

const updateItemById = (items, nextItem) => {
  const nextItemId = getItemId(nextItem);
  if (!nextItemId) return items;

  return items.map((item) => (getItemId(item) === nextItemId ? nextItem : item));
};

const appendUniquePosts = (currentPosts, nextPosts) => {
  const seen = new Set(currentPosts.map(getItemId));
  const uniqueNextPosts = nextPosts.filter((post) => {
    const postId = getItemId(post);
    if (!postId || seen.has(postId)) return false;
    seen.add(postId);
    return true;
  });

  return [...currentPosts, ...uniqueNextPosts];
};

const getInitials = (name = '') => (
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'SP'
);

const getRoleBadge = (role = 'user') => {
  if (role === 'premium') return { label: 'Premium Traveler', variant: 'accent' };
  if (role === 'plus') return { label: 'Local Guide', variant: 'secondary' };
  if (role === 'admin') return { label: 'Community Admin', variant: 'danger' };
  return { label: 'Traveler', variant: 'slate' };
};

const getPreferenceTags = (profile) => {
  const tags = [
    profile?.preferredEnvironment && profile.preferredEnvironment !== 'any'
      ? profile.preferredEnvironment
      : null,
    ...(profile?.preferredTypes || []),
    ...(profile?.preferredAttributes || [])
  ].filter(Boolean);

  return tags.slice(0, 8);
};

const StatusMessage = ({ type = 'error', children, onDismiss }) => {
  const Icon = type === 'loading' ? Loader2 : AlertCircle;

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold',
        type === 'loading'
          ? 'border-primary/20 bg-primary/5 text-primary'
          : 'border-red-200 bg-red-50 text-danger'
      )}
    >
      <span className="flex items-start gap-2">
        <Icon size={17} className={cn('mt-0.5 shrink-0', type === 'loading' && 'animate-spin')} />
        {children}
      </span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition hover:bg-surface/70 hover:opacity-100"
          aria-label="Dismiss message"
          title="Dismiss"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const loadMoreRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [pendingAction, setPendingAction] = useState('');
  const [error, setError] = useState('');

  const currentUserId = getUserId(currentUser);
  const isOwnProfile = Boolean(currentUserId && userId && currentUserId === userId);
  const roleBadge = getRoleBadge(profile?.role);
  const preferenceTags = getPreferenceTags(profile);

  const loadProfile = useCallback(async (options = {}) => {
    if (!options.silent) setIsInitialLoading(true);
    setError('');

    try {
      const [profileResponse, statsResponse, postsResponse] = await Promise.all([
        getPublicUserProfile(userId, { signal: options.signal }),
        getPublicUserStats(userId, { signal: options.signal }),
        listCommunityPosts({
          authorId: userId,
          page: 1,
          limit: POSTS_PER_PAGE,
          signal: options.signal
        })
      ]);

      const nextProfile = profileResponse.data || null;
      setProfile(nextProfile);
      setStats(statsResponse.data || null);
      setPosts(normalizeList(postsResponse));
      setPage(1);
      setHasMore(Boolean(postsResponse.pagination?.totalPages ? postsResponse.pagination.totalPages > 1 : normalizeList(postsResponse).length === POSTS_PER_PAGE));
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setError(requestError.message || 'Could not load profile');
      }
    } finally {
      if (!options.signal?.aborted) {
        setIsInitialLoading(false);
      }
    }
  }, [userId]);

  const loadMorePosts = useCallback(async () => {
    if (!hasMore || isLoadingMore) return;
    setIsLoadingMore(true);

    try {
      const nextPage = page + 1;
      const response = await listCommunityPosts({
        authorId: userId,
        page: nextPage,
        limit: POSTS_PER_PAGE
      });
      const nextPosts = normalizeList(response);
      setPosts((current) => appendUniquePosts(current, nextPosts));
      setPage(nextPage);
      setHasMore(Boolean(response.pagination?.totalPages ? nextPage < response.pagination.totalPages : nextPosts.length === POSTS_PER_PAGE));
    } catch (requestError) {
      setError(requestError.message || 'Could not load more posts');
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasMore, isLoadingMore, page, userId]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      loadProfile({ signal: controller.signal });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProfile]);

  useEffect(() => {
    const handleUserUpdated = (event) => {
      setCurrentUser(event.detail || getStoredUser());
    };

    window.addEventListener('smartplace:user-updated', handleUserUpdated);
    window.addEventListener('storage', handleUserUpdated);

    return () => {
      window.removeEventListener('smartplace:user-updated', handleUserUpdated);
      window.removeEventListener('storage', handleUserUpdated);
    };
  }, []);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMore || isInitialLoading || isLoadingMore) return undefined;

    const observer = new IntersectionObserver((entries) => {
      const [entry] = entries;
      if (entry.isIntersecting) {
        loadMorePosts();
      }
    }, { rootMargin: '420px 0px' });

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isInitialLoading, isLoadingMore, loadMorePosts]);

  const getWriteBlockReason = useCallback(() => {
    if (!currentUserId) return 'Sign in to post, react, comment, and manage your feed.';
    return '';
  }, [currentUserId]);

  const runCommunityAction = useCallback(async (actionKey, request, applyResult) => {
    const blockReason = getWriteBlockReason();
    if (blockReason) {
      setError(blockReason);
      return false;
    }

    setPendingAction(actionKey);
    setError('');

    try {
      const response = await request();
      applyResult(response.data);
      return true;
    } catch (requestError) {
      setError(requestError.message || 'Community action failed');
      return false;
    } finally {
      setPendingAction('');
    }
  }, [getWriteBlockReason]);

  const handleCreatePost = useCallback(({ caption, files }) => (
    runCommunityAction(
      'post:create',
      async () => {
        const selectedFiles = Array.isArray(files) ? files : [];
        const uploadedImages = selectedFiles.length > 0
          ? (await uploadCommunityImages(selectedFiles)).data?.urls || []
          : [];

        return createCommunityPost({ caption, images: uploadedImages });
      },
      (post) => {
        setPosts((current) => [post, ...current]);
        setStats((current) => ({
          ...(current || {}),
          totalPosts: Number(current?.totalPosts || 0) + 1
        }));
      }
    )
  ), [runCommunityAction]);

  const handleToggleLike = useCallback((postId) => (
    runCommunityAction(
      `post:like:${postId}`,
      () => toggleCommunityPostLike(postId),
      (post) => setPosts((current) => updateItemById(current, post))
    )
  ), [runCommunityAction]);

  const handleDeletePost = useCallback((postId) => (
    runCommunityAction(
      `post:delete:${postId}`,
      () => deleteCommunityPost(postId),
      () => {
        setPosts((current) => current.filter((post) => getItemId(post) !== postId));
        setStats((current) => ({
          ...(current || {}),
          totalPosts: Math.max(Number(current?.totalPosts || 1) - 1, 0)
        }));
      }
    )
  ), [runCommunityAction]);

  const handleAddComment = useCallback((postId, { content, parentId = null }) => (
    runCommunityAction(
      `comment:create:${postId}:${parentId || 'root'}`,
      () => addCommunityPostComment(postId, { content, parentId }),
      (post) => setPosts((current) => updateItemById(current, post))
    )
  ), [runCommunityAction]);

  const handleToggleCommentLike = useCallback((postId, commentId) => (
    runCommunityAction(
      `comment:like:${commentId}`,
      () => toggleCommunityCommentLike(postId, commentId),
      (post) => setPosts((current) => updateItemById(current, post))
    )
  ), [runCommunityAction]);

  const handleDeleteComment = useCallback((postId, commentId) => (
    runCommunityAction(
      `comment:delete:${commentId}`,
      () => deleteCommunityComment(postId, commentId),
      (post) => setPosts((current) => updateItemById(current, post))
    )
  ), [runCommunityAction]);

  const interactionMessage = getWriteBlockReason();

  return (
    <div className="space-y-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div>
          <Button type="button" variant="ghost" size="sm" className="gap-2" onClick={() => navigate('/community')}>
            <ArrowLeft size={16} /> Back
          </Button>
        </div>

        {isInitialLoading && (
          <StatusMessage type="loading">Loading profile...</StatusMessage>
        )}

        {error && (
          <StatusMessage onDismiss={() => setError('')}>{error}</StatusMessage>
        )}

        {profile && (
          <Card>
            <CardBody className="space-y-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-xl font-black text-primary">
                      {getInitials(profile.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="truncate text-2xl font-black text-dark-bg">{profile.name}</h1>
                      <Badge variant={roleBadge.variant}>{roleBadge.label}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {preferenceTags.length > 0 ? preferenceTags.map((tag) => (
                        <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                          {tag}
                        </span>
                      )) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                          open to any trip style
                        </span>
                      )}
                    </div>
                  </div>
                </div>

              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-primary/10 p-4 text-primary">
                  <Compass size={18} />
                  <div className="mt-2 text-2xl font-black">{stats?.totalPosts || 0}</div>
                  <div className="text-xs font-black uppercase tracking-wider">Posts</div>
                </div>
                <div className="rounded-xl bg-danger/10 p-4 text-danger">
                  <Heart size={18} />
                  <div className="mt-2 text-2xl font-black">{stats?.totalLikesReceived || 0}</div>
                  <div className="text-xs font-black uppercase tracking-wider">Likes received</div>
                </div>
                <div className="rounded-xl bg-accent/10 p-4 text-accent">
                  <MessageCircle size={18} />
                  <div className="mt-2 text-2xl font-black">{stats?.totalCommentsReceived || 0}</div>
                  <div className="text-xs font-black uppercase tracking-wider">Comments</div>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {profile && (
          <div className="flex items-center gap-2 text-sm font-black text-dark-bg">
            <Award size={18} className="text-primary" />
            {isOwnProfile ? 'Your posts' : `${profile.name}'s posts`}
          </div>
        )}

        <TravelerFeed
          posts={posts}
          isLoading={isInitialLoading}
          pendingAction={pendingAction}
          canInteract={!interactionMessage}
          interactionMessage={interactionMessage}
          currentUserId={currentUserId}
          onCreatePost={handleCreatePost}
          onToggleLike={handleToggleLike}
          onDeletePost={handleDeletePost}
          onAddComment={handleAddComment}
          onToggleCommentLike={handleToggleCommentLike}
          onDeleteComment={handleDeleteComment}
          showComposer={isOwnProfile}
        />

        <div ref={loadMoreRef} className="flex min-h-14 items-center justify-center">
          {isLoadingMore && (
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
              <Loader2 size={16} className="animate-spin text-primary" />
              Loading more posts
            </div>
          )}
          {!isInitialLoading && !hasMore && posts.length > 0 && (
            <div className="text-sm font-semibold text-slate-400">No more posts from this traveler.</div>
          )}
          {!isInitialLoading && error && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={loadMorePosts}
              disabled={isLoadingMore}
            >
              <RefreshCw size={15} className={isLoadingMore ? 'animate-spin' : ''} />
              Retry
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
