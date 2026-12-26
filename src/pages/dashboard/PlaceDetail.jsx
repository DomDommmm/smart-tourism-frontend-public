import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Heart,
  Loader2,
  MapPin,
  Share2,
  Star,
  Umbrella,
  Users,
  VolumeX,
  Wifi,
  X,
  Zap
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Card, CardBody } from '../../components/ui/Card';
import SmartMap from '../../components/maps/SmartMap';
import PlaceReviewForm from '../../components/places/PlaceReviewForm';
import { listGroups, sharePlaceToGroup } from '../../services/group.service';
import { apiRequest, getAuthToken, getStoredUser, setAuthSession } from '../../utils/api';
import { reverseGeocodeLocation } from '../../utils/location';
import {
  formatOperatingHours,
  formatTypeLabel,
  getAspectScores,
  getEnvironmentLabel,
  getOpenStatus,
  getPlaceLocation,
  getPlaceTypes
} from '../../utils/place';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=1200';
const AI_SUMMARY_FALLBACK = 'AI summary is not available yet for this place.';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const getNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const normalizePercent = (value) => {
  const number = getNumber(value);
  if (number === null) return null;
  return Math.round(clamp(number, 0, 100));
};

const normalizeAspectScore = (value) => {
  const number = getNumber(value);
  if (number === null) return null;
  return clamp(number > 1 ? number / 100 : number, 0, 1);
};

const formatAspectPercent = (value) => {
  const score = normalizeAspectScore(value);
  return score === null ? 'Not scored' : `${Math.round(score * 100)}% confidence`;
};

const describeQuietScore = (value) => {
  const score = normalizeAspectScore(value);
  if (score === null) return 'Quiet score unavailable';
  if (score >= 0.8) return 'Very Quiet';
  if (score >= 0.65) return 'Quiet';
  if (score >= 0.45) return 'Moderate';
  return 'Lively';
};

const describeWifiScore = (value) => {
  const score = normalizeAspectScore(value);
  if (score === null) return 'Connectivity score unavailable';
  if (score >= 0.8) return 'Ultra Fast';
  if (score >= 0.65) return 'Reliable';
  if (score >= 0.45) return 'Basic';
  return 'Limited';
};

const formatRating = (rating, reviews) => {
  const numericRating = getNumber(rating);
  if (numericRating === null || numericRating <= 0) return 'Rating unavailable';

  const ratingText = numericRating.toFixed(1);
  const reviewCount = getNumber(reviews);
  return reviewCount !== null
    ? `${ratingText} (${reviewCount.toLocaleString()} reviews)`
    : ratingText;
};

const getPlaceId = (place) => place?.id || place?._id || '';

const normalizeFavoriteIds = (user) => (
  (user?.favoritePlaces || user?.favorites || [])
    .map((item) => {
      if (typeof item === 'string') return item;
      return item?.id || item?._id || item?.place || '';
    })
    .filter(Boolean)
    .map(String)
);

const getAspectValue = (aspectScores, key, fallback = 0.5) => (
  normalizeAspectScore(aspectScores?.[key]) ?? fallback
);

const getRatingScore = (rating) => {
  const value = getNumber(rating);
  if (value === null) return 0.6;
  return clamp((value - 1) / 4, 0, 1);
};

const getReviewConfidence = (reviews) => {
  const value = getNumber(reviews);
  if (value === null || value <= 0) return 0.35;
  return clamp(Math.log10(value + 1) / 4, 0, 1);
};

