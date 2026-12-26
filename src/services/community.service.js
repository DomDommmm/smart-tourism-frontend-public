import { apiRequest, buildQueryString } from '../utils/api';

const communityPostPath = (postId = '', suffix = '') => (
  postId
    ? `/community/posts/${encodeURIComponent(postId)}${suffix}`
    : '/community/posts'
);

export const listCommunityPosts = (options = {}) => {
  const query = buildQueryString({
    page: options.page,
    limit: options.limit,
    search: options.search,
    tags: Array.isArray(options.tags) ? options.tags.join(',') : options.tags,
    authorId: options.authorId,
    sort: options.sort
  });

  return apiRequest(`${communityPostPath()}${query ? `?${query}` : ''}`, {
    signal: options.signal
  });
};

export const listCommunityTags = (options = {}) => (
  apiRequest('/community/tags', {
    auth: false,
    signal: options.signal
  })
);

export const uploadCommunityImages = (files = []) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));

  return apiRequest('/upload', {
    method: 'POST',
    body: formData
  });
};

export const createCommunityPost = ({ caption, images = [] }) => (
  apiRequest(communityPostPath(), {
    method: 'POST',
    body: { caption, images }
  })
);

export const toggleCommunityPostLike = (postId) => (
  apiRequest(communityPostPath(postId, '/like'), {
    method: 'POST'
  })
);

export const deleteCommunityPost = (postId) => (
  apiRequest(communityPostPath(postId), {
    method: 'DELETE'
  })
);

export const addCommunityPostComment = (postId, { content, parentId = null }) => (
  apiRequest(communityPostPath(postId, '/comments'), {
    method: 'POST',
    body: { content, parentId }
  })
);

export const toggleCommunityCommentLike = (postId, commentId) => (
  apiRequest(communityPostPath(postId, `/comments/${encodeURIComponent(commentId)}/like`), {
    method: 'POST'
  })
);

export const deleteCommunityComment = (postId, commentId) => (
  apiRequest(communityPostPath(postId, `/comments/${encodeURIComponent(commentId)}`), {
    method: 'DELETE'
  })
);
