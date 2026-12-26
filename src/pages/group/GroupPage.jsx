import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Crown,
  Edit3,
  EyeOff,
  Loader2,
  LogOut,
  MapPin,
  MoreVertical,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import SmartMap from '../../components/maps/SmartMap';
import {
  createGroup,
  deleteGroup,
  getGroupDetails,
  joinGroup,
  leaveGroup,
  listGroups,
  removeGroupMember,
  resetGroupInviteCode,
  transferGroupHost,
  updateGroup,
  updateGroupLocation
} from '../../services/group.service';
import { getStoredUser } from '../../utils/api';
import { cn } from '../../utils/cn';
import { reverseGeocodeLocation } from '../../utils/location';
import GroupChat from '../../components/group/GroupChat';

const GROUP_POLL_INTERVAL_MS = 15000;
const LOCATION_SYNC_INTERVAL_MS = 30000;

const HCMC_FALLBACK_LOCATION = {
  lat: 10.762622,
  lng: 106.660172,
  accuracy: 120
};

const EMPTY_MEMBERS = [];
const addressCache = new Map();

const getGroupId = (group) => group?.id || group?.groupId || group?._id || '';
const getMemberId = (member) => member?.userId || member?.id || member?._id || '';
const getInviteCode = (group) => group?.inviteCode || group?.code || '';
const isManagerRole = (role) => role === 'Owner' || role === 'Host';

const hasCoordinates = (point) => (
  Number.isFinite(Number(point?.lat)) &&
  Number.isFinite(Number(point?.lng))
);

const getAddressCacheKey = (point) => (
  hasCoordinates(point)
    ? `${Number(point.lat).toFixed(5)},${Number(point.lng).toFixed(5)}`
    : ''
);

const getGroupCenter = (members = []) => {
  const visibleMembers = members.filter(hasCoordinates);
  if (!visibleMembers.length) return null;

  const totals = visibleMembers.reduce((result, member) => ({
    lat: result.lat + Number(member.lat),
    lng: result.lng + Number(member.lng)
  }), { lat: 0, lng: 0 });

  return {
    lat: totals.lat / visibleMembers.length,
    lng: totals.lng / visibleMembers.length
  };
};

const getSelectableGroupId = (groups, preferredGroupId, currentGroupId) => {
  if (preferredGroupId && groups.some((group) => getGroupId(group) === preferredGroupId)) {
    return preferredGroupId;
  }

  if (currentGroupId && groups.some((group) => getGroupId(group) === currentGroupId)) {
    return currentGroupId;
  }

  return getGroupId(groups[0]) || '';
};

const formatLastSeen = (value) => {
  if (!value) return 'Not synced';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return value;

  const elapsedMs = Date.now() - timestamp;
  if (elapsedMs < 60000) return 'Now';
  if (elapsedMs < 3600000) return `${Math.floor(elapsedMs / 60000)} min ago`;
  if (elapsedMs < 86400000) return `${Math.floor(elapsedMs / 3600000)}h ago`;

  return new Date(value).toLocaleDateString();
};

const formatAccuracy = (accuracy) => {
  const numericAccuracy = Number(accuracy);
  if (Number.isFinite(numericAccuracy)) return `${Math.round(numericAccuracy)}m`;
  if (!accuracy) return 'Unknown accuracy';
  return `${accuracy.charAt(0).toUpperCase()}${accuracy.slice(1)} signal`;
};

const getAccuracySignal = (meters) => {
  const num = Number(meters);
  if (!Number.isFinite(num)) return null;
  if (num <= 50) return 'strong';
  if (num <= 200) return 'medium';
  return 'weak';
};

const getBatteryLevel = async () => {
  if (!navigator.getBattery) return null;

  try {
    const battery = await navigator.getBattery();
    return `${Math.round(battery.level * 100)}%`;
  } catch {
    return null;
  }
};

const getCurrentMember = (group, currentUserId) => {
  if (!group?.members?.length || !currentUserId) return null;
  return group.members.find((member) => getMemberId(member) === currentUserId) || null;
};

const patchCurrentMemberGhostMode = (group, currentUserId, isGhost) => {
  if (!group?.members?.length || !currentUserId) return group;

  return {
    ...group,
    members: group.members.map((member) => (
      getMemberId(member) === currentUserId ? { ...member, isGhost } : member
    ))
  };
};

