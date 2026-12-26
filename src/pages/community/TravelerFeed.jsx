import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  MoreVertical,
  Reply,
  Send,
  Trash2,
  UserCircle,
  X
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { cn } from '../../utils/cn';
import { formatRelativeTime } from '../../utils/time';

const MAX_FILES = 6;
const HASHTAG_PATTERN = /#[\p{L}\p{N}_]+/gu;

const getPostId = (post) => post?.id || post?._id || '';

const getPostAuthor = (post) => post?.authorProfile?.name || post?.author || 'Traveler';

const getPostAvatar = (post) => post?.authorProfile?.avatarUrl || post?.avatar || '';

const getPostAuthorId = (post) => post?.authorProfile?.id || post?.authorProfile?._id || '';

const getCommentId = (comment) => comment?.id || comment?._id || '';

const getCommentUserId = (comment) => comment?.user?.id || comment?.user?._id || '';

const getInitials = (name) => (
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'SP'
);

const getLikeCount = (item) => Number(item?.likeCount ?? item?.likes ?? 0);

const getCommentCount = (post) => Number(post?.commentCount ?? post?.comments ?? 0);

const formatCaptionWithHashtags = (caption = '') => {
  const text = String(caption || '');
  const fragments = [];
  let lastIndex = 0;

  for (const match of text.matchAll(HASHTAG_PATTERN)) {
    if (match.index > lastIndex) {
      fragments.push(text.slice(lastIndex, match.index));
    }

    fragments.push(
      <span key={`${match[0]}-${match.index}`} className="font-black text-primary">
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    fragments.push(text.slice(lastIndex));
  }

  return fragments.length > 0 ? fragments : text;
};

const getPostImages = (post) => {
  if (Array.isArray(post?.images)) return post.images.filter(Boolean);
  return post?.image ? [post.image] : [];
};

const Avatar = ({ name, src, size = 'md' }) => {
  const sizeClass = size === 'sm' ? 'h-8 w-8 rounded-lg text-xs' : 'h-11 w-11 rounded-xl text-sm';

  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={cn('shrink-0 object-cover', sizeClass)}
        loading="lazy"
      />
    );
  }

  return (
    <div className={cn('flex shrink-0 items-center justify-center bg-primary/10 font-black text-primary', sizeClass)}>
      {getInitials(name)}
    </div>
  );
};

const AuthorAvatar = ({ name, src, userId, size = 'md' }) => {
  if (!userId) return <Avatar name={name} src={src} size={size} />;

  return (
    <Link to={`/profile/${userId}`} className="shrink-0" aria-label={`${name} profile`}>
      <Avatar name={name} src={src} size={size} />
    </Link>
  );
};

const EmptyFeed = ({ isLoading }) => (
  <Card>
    <CardBody className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
      {isLoading ? (
        <Loader2 size={24} className="animate-spin text-primary" />
      ) : (
        <UserCircle size={28} className="text-primary" />
      )}
      <div>
        <h3 className="text-sm font-bold text-dark-bg">{isLoading ? 'Loading posts' : 'No posts yet'}</h3>
        <p className="mt-1 text-sm text-slate-500">
          {isLoading ? 'Community posts are being fetched.' : 'Share the first field note from your trip.'}
        </p>
      </div>
    </CardBody>
  </Card>
);

