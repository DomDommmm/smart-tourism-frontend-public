import { apiRequest } from '../utils/api';

const groupPath = (groupId, suffix = '') => `/groups/${encodeURIComponent(groupId)}${suffix}`;

export const listGroups = (options = {}) => (
  apiRequest('/groups', {
    signal: options.signal
  })
);

export const getGroupDetails = (groupId, options = {}) => (
  apiRequest(groupPath(groupId), {
    signal: options.signal
  })
);

export const createGroup = (name) => (
  apiRequest('/groups', {
    method: 'POST',
    body: { name }
  })
);

export const joinGroup = (code) => (
  apiRequest('/groups/join', {
    method: 'POST',
    body: { code }
  })
);

export const updateGroup = (groupId, name) => (
  apiRequest(groupPath(groupId), {
    method: 'PUT',
    body: { name }
  })
);

export const updateGroupLocation = (groupId, location) => (
  apiRequest(groupPath(groupId, '/location'), {
    method: 'PUT',
    body: location
  })
);

export const leaveGroup = (groupId) => (
  apiRequest(groupPath(groupId, '/leave'), {
    method: 'POST'
  })
);

export const removeGroupMember = (groupId, userId) => (
  apiRequest(groupPath(groupId, `/members/${encodeURIComponent(userId)}`), {
    method: 'DELETE'
  })
);

export const transferGroupHost = (groupId, newHostId) => (
  apiRequest(groupPath(groupId, '/host'), {
    method: 'PUT',
    body: { newHostId }
  })
);

export const resetGroupInviteCode = (groupId) => (
  apiRequest(groupPath(groupId, '/code/reset'), {
    method: 'POST'
  })
);

export const sharePlaceToGroup = (groupId, payload) => (
  apiRequest(groupPath(groupId, '/share-place'), {
    method: 'POST',
    body: payload
  })
);

export const deleteGroup = (groupId) => (
  apiRequest(groupPath(groupId), {
    method: 'DELETE'
  })
);