const RoleBadge = ({ role }) => {
  if (role === 'Owner') return <Badge variant="accent">Owner</Badge>;
  if (role === 'Host') return <Badge variant="secondary">Host</Badge>;
  return <Badge variant="slate">Member</Badge>;
};

const MemberAddress = ({ member }) => {
  const cacheKey = getAddressCacheKey(member);
  const fallbackAddress = cacheKey || 'Location hidden or unavailable';
  const [address, setAddress] = useState(() => addressCache.get(cacheKey) || (cacheKey ? 'Resolving address...' : fallbackAddress));

  useEffect(() => {
    if (!cacheKey || addressCache.has(cacheKey)) {
      return undefined;
    }

    const controller = new AbortController();

    const loadAddress = async () => {
      const resolvedAddress = await reverseGeocodeLocation(
        {
          lat: Number(member.lat),
          lng: Number(member.lng)
        },
        controller.signal
      );

      if (!controller.signal.aborted) {
        const nextAddress = resolvedAddress || fallbackAddress;
        addressCache.set(cacheKey, nextAddress);
        setAddress(nextAddress);
      }
    };

    loadAddress();

    return () => controller.abort();
  }, [cacheKey, fallbackAddress, member.lat, member.lng]);

  return <span>{address}</span>;
};

const StatusMessage = ({ type, children, onDismiss }) => {
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold',
        type === 'success'
          ? 'border-green-200 bg-green-50 text-green-700'
          : 'border-red-200 bg-red-50 text-danger'
      )}
    >
      <span className="flex items-start gap-2">
        <Icon size={17} className="mt-0.5 shrink-0" />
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

