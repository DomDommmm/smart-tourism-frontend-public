import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Flame,
  Hash,
  Loader2,
  Search,
  Sparkles,
  TimerReset,
  RefreshCw,
  Users,
  X
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import TravelerFeed from './TravelerFeed';
import {
  addCommunityPostComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  listCommunityPosts,
  listCommunityTags,
  toggleCommunityCommentLike,
  toggleCommunityPostLike,
  uploadCommunityImages
} from '../../services/community.service';
import { getStoredUser } from '../../utils/api';
import { cn } from '../../utils/cn';

const POSTS_PER_PAGE = 10;

const SORT_OPTIONS = [
  { id: 'latest', label: 'Latest', icon: TimerReset },
  { id: 'popular', label: 'Popular', icon: Flame }
];

const normalizeList = (payload) => (Array.isArray(payload?.data) ? payload.data : []);

const getItemId = (item) => item?.id || item?._id || '';

const getUserId = (user) => user?.id || user?._id || user?.userId || '';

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

const normalizeTagItem = (item) => {
  const tag = typeof item === 'string' ? item : item?.tag;
  if (!tag) return null;

  return {
    tag,
    count: Math.max(0, Number(item?.count) || 0)
  };
};

const mergePostHashtags = (currentTags, post) => {
  const postTags = Array.isArray(post?.hashtags) ? post.hashtags.filter(Boolean) : [];
  if (postTags.length === 0) return currentTags;

  const tagsByName = new Map();
  currentTags.forEach((item) => {
    const normalizedItem = normalizeTagItem(item);
    if (normalizedItem) {
      tagsByName.set(normalizedItem.tag, normalizedItem);
    }
  });

  postTags.forEach((tag) => {
    const normalizedTag = String(tag).trim().toLowerCase();
    if (!normalizedTag) return;

    const existing = tagsByName.get(normalizedTag);
    tagsByName.set(normalizedTag, {
      tag: normalizedTag,
      count: existing ? existing.count + 1 : 1
    });
  });

  const merged = Array.from(tagsByName.values())
    .sort((left, right) => right.count - left.count || left.tag.localeCompare(right.tag))
    .slice(0, 20);
  
  return [...merged].sort(() => 0.5 - Math.random()).slice(0, 6);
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

const CommunityPage = () => {
  const loadMoreRef = useRef(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [pendingAction, setPendingAction] = useState('');
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [sortMode, setSortMode] = useState('latest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [isTagsLoading, setIsTagsLoading] = useState(false);

  const currentUserId = getUserId(currentUser);
  const isAuthenticated = Boolean(currentUserId);
  const activeSearch = debouncedSearch;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 500);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    const loadTags = async () => {
      setIsTagsLoading(true);

      try {
        const response = await listCommunityTags({ signal: controller.signal });
        const fetchedTags = Array.isArray(response.data) ? response.data : [];
        const shuffled = [...fetchedTags].sort(() => 0.5 - Math.random());
        setAvailableTags(shuffled.slice(0, 6));
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setAvailableTags([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsTagsLoading(false);
        }
      }
    };

    loadTags();

    return () => controller.abort();
  }, []);

  const loadPosts = useCallback(async (nextPage = 1, options = {}) => {
    if (nextPage === 1) {
      if (!options.silent) setIsInitialLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    setError('');

    try {
      const response = await listCommunityPosts({
        page: nextPage,
        limit: POSTS_PER_PAGE,
        search: activeSearch,
        tags: selectedTags,
        sort: sortMode,
        signal: options.signal
      });
      const nextPosts = normalizeList(response);
      const pagination = response.pagination || {};

      setPosts((current) => (
        nextPage === 1 ? nextPosts : appendUniquePosts(current, nextPosts)
      ));
      setPage(nextPage);
      setHasMore(Boolean(pagination.totalPages ? nextPage < pagination.totalPages : nextPosts.length === POSTS_PER_PAGE));
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setError(requestError.message || 'Could not load community feed');
      }
    } finally {
      if (!options.signal?.aborted) {
        setIsInitialLoading(false);
        setIsLoadingMore(false);
      }
    }
  }, [activeSearch, selectedTags, sortMode]);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      setPosts([]);
      setPage(1);
      setHasMore(true);
      loadPosts(1, { signal: controller.signal });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadPosts]);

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
        loadPosts(page + 1, { silent: true });
      }
    }, { rootMargin: '420px 0px' });

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isInitialLoading, isLoadingMore, loadPosts, page]);

  const getWriteBlockReason = useCallback(() => {
    if (!isAuthenticated) return 'Sign in to post, react, comment, and manage your feed.';
    return '';
  }, [isAuthenticated]);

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
        setAvailableTags((current) => mergePostHashtags(current, post));
        setHasMore(true);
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
      () => setPosts((current) => current.filter((post) => getItemId(post) !== postId))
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
  const toggleTag = (tag) => {
    setSelectedTags((current) => (
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag]
    ));
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedTags([]);
  };

  const filterSummary = [
    activeSearch ? `Search: ${activeSearch}` : null,
    selectedTags.length > 0 ? `${selectedTags.length} tag${selectedTags.length > 1 ? 's' : ''}` : null,
    sortMode === 'popular' ? 'Popular first' : 'Latest first'
  ].filter(Boolean).join(' · ');

  return (
    <div className="space-y-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users size={24} />
            </div>
            <h1 className="text-3xl font-bold text-dark-bg">Community Feed</h1>
            <p className="mt-2 max-w-2xl text-slate-500">
              Share travel moments, route notes, photos, and local context in one focused feed.
            </p>
          </div>
        </div>

        <Card>
          <CardBody className="space-y-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-surface pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/5"
                  placeholder="Search posts, places, or travelers"
                />
              </div>
              <div className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1 sm:w-auto">
                {SORT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isActive = sortMode === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSortMode(option.id)}
                      className={cn(
                        'flex h-9 min-w-0 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition',
                        isActive ? 'bg-surface text-primary shadow-soft' : 'text-slate-500 hover:text-dark-bg'
                      )}
                    >
                      <Icon size={15} />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-black uppercase tracking-wider text-slate-400">
                <Sparkles size={13} />
                Discover
              </span>
              {isTagsLoading && (
                <span className="flex h-8 items-center gap-1 rounded-full bg-slate-100 px-3 text-xs font-bold text-slate-400">
                  <Loader2 size={12} className="animate-spin" />
                  Loading tags
                </span>
              )}
              {!isTagsLoading && availableTags.length === 0 && (
                <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">
                  Add hashtags like #saigon in a post to start discovery.
                </span>
              )}
              {availableTags.map((item) => {
                const tag = item.tag || item;
                const isSelected = selectedTags.includes(tag);

                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      'flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold transition',
                      isSelected
                        ? 'bg-primary text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-primary/10 hover:text-primary'
                    )}
                  >
                    <Hash size={12} />
                    {tag}
                  </button>
                );
              })}
              {(activeSearch || selectedTags.length > 0) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-full px-3 py-2 text-xs font-bold text-danger transition hover:bg-danger/10"
                >
                  Clear
                </button>
              )}
              <span className="w-full text-xs font-semibold text-slate-400 sm:ml-auto sm:w-auto">{filterSummary}</span>
            </div>
          </CardBody>
        </Card>

        {isInitialLoading && (
          <StatusMessage type="loading">Loading community feed...</StatusMessage>
        )}

        {error && (
          <StatusMessage onDismiss={() => setError('')}>{error}</StatusMessage>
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
        />

        <div ref={loadMoreRef} className="flex min-h-14 items-center justify-center">
          {isLoadingMore && (
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
              <Loader2 size={16} className="animate-spin text-primary" />
              Loading more posts
            </div>
          )}
          {!isInitialLoading && !hasMore && posts.length > 0 && (
            <div className="text-sm font-semibold text-slate-400">You are all caught up.</div>
          )}
          {!isInitialLoading && error && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => loadPosts(page + 1, { silent: true })}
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

export default CommunityPage;