const calculateSmartInsights = (place, aspectScores, aiMatchPercent, user) => {
  const spacious = getAspectValue(aspectScores, 'spacious');
  const quiet = getAspectValue(aspectScores, 'quiet');
  const wifi = getAspectValue(aspectScores, 'wifi');
  const ambiance = getAspectValue(aspectScores, 'ambiance');
  const service = getAspectValue(aspectScores, 'service');
  const rating = getRatingScore(place?.googleRating);
  const reviewConfidence = getReviewConfidence(place?.googleReviews);
  const aiMatch = aiMatchPercent !== null ? clamp(aiMatchPercent / 100, 0, 1) : 0.6;
  const preferences = user?.preferences || {};
  const preferredTypes = Array.isArray(user?.preferredTypes) ? user.preferredTypes : [];
  const typeBoost = getPlaceTypes(place).some((type) => preferredTypes.includes(type)) ? 0.08 : 0;

  const spaceScore = Math.round(clamp(
    (spacious * 0.38) +
    (quiet * 0.18) +
    (wifi * 0.12) +
    (rating * 0.16) +
    (aiMatch * 0.10) +
    (getAspectValue(preferences, 'spacious') * 0.04) +
    (getAspectValue(preferences, 'quiet') * 0.02),
    0,
    1
  ) * 100);

  const vibeScore = Math.round(clamp(
    (ambiance * 0.30) +
    (rating * 0.28) +
    (service * 0.12) +
    (reviewConfidence * 0.10) +
    (aiMatch * 0.10) +
    (getAspectValue(preferences, 'ambiance') * 0.02) +
    typeBoost,
    0,
    1
  ) * 100);

  return { spaceScore, vibeScore };
};

const buildSummary = (place) => place.aiSummary || place.description || AI_SUMMARY_FALLBACK;

const environmentDetails = {
  indoor: [
    { icon: Umbrella, text: 'Indoor seating available' }
  ],
  outdoor: [
    { icon: MapPin, text: 'Outdoor space available' }
  ],
  mixed: [
    { icon: Umbrella, text: 'Indoor seating available' },
    { icon: MapPin, text: 'Outdoor space available' }
  ],
  unknown: [
    { icon: Umbrella, text: 'Seating information unavailable' }
  ]
};

const detailTabs = [
  { key: 'overview', label: 'Overview' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'features', label: 'Features' }
];

const PlaceDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(id ? '' : 'Missing place id');
  const [activeTab, setActiveTab] = useState('overview');
  const [addressName, setAddressName] = useState('');
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [isFavoriteUpdating, setIsFavoriteUpdating] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [groups, setGroups] = useState([]);
  const [isGroupsLoading, setIsGroupsLoading] = useState(false);
  const [shareError, setShareError] = useState('');
  const [sharingGroupId, setSharingGroupId] = useState('');

  const handleReviewAdded = (newReview) => {
    setPlace((prevPlace) => {
      if (!prevPlace) return prevPlace;
      return {
        ...prevPlace,
        reviews: [newReview, ...(prevPlace.reviews || [])],
      };
    });
  };

  useEffect(() => {
    const controller = new AbortController();

    const loadPlace = async () => {
      setLoading(true);
      setError('');
      setPlace(null);
      setAddressName('');

      try {
        const response = await apiRequest(`/recommend/places/${id}`, {
          signal: controller.signal
        });
        setPlace(response.data);
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Could not load place details');
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) loadPlace();

    return () => controller.abort();
  }, [id]);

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

  const placeLocation = useMemo(() => getPlaceLocation(place), [place]);

  useEffect(() => {
    if (!placeLocation) {
      return undefined;
    }

    const controller = new AbortController();

    const loadAddress = async () => {
      setIsAddressLoading(true);

      try {
        const resolvedAddress = await reverseGeocodeLocation(placeLocation, controller.signal);
        setAddressName(resolvedAddress || '');
      } catch (addressError) {
        if (addressError.name !== 'AbortError') {
          setAddressName('');
        }
      } finally {
        setIsAddressLoading(false);
      }
    };

    loadAddress();
    return () => controller.abort();
  }, [placeLocation]);

  const aspectScores = getAspectScores(place);
  const routeMatchPercent = normalizePercent(location.state?.matchPercent);
  const detailMatchPercent = normalizePercent(place?.matchPercent);
  const scoreMatchPercent = place?.score !== undefined ? normalizePercent(place.score * 10) : null;
  const aiMatchPercent = routeMatchPercent ?? detailMatchPercent ?? scoreMatchPercent;
  const displayAddress = addressName || place?.address || 'Address unavailable';
  const openStatus = getOpenStatus(place?.operatingHours);
  const reviews = Array.isArray(place?.reviews) ? place.reviews.filter(Boolean) : [];
  const placeTypes = getPlaceTypes(place);
  const hoursText = formatOperatingHours(place?.operatingHours);
  const environmentType = place?.environmentType || 'unknown';
  const seatingDetails = environmentDetails[environmentType] || environmentDetails.unknown;
  const placeId = getPlaceId(place) || id;
  const favoriteIds = useMemo(() => normalizeFavoriteIds(currentUser), [currentUser]);
  const isFavorite = favoriteIds.includes(placeId);
  const smartInsights = useMemo(
    () => calculateSmartInsights(place, aspectScores, aiMatchPercent, currentUser),
    [aiMatchPercent, aspectScores, currentUser, place]
  );

  const mapMarkers = placeLocation && place
    ? [{
      id: place.id || place._id || 'selected-place',
      lat: placeLocation.lat,
      lng: placeLocation.lng,
      title: place.name,
      description: displayAddress
    }]
    : [];

  const handleDirectionsClick = () => {
    if (!placeLocation) return;
    const destination = `${placeLocation.lat},${placeLocation.lng}`;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${destination}`, '_blank', 'noopener,noreferrer');
  };

  const handleFavoriteClick = async () => {
    if (!getAuthToken()) {
      setActionError('Sign in to save places.');
      setActionMessage('');
      return;
    }

    if (!placeId || isFavoriteUpdating) return;

    setIsFavoriteUpdating(true);
    setActionError('');
    setActionMessage('');

    try {
      const response = await apiRequest(`/users/favorites/${encodeURIComponent(placeId)}`, {
        method: isFavorite ? 'DELETE' : 'POST'
      });
      if (response.data) {
        setAuthSession({ user: response.data });
        setCurrentUser(response.data);
      }
      setActionMessage(isFavorite ? 'Removed from Saved Places.' : 'Saved to Saved Places.');
    } catch (requestError) {
      setActionError(requestError.message || 'Could not update saved place.');
    } finally {
      setIsFavoriteUpdating(false);
    }
  };

  const openShareModal = async () => {
    if (!getAuthToken()) {
      setActionError('Sign in to share places with groups.');
      setActionMessage('');
      return;
    }

    setIsShareModalOpen(true);
    setShareError('');

    if (groups.length > 0) return;

    setIsGroupsLoading(true);
    try {
      const response = await listGroups();
      setGroups(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      setShareError(requestError.message || 'Could not load your groups.');
    } finally {
      setIsGroupsLoading(false);
    }
  };

  const handleShareToGroup = async (group) => {
    const groupId = group?.id || group?._id || '';
    if (!groupId || !placeId || sharingGroupId) return;

    setSharingGroupId(groupId);
    setShareError('');
    setActionError('');
    setActionMessage('');

    try {
      const placeUrl = `${window.location.origin}/place/${placeId}`;
      await sharePlaceToGroup(groupId, {
        placeId,
        placeName: place.name,
        placeUrl
      });
      const toastDetail = {
        title: 'Place shared',
        message: `${place.name} was shared to ${group.name}.`
      };
      window.dispatchEvent(new CustomEvent('smartplace:notifications-updated', { detail: toastDetail }));
      setActionMessage(toastDetail.message);
      setIsShareModalOpen(false);
    } catch (requestError) {
      setShareError(requestError.message || 'Could not share this place.');
    } finally {
      setSharingGroupId('');
    }
  };

  if (loading) {
    return (
      <Card>
        <CardBody className="flex min-h-[480px] items-center justify-center gap-3 text-slate-500">
          <Loader2 size={20} className="animate-spin" /> Loading place details
        </CardBody>
      </Card>
    );
  }

  if (error || !place) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <Link to="/dashboard">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft size={16} /> Back to Dashboard
          </Button>
        </Link>
        <Card>
          <CardBody className="flex min-h-[360px] flex-col items-center justify-center gap-4 text-center">
            <AlertCircle size={40} className="text-danger" />
            <div>
              <h2 className="text-xl font-bold text-dark-bg">Place details unavailable</h2>
              <p className="mt-1 text-sm text-slate-500">{error || 'The selected place could not be loaded.'}</p>
            </div>
            <Button type="button" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <Link to="/dashboard">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft size={16} /> Back to Dashboard
          </Button>
        </Link>
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" aria-label="Share place" onClick={openShareModal}>
            <Share2 size={18} />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className={isFavorite ? 'bg-red-50 text-danger' : 'text-danger'}
            aria-label={isFavorite ? 'Remove saved place' : 'Save place'}
            onClick={handleFavoriteClick}
            disabled={isFavoriteUpdating}
          >
            {isFavoriteUpdating ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
            )}
          </Button>
        </div>
      </div>

      {(actionMessage || actionError) && (
        <div className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
          actionError
            ? 'border-red-100 bg-red-50 text-danger'
            : 'border-green-100 bg-green-50 text-secondary'
        }`}>
          {actionError ? <AlertCircle size={17} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={17} className="mt-0.5 shrink-0" />}
          <span>{actionError || actionMessage}</span>
        </div>
      )}

      <div className="relative h-[400px] overflow-hidden rounded-3xl shadow-2xl">
        <img
          src={place.imageUrl || FALLBACK_IMAGE}
          className="h-full w-full object-cover" alt={place.name}
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge variant="primary" className="border-none bg-primary text-white">
              {aiMatchPercent !== null ? `${aiMatchPercent}% AI Match` : 'AI Match Pending'}
            </Badge>
            {placeTypes.map((type) => (
              <Badge key={type} variant="slate" className="bg-surface/90 text-slate-700 backdrop-blur-sm dark:bg-surface/10 dark:text-slate-300">
                {formatTypeLabel(type)}
              </Badge>
            ))}
          </div>
          <h1 className="max-w-4xl text-4xl font-bold leading-tight">{place.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-white/85">
            <span className="flex items-center gap-1">
              <Star size={16} className="fill-yellow-400 text-yellow-400" /> {formatRating(place.googleRating, place.googleReviews)}
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={16} /> {isAddressLoading ? 'Resolving address...' : displayAddress}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="flex gap-8 border-b border-slate-100">
            {detailTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`pb-4 text-sm font-bold transition-colors ${activeTab === tab.key ? 'border-b-2 border-primary text-primary' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-6">
            {activeTab === 'overview' && (
              <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-6">
                <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
                  <Zap size={20} className="text-primary" /> AI Summary
                </h3>
                <p className="leading-relaxed text-slate-600">
                  {buildSummary(place)}
                </p>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold">Recent Reviews</h3>
                {reviews.length > 0 ? (
                  reviews.slice(0, 6).map((review, index) => (
                    <div key={`${review}-${index}`} className="space-y-2 rounded-2xl border border-slate-100 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold">Visitor review</span>
                        <span className="text-xs font-semibold text-slate-400">#{index + 1}</span>
                      </div>
                      <p className="text-sm text-slate-600">{review}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                    No review snippets are available for this place yet.
                  </div>
                )}

                <PlaceReviewForm placeId={id} onReviewAdded={handleReviewAdded} />
              </div>
            )}

            {activeTab === 'features' && (
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardBody className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                      <VolumeX size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase text-slate-500">Acoustics</div>
                      <div className="font-bold">{describeQuietScore(aspectScores.quiet)}</div>
                      <div className="text-xs text-slate-400">{formatAspectPercent(aspectScores.quiet)}</div>
                    </div>
                  </CardBody>
                </Card>
                <Card>
                  <CardBody className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-secondary">
                      <Wifi size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase text-slate-500">Connectivity</div>
                      <div className="font-bold">{describeWifiScore(aspectScores.wifi)}</div>
                      <div className="text-xs text-slate-400">{formatAspectPercent(aspectScores.wifi)}</div>
                    </div>
                  </CardBody>
                </Card>
                {seatingDetails.map(({ icon: Icon, text }) => (
                  <Card key={text}>
                    <CardBody className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-primary">
                        <Icon size={20} />
                      </div>
                      <div>
                        <div className="text-xs font-bold uppercase text-slate-500">Environment</div>
                        <div className="font-bold">{text}</div>
                        <div className="text-xs text-slate-400">{getEnvironmentLabel(environmentType)}</div>
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )}

          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-4">
              <h4 className="font-bold">Location & Hours</h4>
              {placeLocation ? (
                <SmartMap
                  center={placeLocation}
                  markers={mapMarkers}
                  heightClass="h-72"
                  zoom={15}
                  showCenterMarker={false}
                />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
                  Location coordinates unavailable
                </div>
              )}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Clock size={16} className="shrink-0 text-slate-400" />
                  <span className={`font-bold ${openStatus === false ? 'text-danger' : 'text-secondary'}`}>
                    {openStatus === null ? 'Hours unverified' : openStatus ? 'Open Now' : 'Closed Now'}
                  </span>
                  {hoursText !== 'Hours unverified' && (
                    <span className="text-slate-500">• {hoursText}</span>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-sm">
                    <Umbrella size={16} className="shrink-0 text-slate-400" />
                    <span className="font-medium text-slate-600">{getEnvironmentLabel(environmentType)}</span>
                  </div>
                  {seatingDetails.map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-3 text-sm">
                      <Icon size={16} className="shrink-0 text-slate-400" />
                      <span className="font-medium text-slate-600">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button type="button" className="mt-4 w-full" disabled={!placeLocation} onClick={handleDirectionsClick}>
                Get Directions
              </Button>
            </CardBody>
          </Card>

          <Card className="border-none bg-zinc-950 text-white">
            <CardBody className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h4 className="text-lg font-bold">Smart Insights</h4>
              </div>
              <p className="text-sm text-white/60">
                Scores combine place aspects, Google rating, review volume, AI match, and your saved preferences.
              </p>
              <div className="flex items-center gap-4 border-y border-white/10 py-2">
                <div className="flex-1 text-center">
                  <div className="text-xl font-bold text-primary">{smartInsights.spaceScore}%</div>
                  <div className="text-[10px] uppercase text-white/40">Space Score</div>
                </div>
                <div className="flex-1 text-center">
                  <div className="text-xl font-bold text-secondary">{smartInsights.vibeScore}%</div>
                  <div className="text-[10px] uppercase text-white/40">Vibe Score</div>
                </div>
              </div>
              <div className="grid gap-2 text-xs text-white/50 sm:grid-cols-2">
                <span>Space: layout, quietness, wifi, match.</span>
                <span>Vibe: ambiance, rating, service, reviews.</span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-6">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-100 bg-surface shadow-premium">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-dark-bg">Share to Group</h3>
                <p className="mt-1 text-sm text-slate-500">Send this place link directly into a group chat.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-dark-bg"
                aria-label="Close share modal"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {shareError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-semibold text-danger">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" /> {shareError}
                </div>
              )}

              {isGroupsLoading ? (
                <div className="flex min-h-36 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
                  <Loader2 size={18} className="animate-spin text-primary" /> Loading groups
                </div>
              ) : groups.length === 0 ? (
                <div className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-500">
                  <Users size={24} className="text-slate-300" />
                  No groups available. Create or join a group first.
                </div>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {groups.map((group) => {
                    const groupId = group.id || group._id;
                    const isSharing = sharingGroupId === groupId;

                    return (
                      <button
                        key={groupId}
                        type="button"
                        onClick={() => handleShareToGroup(group)}
                        disabled={Boolean(sharingGroupId)}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-left transition hover:border-primary/30 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-dark-bg">{group.name}</span>
                          <span className="mt-1 block text-xs text-slate-500">
                            {group.memberCount ?? group.members?.length ?? 0} members
                          </span>
                        </span>
                        {isSharing ? (
                          <Loader2 size={18} className="shrink-0 animate-spin text-primary" />
                        ) : (
                          <Share2 size={18} className="shrink-0 text-slate-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaceDetail;