const Modal = ({ title, description, children, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6">
    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-surface shadow-premium">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
        <div>
          <h3 className="text-lg font-bold text-dark-bg">{title}</h3>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-dark-bg"
          aria-label="Close modal"
          title="Close"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const GroupPage = () => {
  const storedUser = useMemo(() => getStoredUser(), []);
  const currentUserId = storedUser?.id || storedUser?.userId || storedUser?._id || '';
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocationSyncing, setIsLocationSyncing] = useState(false);
  const [memberMenuId, setMemberMenuId] = useState('');
  const [modal, setModal] = useState(null);
  const [formValue, setFormValue] = useState('');
  const [modalError, setModalError] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [ghostMode, setGhostMode] = useState(false);
  const [activeTab, setActiveTab] = useState('map');
  const pendingGhostModeRef = useRef(null);

  const applySelectedGroup = useCallback((group) => {
    const pendingGhostMode = pendingGhostModeRef.current;
    const nextGroup = pendingGhostMode === null
      ? group
      : patchCurrentMemberGhostMode(group, currentUserId, pendingGhostMode);
    setSelectedGroup(nextGroup);
    const nextCurrentMember = getCurrentMember(nextGroup, currentUserId);
    setGhostMode(pendingGhostMode === null ? nextCurrentMember?.isGhost === true : pendingGhostMode);
  }, [currentUserId]);

  const fetchGroupDetails = useCallback(async (groupId, options = {}) => {
    if (!groupId) {
      setSelectedGroup(null);
      return null;
    }

    if (!options.silent) setIsDetailsLoading(true);

    try {
      const response = await getGroupDetails(groupId, {
        signal: options.signal
      });
      applySelectedGroup(response.data || null);
      setError('');
      return response.data || null;
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setError(requestError.message || 'Could not load group details');
      }
      return null;
    } finally {
      if (!options.silent && !options.signal?.aborted) {
        setIsDetailsLoading(false);
      }
    }
  }, [applySelectedGroup]);

  const refreshGroupList = useCallback(async (preferredGroupId = '', keepCurrent = true) => {
    const response = await listGroups();
    const nextGroups = Array.isArray(response.data) ? response.data : [];
    const resolvedGroupId = getSelectableGroupId(
      nextGroups,
      preferredGroupId,
      keepCurrent ? selectedGroupId : ''
    );

    setGroups(nextGroups);
    setSelectedGroupId(resolvedGroupId);
    if (!resolvedGroupId || resolvedGroupId !== selectedGroupId) setSelectedGroup(null);

    return resolvedGroupId;
  }, [selectedGroupId]);

  useEffect(() => {
    const controller = new AbortController();

    const loadGroups = async () => {
      setIsListLoading(true);
      setError('');

      try {
        const response = await listGroups({ signal: controller.signal });
        const nextGroups = Array.isArray(response.data) ? response.data : [];
        setGroups(nextGroups);
        setSelectedGroupId((current) => getSelectableGroupId(nextGroups, current, current));
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Could not load groups');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsListLoading(false);
        }
      }
    };

    loadGroups();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedGroupId) {
      return undefined;
    }

    const controller = new AbortController();
    const timerId = window.setTimeout(() => {
      fetchGroupDetails(selectedGroupId, { signal: controller.signal });
    }, 0);

    return () => {
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [fetchGroupDetails, selectedGroupId]);

  useEffect(() => {
    if (!selectedGroupId) return undefined;

    const intervalId = window.setInterval(() => {
      if (pendingGhostModeRef.current !== null) return;
      fetchGroupDetails(selectedGroupId, { silent: true });
    }, GROUP_POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [fetchGroupDetails, selectedGroupId]);

  const selectedGroupSummary = groups.find((group) => getGroupId(group) === selectedGroupId);
  const activeGroup = selectedGroup || selectedGroupSummary || null;
  const members = selectedGroup?.members ?? EMPTY_MEMBERS;
  const currentMember = useMemo(
    () => getCurrentMember(selectedGroup, currentUserId),
    [currentUserId, selectedGroup]
  );
  const viewerRole = activeGroup?.viewerRole || selectedGroupSummary?.viewerRole || currentMember?.role || 'Member';
  const canManageGroup = isManagerRole(viewerRole);
  const canDeleteGroup = viewerRole === 'Owner';
  const canPromoteHost = viewerRole === 'Owner';
  const canLeaveGroup = Boolean(activeGroup) && viewerRole !== 'Owner';
  const inviteCode = getInviteCode(activeGroup);
  const visibleMemberCount = members.filter(hasCoordinates).length;

  const groupCenter = useMemo(() => getGroupCenter(members), [members]);

  const mapMarkers = useMemo(() => (
    members
      .filter(hasCoordinates)
      .map((member) => ({
        id: getMemberId(member),
        lat: Number(member.lat),
        lng: Number(member.lng),
        title: member.name || 'Group member',
        description: `${member.role} · ${formatLastSeen(member.lastSeen)}${member.isGhost ? ' · Ghost' : ''}`
      }))
  ), [members]);

  const resolveLocation = useCallback((options = {}) => (
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        if (!options.silent) {
          setNotice('GPS unavailable. Using Ho Chi Minh City as fallback.');
        }
        resolve(HCMC_FALLBACK_LOCATION);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!options.silent) {
            setNotice('');
          }
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        () => {
          if (!options.silent) {
            setNotice('Location permission denied. Using Ho Chi Minh City as fallback.');
          }
          resolve(HCMC_FALLBACK_LOCATION);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    })
  ), []);

  const syncGroupLocation = useCallback(async (nextGhostMode, options = {}) => {
    if (!selectedGroupId) return;
    const previousGhostMode = ghostMode;

    if (!options.silent) {
      pendingGhostModeRef.current = nextGhostMode;
      setGhostMode(nextGhostMode);
      setSelectedGroup((current) => patchCurrentMemberGhostMode(current, currentUserId, nextGhostMode));
      setIsLocationSyncing(true);
      setError('');
    }

    try {
      const location = await resolveLocation({ silent: options.silent });
      const battery = await getBatteryLevel();
      const response = await updateGroupLocation(selectedGroupId, {
        lat: location.lat,
        lng: location.lng,
        accuracy: getAccuracySignal(location.accuracy),
        ...(battery && { battery }),
        isGhost: nextGhostMode
      });

      if (!options.silent) {
        pendingGhostModeRef.current = null;
      }
      applySelectedGroup(response.data || null);
      setGhostMode(nextGhostMode);
      if (!options.silent) {
        setNotice(nextGhostMode ? 'Ghost Mode enabled.' : 'Ghost Mode disabled.');
      }
      if (options.refreshList !== false) {
        await refreshGroupList(selectedGroupId);
      }
    } catch (requestError) {
      if (!options.silent) {
        pendingGhostModeRef.current = null;
        setGhostMode(previousGhostMode);
        setSelectedGroup((current) => patchCurrentMemberGhostMode(current, currentUserId, previousGhostMode));
        setError(requestError.message || 'Could not sync group location');
      }
    } finally {
      if (!options.silent) {
        setIsLocationSyncing(false);
      }
    }
  }, [applySelectedGroup, currentUserId, ghostMode, refreshGroupList, resolveLocation, selectedGroupId]);

  useEffect(() => {
    if (!selectedGroupId) return undefined;

    let stopped = false;

    const run = () => {
      if (!stopped && pendingGhostModeRef.current === null) {
        syncGroupLocation(ghostMode, {
          silent: true,
          refreshList: false
        });
      }
    };

    run();
    const intervalId = window.setInterval(run, LOCATION_SYNC_INTERVAL_MS);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
    };
  }, [ghostMode, selectedGroupId, syncGroupLocation]);

  const openModal = (type, payload = {}) => {
    setModal({ type, ...payload });
    setModalError('');
    setError('');

    if (type === 'rename') {
      setFormValue(activeGroup?.name || '');
    } else {
      setFormValue('');
    }
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModal(null);
    setModalError('');
    setFormValue('');
  };

  const refreshSelectedAfterMutation = async (groupId = selectedGroupId) => {
    const resolvedGroupId = await refreshGroupList(groupId);
    if (resolvedGroupId) {
      await fetchGroupDetails(resolvedGroupId, { silent: true });
    }
  };

  const handleCopyInviteCode = async () => {
    if (!inviteCode) return;

    try {
      await navigator.clipboard.writeText(inviteCode);
      setNotice('Invite code copied.');
      setError('');
    } catch {
      setError('Could not copy invite code from this browser context.');
    }
  };

  const handleModalSubmit = async (event) => {
    event.preventDefault();
    if (!modal || isSubmitting) return;

    if (modal.type === 'create') {
      const nextGroupName = formValue.trim().toLowerCase();
      const hasDuplicateName = groups.some((group) => (
        String(group?.name || '').trim().toLowerCase() === nextGroupName
      ));

      if (hasDuplicateName) {
        setModalError('You are already in a group with this name.');
        return;
      }
    }

    setIsSubmitting(true);
    setModalError('');
    setError('');

    try {
      if (modal.type === 'create') {
        const response = await createGroup(formValue.trim());
        const newGroupId = getGroupId(response.data);
        const resolvedGroupId = await refreshGroupList(newGroupId, false);
        if (resolvedGroupId) await fetchGroupDetails(resolvedGroupId, { silent: true });
        setNotice('Group created.');
      }

      if (modal.type === 'join') {
        const response = await joinGroup(formValue.trim().toUpperCase());
        const joinedGroupId = getGroupId(response.data);
        const resolvedGroupId = await refreshGroupList(joinedGroupId, false);
        if (resolvedGroupId) await fetchGroupDetails(resolvedGroupId, { silent: true });
        setNotice('Joined group.');
      }

      if (modal.type === 'rename') {
        const response = await updateGroup(selectedGroupId, formValue.trim());
        applySelectedGroup(response.data || null);
        await refreshSelectedAfterMutation(getGroupId(response.data) || selectedGroupId);
        setNotice('Group name updated.');
      }

      if (modal.type === 'reset-code') {
        const response = await resetGroupInviteCode(selectedGroupId);
        applySelectedGroup(response.data || null);
        await refreshSelectedAfterMutation(getGroupId(response.data) || selectedGroupId);
        setNotice('Invite code reset.');
      }

      if (modal.type === 'remove-member') {
        const memberId = getMemberId(modal.member);
        const response = await removeGroupMember(selectedGroupId, memberId);
        applySelectedGroup(response.data || null);
        await refreshSelectedAfterMutation(getGroupId(response.data) || selectedGroupId);
        setNotice(`${modal.member?.name || 'Member'} removed.`);
      }

      if (modal.type === 'transfer-host') {
        const memberId = getMemberId(modal.member);
        const response = await transferGroupHost(selectedGroupId, memberId);
        applySelectedGroup(response.data || null);
        await refreshSelectedAfterMutation(getGroupId(response.data) || selectedGroupId);
        setNotice(`${modal.member?.name || 'Member'} promoted to Host.`);
      }

      if (modal.type === 'leave') {
        await leaveGroup(selectedGroupId);
        const resolvedGroupId = await refreshGroupList('', false);
        if (resolvedGroupId) {
          await fetchGroupDetails(resolvedGroupId, { silent: true });
        }
        setNotice('You left the group.');
      }

      if (modal.type === 'delete') {
        await deleteGroup(selectedGroupId);
        const resolvedGroupId = await refreshGroupList('', false);
        if (resolvedGroupId) {
          await fetchGroupDetails(resolvedGroupId, { silent: true });
        }
        setNotice('Group deleted.');
      }

      setModal(null);
      setFormValue('');
      setMemberMenuId('');
    } catch (requestError) {
      setModalError(requestError.message || 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canRemoveMember = (member) => {
    const memberId = getMemberId(member);
    if (!currentUserId || memberId === currentUserId) return false;
    if (viewerRole === 'Owner') return member.role !== 'Owner';
    if (viewerRole === 'Host') return member.role === 'Member';
    return false;
  };

  const canPromoteMember = (member) => {
    const memberId = getMemberId(member);
    return canPromoteHost && currentUserId && memberId !== currentUserId && member.role === 'Member';
  };

  const renderModalBody = () => {
    if (!modal) return null;

    const submitLabel = {
      create: 'Create Group',
      join: 'Join Group',
      rename: 'Save Name',
      'reset-code': 'Reset Code',
      'remove-member': 'Remove Member',
      'transfer-host': 'Make Host',
      leave: 'Leave Group',
      delete: 'Delete Group'
    }[modal.type];

    const isDeleteBlocked = false;

    return (
      <form onSubmit={handleModalSubmit}>
        <div className="space-y-4 p-5">
          {modalError && (
            <StatusMessage type="error">{modalError}</StatusMessage>
          )}

          {modal.type === 'create' && (
            <Input
              label="Group name"
              value={formValue}
              onChange={(event) => setFormValue(event.target.value)}
              minLength={3}
              maxLength={100}
              required
              autoFocus
            />
          )}

          {modal.type === 'join' && (
            <Input
              label="Invite code"
              value={formValue}
              onChange={(event) => setFormValue(event.target.value.toUpperCase())}
              pattern="[A-Z0-9-]{4,20}"
              required
              autoFocus
            />
          )}

          {modal.type === 'rename' && (
            <Input
              label="Group name"
              value={formValue}
              onChange={(event) => setFormValue(event.target.value)}
              minLength={3}
              maxLength={100}
              required
              autoFocus
            />
          )}

          {modal.type === 'delete' && (
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <span className="font-bold text-dark-bg">{activeGroup?.name}</span>? This action cannot be undone.
            </p>
          )}

          {modal.type === 'reset-code' && (
            <p className="text-sm text-slate-600">
              The current invite code will stop working immediately.
            </p>
          )}

          {modal.type === 'remove-member' && (
            <p className="text-sm text-slate-600">
              Remove <span className="font-bold text-dark-bg">{modal.member?.name || 'this member'}</span> from this group.
            </p>
          )}

          {modal.type === 'transfer-host' && (
            <p className="text-sm text-slate-600">
              Promote <span className="font-bold text-dark-bg">{modal.member?.name || 'this member'}</span> to Host.
            </p>
          )}

          {modal.type === 'leave' && (
            <p className="text-sm text-slate-600">
              You will lose access to this group's shared locations.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 p-5">
          <Button type="button" variant="secondary" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={modal.type === 'delete' || modal.type === 'remove-member' || modal.type === 'leave' ? 'danger' : 'primary'}
            disabled={isSubmitting || isDeleteBlocked}
          >
            {isSubmitting && <Loader2 size={17} className="animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </form>
    );
  };

  const getModalTitle = () => {
    if (!modal) return '';
    if (modal.type === 'create') return 'Create Group';
    if (modal.type === 'join') return 'Join by Code';
    if (modal.type === 'rename') return 'Rename Group';
    if (modal.type === 'reset-code') return 'Reset Invite Code';
    if (modal.type === 'remove-member') return 'Remove Member';
    if (modal.type === 'transfer-host') return 'Make Host';
    if (modal.type === 'leave') return 'Leave Group';
    return 'Delete Group';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-dark-bg">Group</h1>
          <p className="text-slate-500">Shared trip groups with member locations.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" className="bg-surface" onClick={() => openModal('join')}>
            <UserPlus size={18} /> Join by Code
          </Button>
          <Button onClick={() => openModal('create')}>
            <Plus size={18} /> Create Group
          </Button>
        </div>
      </div>

      {(notice || error) && (
        <div className="space-y-3">
          {notice && (
            <StatusMessage type="success" onDismiss={() => setNotice('')}>
              {notice}
            </StatusMessage>
          )}
          {error && (
            <StatusMessage type="error" onDismiss={() => setError('')}>
              {error}
            </StatusMessage>
          )}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Your Groups</h3>
                <Badge variant="primary">{groups.length}</Badge>
              </div>

              {isListLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="h-20 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : groups.length ? (
                <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
                  {groups.map((group) => {
                    const groupId = getGroupId(group);
                    const active = groupId === selectedGroupId;

                    return (
                      <button
                        key={groupId}
                        type="button"
                        onClick={() => {
                          if (groupId !== selectedGroupId) setSelectedGroup(null);
                          setSelectedGroupId(groupId);
                        }}
                        className={cn(
                          'w-full rounded-xl border p-4 text-left transition-all',
                          active
                            ? 'border-primary bg-primary/5'
                            : 'border-slate-100 bg-slate-50 hover:border-primary/30 hover:bg-surface'
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate font-bold text-dark-bg">{group.name}</div>
                            <div className="mt-1 text-xs text-slate-500">
                              {group.memberCount ?? group.members?.length ?? 0} members
                            </div>
                          </div>
                          <Badge variant={group.status === 'Live' ? 'secondary' : 'slate'}>
                            {group.status || 'Live'}
                          </Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                  No groups yet.
                </div>
              )}
            </CardBody>
          </Card>

          {activeGroup && (
            <Card>
              <CardBody className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-primary">
                    <Copy size={22} />
                  </div>
                  {canManageGroup && (
                    <button
                      type="button"
                      onClick={() => openModal('reset-code')}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-primary"
                      aria-label="Reset invite code"
                      title="Reset invite code"
                    >
                      <RefreshCw size={17} />
                    </button>
                  )}
                </div>
                <div>
                  <h4 className="font-bold">Invite Code</h4>
                  <p className="text-sm text-slate-500">Share this code with travel companions.</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyInviteCode}
                  disabled={!inviteCode}
                  className="w-full rounded-xl bg-slate-50 p-3 text-center font-mono text-lg font-bold tracking-widest text-dark-bg transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
                  aria-label="Copy invite code"
                  title={inviteCode ? 'Copy invite code' : 'Invite code unavailable'}
                >
                  {inviteCode || 'Managers only'}
                </button>
              </CardBody>
            </Card>
          )}
        </aside>

        <div className="space-y-8">
          {!activeGroup && !isListLoading ? (
            <Card>
              <CardBody className="flex min-h-[360px] flex-col items-center justify-center gap-4 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-primary">
                  <Users size={26} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark-bg">No Active Group</h3>
                  <p className="mt-1 text-sm text-slate-500">Create a group or join one with an invite code.</p>
                </div>
              </CardBody>
            </Card>
          ) : (
            <>
              <Card>
                <div className="flex flex-col justify-between gap-4 border-b border-slate-50 p-6 xl:flex-row xl:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-xl font-bold">{activeGroup?.name || 'Loading group'}</h3>
                      {canManageGroup && (
                        <button
                          type="button"
                          onClick={() => openModal('rename')}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-primary"
                          aria-label="Rename group"
                          title="Rename group"
                        >
                          <Edit3 size={16} />
                        </button>
                      )}
                      <RoleBadge role={viewerRole} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {visibleMemberCount} visible on map · {members.length || activeGroup?.memberCount || 0} members
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => syncGroupLocation(!ghostMode)}
                      disabled={isLocationSyncing || !selectedGroupId}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition disabled:pointer-events-none disabled:opacity-50',
                        ghostMode
                          ? 'border-slate-800 bg-slate-900 text-slate-50'
                          : 'border-slate-200 bg-surface text-slate-600 hover:bg-slate-50'
                      )}
                      aria-pressed={ghostMode}
                    >
                      {isLocationSyncing ? <Loader2 size={16} className="animate-spin" /> : <EyeOff size={16} />}
                      {ghostMode ? 'Ghost On' : 'Ghost Off'}
                    </button>
                    {canLeaveGroup && (
                      <Button type="button" variant="secondary" size="sm" onClick={() => openModal('leave')}>
                        <LogOut size={16} /> Leave
                      </Button>
                    )}
                    {canDeleteGroup && (
                      <Button type="button" variant="danger" size="sm" onClick={() => openModal('delete')}>
                        <Trash2 size={16} /> Delete
                      </Button>
                    )}
                  </div>
                </div>
                {/* Tabs selection */}
                <div className="flex border-b border-slate-100 px-6">
                  <button
                    type="button"
                    onClick={() => setActiveTab('map')}
                    className={cn(
                      'border-b-2 px-4 py-3 text-sm font-bold transition-all',
                      activeTab === 'map'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-500 hover:text-slate-700'
                    )}
                  >
                    Map
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className={cn(
                      'border-b-2 px-4 py-3 text-sm font-bold transition-all',
                      activeTab === 'chat'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-500 hover:text-slate-700'
                    )}
                  >
                    Group Chat
                  </button>
                </div>

                {activeTab === 'map' ? (
                  <div className="p-4">
                    {isDetailsLoading && !selectedGroup ? (
                      <div className="h-[420px] animate-pulse rounded-xl bg-slate-100" />
                    ) : (
                      <SmartMap
                        center={groupCenter}
                        markers={mapMarkers}
                        heightClass="h-[420px]"
                        zoom={14}
                        showCenterMarker={false}
                      />
                    )}
                  </div>
                ) : (
                  <div className="p-4">
                    <GroupChat groupId={selectedGroupId} />
                  </div>
                )}
              </Card>

              {activeTab === 'map' && (
                <Card>
                  <CardBody className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-primary">
                          <Users size={24} />
                        </div>
                        <div>
                          <h3 className="font-bold">Members</h3>
                          <p className="text-sm text-slate-500">Location sharing status for the selected group.</p>
                        </div>
                      </div>
                      <ShieldCheck className="text-secondary" size={22} />
                    </div>

                    {isDetailsLoading && !members.length ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {[0, 1, 2, 3].map((item) => (
                          <div key={item} className="h-36 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                      </div>
                    ) : members.length ? (
                      <div className="max-h-[400px] overflow-y-auto pr-1">
                        <div className="grid gap-3 md:grid-cols-2">
                          {members.map((member) => {
                            const memberId = getMemberId(member);
                            const menuOpen = memberMenuId === memberId;
                            const showActions = canRemoveMember(member) || canPromoteMember(member);

                            return (
                              <div key={memberId} className="relative rounded-xl border border-slate-100 bg-slate-50 p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="truncate font-bold text-dark-bg">{member.name || 'Group member'}</div>
                                    <div className="mt-1 flex flex-wrap gap-2">
                                      <RoleBadge role={member.role} />
                                      {member.isGhost && <Badge variant="slate">Ghost</Badge>}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant={formatLastSeen(member.lastSeen) === 'Now' ? 'secondary' : 'slate'}>
                                      {formatLastSeen(member.lastSeen)}
                                    </Badge>
                                    {showActions && (
                                      <button
                                        type="button"
                                        onClick={() => setMemberMenuId(menuOpen ? '' : memberId)}
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-surface hover:text-dark-bg"
                                        aria-label={`Open actions for ${member.name || 'member'}`}
                                        title="Member actions"
                                      >
                                        <MoreVertical size={16} />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {menuOpen && (
                                  <div className="absolute right-4 top-12 z-20 w-44 rounded-xl border border-slate-100 bg-surface p-2 shadow-premium">
                                    {canPromoteMember(member) && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMemberMenuId('');
                                          openModal('transfer-host', { member });
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"
                                      >
                                        <Crown size={15} /> Make Host
                                      </button>
                                    )}
                                    {canRemoveMember(member) && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMemberMenuId('');
                                          openModal('remove-member', { member });
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-bold text-danger hover:bg-red-50"
                                      >
                                        <UserMinus size={15} /> Remove
                                      </button>
                                    )}
                                  </div>
                                )}

                                <div className="mt-4 space-y-2 text-sm text-slate-600">
                                  <div className="flex items-center gap-2">
                                    <MapPin size={14} className="shrink-0 text-primary" />
                                    {hasCoordinates(member) ? (
                                      <MemberAddress key={`${memberId}-${getAddressCacheKey(member)}`} member={member} />
                                    ) : (
                                      'Location hidden or unavailable'
                                    )}
                                  </div>
                                  <div>
                                    Accuracy: {formatAccuracy(member.accuracy)} · Battery: {member.battery || 'Unknown'}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                        Member details are not available yet.
                      </div>
                    )}
                  </CardBody>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {modal && (
        <Modal title={getModalTitle()} onClose={closeModal}>
          {renderModalBody()}
        </Modal>
      )}
    </div>
  );
};

export default GroupPage;
