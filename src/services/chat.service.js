import { apiRequest } from '../utils/api';

export const getGroupMessages = (groupId, before = '') => {
  const query = before ? `?before=${encodeURIComponent(before)}` : '';
  return apiRequest(`/groups/${encodeURIComponent(groupId)}/messages${query}`);
};