const ImageGrid = ({ images = [] }) => {
  if (!images.length) return null;

  if (images.length === 1) {
    return (
      <div className="overflow-hidden bg-slate-100">
        <img src={images[0]} alt="" className="max-h-[34rem] w-full object-cover" loading="lazy" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-1 bg-slate-100">
      {images.slice(0, MAX_FILES).map((image, index) => (
        <div
          key={`${image}-${index}`}
          className={cn(
            'relative aspect-square overflow-hidden bg-slate-100',
            images.length === 3 && index === 0 && 'row-span-2 aspect-auto'
          )}
        >
          <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
          {index === MAX_FILES - 1 && images.length > MAX_FILES && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/50 text-lg font-black text-white">
              +{images.length - MAX_FILES}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const buildCommentGroups = (comments = []) => {
  const groups = new Map();

  comments.forEach((comment) => {
    const parentId = comment.parentId || 'root';
    if (!groups.has(parentId)) groups.set(parentId, []);
    groups.get(parentId).push(comment);
  });

  return groups;
};

const CommentThread = ({
  postId,
  commentsByParent,
  parentId = 'root',
  depth = 0,
  currentUserId,
  pendingAction,
  canInteract,
  onReply,
  onToggleCommentLike,
  onDeleteComment
}) => {
  const comments = commentsByParent.get(parentId) || [];
  if (!comments.length) return null;

  return (
    <div className={cn('space-y-3', depth > 0 && 'ml-6 border-l border-slate-100 pl-3')}>
      {comments.map((comment) => {
        const commentId = getCommentId(comment);
        const authorName = comment.user?.name || 'Traveler';
        const authorId = getCommentUserId(comment);
        const canDelete = currentUserId && getCommentUserId(comment) === currentUserId;
        const isLikePending = pendingAction === `comment:like:${commentId}`;
        const isDeletePending = pendingAction === `comment:delete:${commentId}`;

        return (
          <div key={commentId} className="space-y-2">
            <div className="flex items-start gap-2">
              <AuthorAvatar name={authorName} src={comment.user?.avatarUrl} userId={authorId} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {authorId ? (
                      <Link to={`/profile/${authorId}`} className="text-xs font-bold text-dark-bg transition hover:text-primary">
                        {authorName}
                      </Link>
                    ) : (
                      <div className="text-xs font-bold text-dark-bg">{authorName}</div>
                    )}
                    {comment.createdAt && (
                      <span className="text-[11px] font-semibold text-slate-400">{formatRelativeTime(comment.createdAt)}</span>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-600">
                    {comment.replyToUser?.name && (
                      <span className="mr-1 font-bold text-primary">@{comment.replyToUser.name}</span>
                    )}
                    {comment.content}
                  </p>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 px-1 text-xs font-bold text-slate-400">
                  <button
                    type="button"
                    onClick={() => onToggleCommentLike?.(postId, commentId)}
                    disabled={!canInteract || isLikePending}
                    className={cn('flex items-center gap-1 transition hover:text-danger disabled:opacity-50', comment.liked && 'text-danger')}
                  >
                    {isLikePending ? <Loader2 size={12} className="animate-spin" /> : <Heart size={12} />}
                    {getLikeCount(comment)}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReply?.(comment)}
                    disabled={!canInteract}
                    className="flex items-center gap-1 transition hover:text-primary disabled:opacity-50"
                  >
                    <Reply size={12} />
                    Reply
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteComment?.(postId, commentId)}
                      disabled={!canInteract || isDeletePending}
                      className="flex items-center gap-1 transition hover:text-danger disabled:opacity-50"
                    >
                      {isDeletePending ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
            {depth < 1 && (
              <CommentThread
                postId={postId}
                commentsByParent={commentsByParent}
                parentId={commentId}
                depth={depth + 1}
                currentUserId={currentUserId}
                pendingAction={pendingAction}
                canInteract={canInteract}
                onReply={onReply}
                onToggleCommentLike={onToggleCommentLike}
                onDeleteComment={onDeleteComment}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

const TravelerFeed = ({
  posts = [],
  isLoading = false,
  pendingAction = '',
  canInteract = false,
  interactionMessage = '',
  currentUserId = '',
  onCreatePost,
  onToggleLike,
  onDeletePost,
  onAddComment,
  onToggleCommentLike,
  onDeleteComment,
  showComposer = true
}) => {
  const fileInputRef = useRef(null);
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [replyTargets, setReplyTargets] = useState({});
  const [openMenuPostId, setOpenMenuPostId] = useState('');
  const [formError, setFormError] = useState('');

  const previewUrls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const submitPost = async (event) => {
    event.preventDefault();
    const trimmedCaption = caption.trim();

    if (!trimmedCaption) {
      setFormError('Caption is required');
      return;
    }

    setFormError('');
    const saved = await onCreatePost?.({ caption: trimmedCaption, files });
    if (saved) {
      setCaption('');
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileSelection = (event) => {
    const selectedFiles = Array.from(event.target.files || [])
      .filter((file) => file.type.startsWith('image/'))
      .slice(0, MAX_FILES);

    setFiles(selectedFiles);
  };

  const removeSelectedFile = (index) => {
    setFiles((current) => current.filter((_file, fileIndex) => fileIndex !== index));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submitComment = async (event, postId) => {
    event.preventDefault();
    const content = (commentDrafts[postId] || '').trim();
    if (!content) return;

    const replyTarget = replyTargets[postId] || null;
    const saved = await onAddComment?.(postId, {
      content,
      parentId: replyTarget?.id || null
    });

    if (saved) {
      setCommentDrafts((current) => ({ ...current, [postId]: '' }));
      setReplyTargets((current) => ({ ...current, [postId]: null }));
    }
  };

  const clearReplyTarget = (postId) => {
    setReplyTargets((current) => ({ ...current, [postId]: null }));
  };

  return (
    <section className="space-y-5">
      {showComposer && (
        <Card>
          <CardBody>
            <form className="space-y-4" onSubmit={submitPost}>
              <textarea
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                rows={3}
                maxLength={2000}
                disabled={!canInteract || pendingAction === 'post:create'}
                className="w-full resize-none rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm text-dark-bg outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/5 disabled:opacity-60"
                placeholder="Share a travel update."
              />

              {previewUrls.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {previewUrls.map((url, index) => (
                    <div key={url} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeSelectedFile(index)}
                        className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-950"
                        aria-label="Remove selected image"
                        title="Remove"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileSelection}
                    disabled={!canInteract || pendingAction === 'post:create'}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!canInteract || pendingAction === 'post:create'}
                    className="h-10"
                  >
                    <Camera size={16} />
                    Photos
                  </Button>
                  {(formError || interactionMessage) && (
                    <p className="text-xs font-semibold text-slate-500">{formError || interactionMessage}</p>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={!canInteract || pendingAction === 'post:create'}
                  className="h-10 sm:w-32"
                  size="sm"
                >
                  {pendingAction === 'post:create' ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
                  Post
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {posts.length === 0 ? (
        <EmptyFeed isLoading={isLoading} />
      ) : posts.map((post) => {
        const postId = getPostId(post);
        const author = getPostAuthor(post);
        const avatar = getPostAvatar(post);
        const authorId = getPostAuthorId(post);
        const images = getPostImages(post);
        const comments = Array.isArray(post.commentItems) ? post.commentItems : [];
        const commentsByParent = buildCommentGroups(comments);
        const canDeletePost = currentUserId && getPostAuthorId(post) === currentUserId;
        const isLikePending = pendingAction === `post:like:${postId}`;
        const isDeletePending = pendingAction === `post:delete:${postId}`;
        const replyTarget = replyTargets[postId];
        const commentPendingPrefix = `comment:create:${postId}`;
        const isCommentPending = pendingAction.startsWith(commentPendingPrefix);

        return (
          <Card key={postId} className="overflow-visible">
            <div className="p-5 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <AuthorAvatar name={author} src={avatar} userId={authorId} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {authorId ? (
                        <Link to={`/profile/${authorId}`} className="truncate text-sm font-bold text-dark-bg transition hover:text-primary">
                          {author}
                        </Link>
                      ) : (
                        <h3 className="truncate text-sm font-bold text-dark-bg">{author}</h3>
                      )}
                      {post.createdAt && (
                        <span className="text-xs font-semibold text-slate-400">{formatRelativeTime(post.createdAt)}</span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-400">
                      <MapPin size={13} />
                      Community spot
                    </div>
                  </div>
                </div>
                {canDeletePost && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenuPostId((current) => (current === postId ? '' : postId))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-50 hover:text-dark-bg"
                      aria-label="Post menu"
                      title="More"
                    >
                      <MoreVertical size={18} />
                    </button>
                    {openMenuPostId === postId && (
                      <div className="absolute right-0 top-10 z-10 w-36 overflow-hidden rounded-xl border border-slate-100 bg-surface shadow-premium">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuPostId('');
                            onDeletePost?.(postId);
                          }}
                          disabled={!canInteract || isDeletePending}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-danger transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {isDeletePending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">
                {formatCaptionWithHashtags(post.caption)}
              </p>
            </div>

            <ImageGrid images={images} />

            <CardBody className="space-y-4 p-5">
              <div className="flex items-center justify-between border-y border-slate-100 py-2 text-sm font-bold text-slate-500">
                <button
                  type="button"
                  onClick={() => onToggleLike?.(postId)}
                  disabled={!canInteract || isLikePending}
                  className={cn(
                    'flex h-9 min-w-20 items-center justify-center gap-2 rounded-xl px-3 transition hover:bg-slate-50 disabled:opacity-50',
                    post.liked && 'bg-danger/10 text-danger'
                  )}
                  aria-label={post.liked ? 'Unlike post' : 'Like post'}
                  title={post.liked ? 'Unlike' : 'Like'}
                >
                  {isLikePending ? <Loader2 size={16} className="animate-spin" /> : <Heart size={16} />}
                  {getLikeCount(post)}
                </button>
                <span className="flex h-9 min-w-20 items-center justify-center gap-2 rounded-xl px-3 text-primary">
                  <MessageCircle size={16} />
                  {getCommentCount(post)}
                </span>
              </div>

              {comments.length > 0 && (
                <CommentThread
                  postId={postId}
                  commentsByParent={commentsByParent}
                  currentUserId={currentUserId}
                  pendingAction={pendingAction}
                  canInteract={canInteract}
                  onReply={(comment) => setReplyTargets((current) => ({
                    ...current,
                    [postId]: {
                      id: getCommentId(comment),
                      name: comment.user?.name || 'Traveler'
                    }
                  }))}
                  onToggleCommentLike={onToggleCommentLike}
                  onDeleteComment={onDeleteComment}
                />
              )}

              <form className="space-y-2" onSubmit={(event) => submitComment(event, postId)}>
                {replyTarget && (
                  <div className="flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    @{replyTarget.name}
                    <button
                      type="button"
                      onClick={() => clearReplyTarget(postId)}
                      className="rounded-full p-0.5 transition hover:bg-primary/10"
                      aria-label="Cancel reply"
                      title="Cancel"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={commentDrafts[postId] || ''}
                    onChange={(event) => setCommentDrafts((current) => ({ ...current, [postId]: event.target.value }))}
                    disabled={!canInteract || isCommentPending}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/5 disabled:opacity-60"
                    placeholder={replyTarget ? `Reply to ${replyTarget.name}` : 'Write a comment'}
                  />
                  <button
                    type="submit"
                    disabled={!canInteract || isCommentPending || !(commentDrafts[postId] || '').trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary/90 disabled:opacity-50"
                    aria-label="Send comment"
                    title="Send"
                  >
                    {isCommentPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
              </form>
            </CardBody>
          </Card>
        );
      })}
    </section>
  );
};

export default TravelerFeed;
