import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Clock,
  AlertCircle,
  Heart,
  Loader2,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
// TypeCombobox replaced by inline filter panel
import { apiRequest, buildQueryString, getStoredUser } from '../../utils/api';
import { cn } from '../../utils/cn';
import { reverseGeocodeLocation } from '../../utils/location';
import {
  PLACE_TYPE_ENUM,
  PLACE_ATTRIBUTE_ENUM,
  formatOperatingHours,
  formatTypeLabel,
  getAspectScores,
  getEnvironmentLabel,
  getOpenStatus,
  getPlaceTypes
} from '../../utils/place';

const HCMC_FALLBACK_LOCATION = {
  lat: 10.762622,
  lng: 106.660172
};

const NEARBY_RADIUS_KM = 10;
const RECOMMENDATION_FETCH_LIMIT = 10;
const ITEMS_PER_PAGE = 12;
const INTENT_RESULT_LIMIT = 6;
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=800';

const formatDistance = (distanceKm) => {
  if (distanceKm === undefined || distanceKm === null) return 'Nearby';
  return distanceKm < 1 ? `${Math.round(distanceKm * 1000)}m` : `${distanceKm.toFixed(1)}km`;
};

const getDisplayTags = (place) => {
  const aspectScores = getAspectScores(place);
  const tags = [...getPlaceTypes(place), ...(place.attributes || []), ...(place.tags || [])];

  if (place.environmentType && place.environmentType !== 'unknown') {
    tags.push(getEnvironmentLabel(place.environmentType));
  }

  if (aspectScores.wifi >= 0.7) tags.push('Strong Wifi');
  if (aspectScores.quiet >= 0.7) tags.push('Quiet');

  return [...new Set(tags.filter(Boolean))]
    .map((tag) => ((PLACE_TYPE_ENUM.includes(tag) || PLACE_ATTRIBUTE_ENUM.includes(tag)) ? formatTypeLabel(tag) : tag))
    .slice(0, 4);
};

const getPaginationItems = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, currentPage]);

  if (currentPage > 1) pages.add(currentPage - 1);
  if (currentPage < totalPages) pages.add(currentPage + 1);
  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
  }

  const sortedPages = [...pages].sort((left, right) => left - right);
  const items = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];
    if (previousPage && page - previousPage > 1) {
      items.push(`ellipsis-${previousPage}-${page}`);
    }
    items.push(page);
  });

  return items;
};

const getPlaceId = (place) => place?.id || place?._id || '';

const getDisplayOpenStatus = (place) => {
  if (typeof place?.openNow === 'boolean') return place.openNow;
  return getOpenStatus(place?.operatingHours);
};

const DashboardMain = () => {
  const storedUser = getStoredUser();
  const [intentInput, setIntentInput] = useState('');
  const [submittedIntent, setSubmittedIntent] = useState('');
  const [searchRevision, setSearchRevision] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const filterPanelRef = useRef(null);
  const filterButtonRef = useRef(null);
  const [userLocation, setUserLocation] = useState(null);
  const [currentAddress, setCurrentAddress] = useState('');
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [placeView, setPlaceView] = useState('recommended');
  const [favoritePlaces, setFavoritePlaces] = useState([]);
  const [hasLoadedFavorites, setHasLoadedFavorites] = useState(false);
  const [isFavoritesLoading, setIsFavoritesLoading] = useState(false);
  const [favoritesError, setFavoritesError] = useState('');
  const [weatherMeta, setWeatherMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzingIntent, setIsAnalyzingIntent] = useState(false);
  const [aiVibes, setAiVibes] = useState(null);
  const [aiRequiredTypes, setAiRequiredTypes] = useState([]);
  const [aiRequiredAttributes, setAiRequiredAttributes] = useState([]);
  const [selectedAttributes, setSelectedAttributes] = useState([]);
  const [error, setError] = useState('');

  const setFallbackLocation = useCallback((message) => {
    setUserLocation(HCMC_FALLBACK_LOCATION);
    setLocationNotice(message);
    setCurrentPage(1);
  }, []);

  const requestLocation = useCallback(() => {
    setLocationNotice('');

    if (!navigator.geolocation) {
      setFallbackLocation('GPS unavailable. Using Ho Chi Minh City as the default location.');
      return;
    }

    const onSuccess = (position) => {
      setUserLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
      setLocationNotice('');
      setCurrentPage(1);
    };

    const onError = () => {
      setFallbackLocation('Location permission denied. Using Ho Chi Minh City as the default location.');
    };

    // Phase 1: Fast low-accuracy position (uses cached/WiFi — near instant)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onSuccess(position);
        // Phase 2: Upgrade to high accuracy in background
        navigator.geolocation.getCurrentPosition(onSuccess, () => {}, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        });
      },
      // If low-accuracy also fails, try high accuracy as last resort
      () => {
        navigator.geolocation.getCurrentPosition(onSuccess, onError, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000
        });
      },
      {
        enableHighAccuracy: false,
        timeout: 5000,
        maximumAge: 300000
      }
    );
  }, [setFallbackLocation]);

  useEffect(() => {
    const timer = window.setTimeout(requestLocation, 0);
    return () => window.clearTimeout(timer);
  }, [requestLocation]);

  useEffect(() => {
    if (!userLocation) {
      return undefined;
    }

    const controller = new AbortController();

    const loadAddress = async () => {
      setIsAddressLoading(true);

      try {
        const address = await reverseGeocodeLocation(userLocation, controller.signal);
        setCurrentAddress(address || 'Address unavailable');
      } catch (addressError) {
        if (addressError.name !== 'AbortError') {
          setCurrentAddress('Address unavailable');
        }
      } finally {
        setIsAddressLoading(false);
      }
    };

    loadAddress();
    return () => controller.abort();
  }, [userLocation]);

  useEffect(() => {
    if (!userLocation) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError('');

      try {
        const query = buildQueryString({
          lat: userLocation.lat,
          lng: userLocation.lng,
          radius: NEARBY_RADIUS_KM,
          limit: RECOMMENDATION_FETCH_LIMIT,
          intent: submittedIntent.trim() || 'coffee',
          type: selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
          attributes: selectedAttributes.length > 0 ? selectedAttributes.join(',') : undefined,
          ...(aiVibes || {})
        });
        const response = await apiRequest(`/recommend/places?${query}`, {
          signal: controller.signal
        });

        setRecommendations(response.data || []);
        setWeatherMeta(response.meta?.weather || null);
        setCurrentPage(1);
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Could not load recommendations');
          setRecommendations([]);
          setCurrentPage(1);
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [userLocation, submittedIntent, searchRevision, aiVibes, selectedTypes, selectedAttributes]);

  const loadFavoritePlaces = useCallback(async () => {
    setIsFavoritesLoading(true);
    setFavoritesError('');

    try {
      const response = await apiRequest('/users/favorites');
      setFavoritePlaces(Array.isArray(response.data) ? response.data : []);
      setHasLoadedFavorites(true);
    } catch (requestError) {
      setFavoritesError(requestError.message || 'Could not load saved places');
      setFavoritePlaces([]);
    } finally {
      setIsFavoritesLoading(false);
    }
  }, []);

  const handlePlaceViewChange = useCallback((nextView) => {
    setPlaceView(nextView);
    setCurrentPage(1);

    if (nextView === 'saved' && !hasLoadedFavorites && !isFavoritesLoading) {
      loadFavoritePlaces();
    }
  }, [hasLoadedFavorites, isFavoritesLoading, loadFavoritePlaces]);

  const handleIntentSubmit = async (event) => {
    event.preventDefault();
    const intent = intentInput.trim();
    
    if (!intent) {
      setSubmittedIntent('');
      setAiVibes(null);
      setAiRequiredTypes([]);
      setAiRequiredAttributes([]);
      setSearchRevision((current) => current + 1);
      setCurrentPage(1);
      return;
    }

    setIsAnalyzingIntent(true);
    setIsLoading(true);
    setRecommendations([]);
    setSelectedTypes(prev => prev.filter(t => !aiRequiredTypes.includes(t)));
    setSelectedAttributes(prev => prev.filter(a => !aiRequiredAttributes.includes(a)));
    setAiRequiredTypes([]);
    setAiRequiredAttributes([]);

    try {
      const response = await apiRequest('/recommend/analyze-intent', {
        method: 'POST',
        body: { prompt: intent }
      });
      
      if (response && response.data) {
        setAiVibes(response.data.vibe);
        const types = response.data.requiredTypes || [];
        const attributes = response.data.requiredAttributes || [];
        
        if (types.length > 0) {
          setAiRequiredTypes(types);
          setSelectedTypes((prev) => [...new Set([...prev, ...types])]);
        }
        if (attributes.length > 0) {
          setAiRequiredAttributes(attributes);
          setSelectedAttributes((prev) => [...new Set([...prev, ...attributes])]);
        }
      }
    } catch (err) {
      console.error('Failed to analyze intent:', err);
      setAiVibes(null);
    } finally {
      setIsAnalyzingIntent(false);
      setSubmittedIntent(intent);
      setSearchRevision((current) => current + 1);
      setCurrentPage(1);
    }
  };

  const handleSelectedTypesChange = (nextSelectedTypes) => {
    setSelectedTypes(nextSelectedTypes);
    setCurrentPage(1);
  };

  const toggleTypeFilter = (type) => {
    if (selectedTypes.includes(type)) {
      setSelectedTypes(selectedTypes.filter((t) => t !== type));
    } else {
      setSelectedTypes([...selectedTypes, type]);
    }
    setCurrentPage(1);
  };

  const handleSelectedAttributesChange = (nextSelectedAttributes) => {
    setSelectedAttributes(nextSelectedAttributes);
    setCurrentPage(1);
  };

  const toggleAttributeFilter = (attribute) => {
    if (selectedAttributes.includes(attribute)) {
      setSelectedAttributes(selectedAttributes.filter((a) => a !== attribute));
    } else {
      setSelectedAttributes([...selectedAttributes, attribute]);
    }
    setCurrentPage(1);
  };

  // Close filter panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showFilterPanel &&
        filterPanelRef.current &&
        !filterPanelRef.current.contains(event.target) &&
        filterButtonRef.current &&
        !filterButtonRef.current.contains(event.target)
      ) {
        setShowFilterPanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilterPanel]);

  const filteredRecommendations = useMemo(() => {
    return recommendations.filter((place) => {
      if (selectedTypes.length > 0) {
        const placeTypes = getPlaceTypes(place);
        if (!selectedTypes.every((type) => placeTypes.includes(type))) return false;
      }

      return true;
    });
  }, [recommendations, selectedTypes]);

  const totalPages = Math.max(1, Math.ceil(filteredRecommendations.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedRecommendations = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredRecommendations.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredRecommendations, safeCurrentPage]);
  const paginationItems = useMemo(
    () => getPaginationItems(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  const hasActiveSearch = submittedIntent.trim().length > 0;

  const displayedRecommendations = useMemo(() => {
    if (hasActiveSearch) {
      // Sort: place có AI Match Score (score) cao nhất lên đầu
      const sorted = [...filteredRecommendations].sort((a, b) => (b.score || 0) - (a.score || 0));
      return sorted.slice(0, INTENT_RESULT_LIMIT);
    }
    return paginatedRecommendations;
  }, [hasActiveSearch, filteredRecommendations, paginatedRecommendations]);

  const topRatedIndex = hasActiveSearch && displayedRecommendations.length > 0 ? 0 : -1;
  const isShowingSavedPlaces = placeView === 'saved';
  const displayedPlaces = isShowingSavedPlaces ? favoritePlaces : displayedRecommendations;
  const listError = isShowingSavedPlaces ? favoritesError : error;
  const listLoading = isShowingSavedPlaces ? isFavoritesLoading : (isLoading || isAnalyzingIntent);
  const emptyList = isShowingSavedPlaces ? favoritePlaces.length === 0 : filteredRecommendations.length === 0;

  const greetingText = weatherMeta?.isFallback
    ? 'Recommendations are using fallback weather context and your current intent.'
    : 'Recommendations are ranked by nearby places, weather context, and your intent.';

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-3xl font-bold text-dark-bg">Hello, {storedUser?.name || 'Explorer'}</h1>
          <p className="text-slate-500">{greetingText}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {locationNotice && (
            <Badge variant="warning" className="flex items-center gap-1 normal-case tracking-normal">
              <AlertCircle size={12} /> {locationNotice}
            </Badge>
          )}
          {userLocation && (
            <Badge variant="slate" className="flex items-center gap-1 normal-case tracking-normal">
              <MapPin size={12} /> {isAddressLoading ? 'Resolving address...' : currentAddress || 'Address unavailable'}
            </Badge>
          )}
          <Button variant="secondary" size="sm" className="bg-surface" onClick={requestLocation}>
            <RefreshCw size={16} /> Refresh GPS
          </Button>
        </div>
      </div>

      <Card className="overflow-visible relative z-10">
        <CardBody className="space-y-4">
          <form onSubmit={handleIntentSubmit}>
            <label className="block space-y-2">
              <span className="text-sm font-bold text-slate-600">Search places</span>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    value={intentInput}
                    onChange={(event) => setIntentInput(event.target.value)}
                    placeholder="Find a quiet cafe with strong wifi nearby..."
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-12 text-sm outline-none transition-all focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10"
                  />
                  <button
                  type="submit"
                  disabled={isAnalyzingIntent}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-surface hover:text-primary disabled:opacity-50"
                  aria-label="Search intent"
                >
                  {isAnalyzingIntent ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                </button>
                </div>
                <button
                  ref={filterButtonRef}
                  type="button"
                  onClick={() => setShowFilterPanel((prev) => !prev)}
                  className={cn(
                    'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all',
                    showFilterPanel
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-primary hover:text-primary'
                  )}
                  aria-label="Filter place types"
                >
                  <SlidersHorizontal size={18} />
                  {(selectedTypes.length + selectedAttributes.length) > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                      {selectedTypes.length + selectedAttributes.length}
                    </span>
                  )}
                </button>
              </div>
            </label>
          </form>

          {/* Filter panel dropdown */}
          {showFilterPanel && (
            <motion.div
              ref={filterPanelRef}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="relative mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Place Types</span>
                {selectedTypes.filter(t => !aiRequiredTypes.includes(t)).length > 0 && (
                  <button
                    type="button"
                    className="text-xs font-bold text-primary transition-colors hover:text-primary/80"
                    onClick={() => handleSelectedTypesChange([...aiRequiredTypes])}
                  >
                    Clear choices (keep AI tags)
                  </button>
                )}
              </div>
              <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {PLACE_TYPE_ENUM.map((type) => {
                  const isSelected = selectedTypes.includes(type);
                  const isLocked = aiRequiredTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={isLocked}
                      onClick={() => toggleTypeFilter(type)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-all',
                        isSelected
                          ? 'bg-primary/10 text-primary ring-1 ring-primary/30'
                          : 'bg-surface text-slate-600 hover:bg-surface hover:text-primary',
                        isLocked && 'opacity-60 cursor-not-allowed bg-slate-200 text-slate-600 ring-0'
                      )}
                    >
                      <span className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all text-[10px]',
                        isSelected
                          ? 'border-primary bg-primary text-white'
                          : 'border-slate-300 bg-surface'
                      )}>
                        {isSelected && '✓'}
                      </span>
                      {formatTypeLabel(type)}
                    </button>
                  );
                })}
              </div>

              <div className="relative mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Amenities & Experience</span>
                {selectedAttributes.filter(a => !aiRequiredAttributes.includes(a)).length > 0 && (
                  <button
                    type="button"
                    className="text-xs font-bold text-primary transition-colors hover:text-primary/80"
                    onClick={() => handleSelectedAttributesChange([...aiRequiredAttributes])}
                  >
                    Clear choices (keep AI tags)
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {PLACE_ATTRIBUTE_ENUM.map((attribute) => {
                  const isSelected = selectedAttributes.includes(attribute);
                  const isLocked = aiRequiredAttributes.includes(attribute);
                  return (
                    <button
                      key={attribute}
                      type="button"
                      disabled={isLocked}
                      onClick={() => toggleAttributeFilter(attribute)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-all',
                        isSelected
                          ? 'bg-primary/10 text-primary ring-1 ring-primary/30'
                          : 'bg-surface text-slate-600 hover:bg-surface hover:text-primary',
                        isLocked && 'opacity-60 cursor-not-allowed bg-slate-200 text-slate-600 ring-0'
                      )}
                    >
                      <span className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all text-[10px]',
                        isSelected
                          ? 'border-primary bg-primary text-white'
                          : 'border-slate-300 bg-surface'
                      )}>
                        {isSelected && <X size={10} className="stroke-[3]" />}
                      </span>
                      {formatTypeLabel(attribute)}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </CardBody>
      </Card>

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-xl font-bold">
              {isShowingSavedPlaces ? 'Saved Places' : hasActiveSearch ? 'Recommendations' : 'Top Smart Picks'}
            </h3>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              {[
                { key: 'recommended', label: 'Top Smart Picks', icon: Star },
                { key: 'saved', label: 'Saved Places', icon: Heart }
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePlaceViewChange(key)}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition-all',
                    placeView === key
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-slate-500 hover:text-dark-bg'
                  )}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          {!isShowingSavedPlaces && hasActiveSearch && (
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-xs font-bold text-slate-500 transition-colors hover:border-primary hover:text-primary"
              onClick={() => {
                setIntentInput('');
                setSubmittedIntent('');
                setSearchRevision((c) => c + 1);
                setCurrentPage(1);
              }}
            >
              <X size={14} /> Clear search
            </button>
          )}
          {isShowingSavedPlaces && (
            <Button variant="secondary" size="sm" className="bg-surface" onClick={loadFavoritePlaces} disabled={isFavoritesLoading}>
              <RefreshCw size={16} className={isFavoritesLoading ? 'animate-spin' : ''} /> Refresh saved
            </Button>
          )}
        </div>

        {listError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-danger">
            <AlertCircle size={16} /> {listError}
          </div>
        )}

        {listLoading ? (
          <Card>
            <CardBody className="flex min-h-64 flex-col items-center justify-center gap-4 text-slate-500">
              <Loader2 size={40} className="animate-spin text-primary" />
              <span className="font-bold text-lg">
                {isShowingSavedPlaces
                  ? 'Loading saved places...'
                  : isAnalyzingIntent ? 'AI is analyzing your intent...' : 'Searching database for best matches...'}
              </span>
            </CardBody>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {displayedPlaces.map((place, index) => {
              const placeId = getPlaceId(place);
              const openNow = getDisplayOpenStatus(place);
              const isClosed = openNow === false;
              const isTopRated = !isShowingSavedPlaces && hasActiveSearch && index === topRatedIndex;
              return (
                <motion.div
                  key={placeId || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                  className={isTopRated ? 'relative' : ''}
                >
                  {isTopRated && (
                    <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                        <Star size={12} fill="currentColor" /> Top Pick
                      </span>
                    </div>
                  )}
                  <Link
                    to={`/place/${placeId}`}
                    state={isShowingSavedPlaces ? undefined : { matchPercent: place.matchPercent ?? Math.round((place.score || 0) * 10) }}
                  >
                    <Card className={cn(
                      'cursor-pointer transition-all group hover:border-primary/30',
                      isClosed && 'border-red-200 bg-red-50/30',
                      isTopRated && 'border-2 border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.35)] scale-[1.02]'
                    )}>
                      <div className="flex flex-col md:flex-row">
                        <div className="relative aspect-video overflow-hidden md:w-72 md:shrink-0 lg:w-80">
                          <img
                            src={place.imageUrl || FALLBACK_IMAGE}
                            alt={place.name}
                            referrerPolicy="no-referrer"
                            className={`aspect-video h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${isClosed ? 'grayscale opacity-75' : ''}`}
                          />
                          <div className="absolute left-4 top-4">
                            {isTopRated ? (
                              <Badge variant="primary" className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white border-0">
                                ⭐ Highest rated
                              </Badge>
                            ) : isShowingSavedPlaces ? (
                              <Badge variant="secondary" className="bg-surface/90 text-secondary backdrop-blur-sm dark:bg-surface/10">
                                Saved Place
                              </Badge>
                            ) : (
                              <Badge variant="primary" className="bg-surface/90 text-primary backdrop-blur-sm dark:bg-surface/10 dark:text-slate-300">
                                {place.matchPercent || Math.round((place.score || 0) * 10)}% Match
                              </Badge>
                            )}
                          </div>
                          <div className="absolute right-4 top-4 flex items-center gap-1 rounded-xl bg-surface/90 p-2 text-sm font-bold text-yellow-500 shadow-sm backdrop-blur-sm dark:bg-surface/10">
                            <Star size={14} fill="currentColor" /> {place.googleRating?.toFixed?.(1) || place.googleRating}
                          </div>
                        </div>

                        <CardBody className="flex flex-1 flex-col justify-between space-y-3">
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <h4 className="text-lg font-bold leading-tight">{place.name}</h4>
                              <div className={`flex shrink-0 items-center gap-1 text-xs font-bold ${openNow === null ? 'text-slate-400' : openNow ? 'text-secondary' : 'text-danger'}`}>
                                <div className={`h-2 w-2 rounded-full ${openNow === null ? 'bg-slate-300' : openNow ? 'bg-secondary' : 'bg-danger'}`} />
                                {openNow === null ? 'Hours unverified' : openNow ? 'Open' : 'Closed'}
                              </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-400">
                              <span className="flex items-center gap-1"><MapPin size={14} /> {formatDistance(place.location?.distanceKm)}</span>
                              <span className="flex items-center gap-1"><Clock size={14} /> {formatOperatingHours(place.operatingHours)}</span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {getDisplayTags(place).map((tag) => (
                                <Badge key={tag} variant="slate">{tag}</Badge>
                              ))}
                            </div>
                            <p className="mt-3 text-sm text-slate-500">{place.description}</p>
                          </div>

                          {place.reasons?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                              {place.reasons.slice(0, 2).map((reason) => (
                                <Badge key={reason} variant={openNow === false ? 'warning' : 'primary'} className="w-fit normal-case tracking-normal">
                                  {reason}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </CardBody>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}

        {!isShowingSavedPlaces && !isLoading && !hasActiveSearch && filteredRecommendations.length > ITEMS_PER_PAGE && (
          <nav className="flex flex-wrap items-center justify-center gap-2" aria-label="Dashboard recommendations pagination">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={safeCurrentPage === 1}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            {paginationItems.map((item) => (
              typeof item === 'number' ? (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCurrentPage(item)}
                  className={cn(
                    'h-10 min-w-10 rounded-lg border px-3 text-sm font-bold transition-colors',
                    item === safeCurrentPage
                      ? 'border-primary bg-primary text-white'
                      : 'border-slate-200 bg-surface text-slate-600 hover:bg-slate-50'
                  )}
                >
                  {item}
                </button>
              ) : (
                <span key={item} className="px-1 text-sm font-bold text-slate-400">...</span>
              )
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={safeCurrentPage === totalPages}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </nav>
        )}

        {!listLoading && emptyList && !listError && (
          <Card>
            <CardBody className="flex min-h-52 flex-col items-center justify-center gap-3 text-center text-slate-500">
              {isShowingSavedPlaces ? <Heart className="text-primary" size={40} /> : <MapPin className="text-primary" size={40} />}
              <h4 className="font-bold text-dark-bg">
                {isShowingSavedPlaces ? 'No saved places yet' : 'No nearby places found'}
              </h4>
              <p className="max-w-sm text-sm">
                {isShowingSavedPlaces
                  ? 'Tap the heart on a place detail page to save it here.'
                  : 'Try refreshing GPS, editing the intent, or clearing selected types.'}
              </p>
            </CardBody>
          </Card>
        )}
      </div>

      {/*<Card>
        <div className="flex items-center justify-between border-b border-slate-50 p-6">
          <div>
            <h3 className="text-xl font-bold">Interactive Nearby View</h3>
            <p className="text-sm text-slate-500">{NEARBY_RADIUS_KM}km radius around your current GPS point</p>
          </div>
          <Button variant="secondary" size="sm" onClick={requestLocation}>Update</Button>
        </div>
        <div className="p-4">
          <SmartMap
            center={userLocation}
            markers={mapMarkers}
            radiusKm={NEARBY_RADIUS_KM}
            heightClass="h-[420px]"
            zoom={12}
          />
        </div>
      </Card>
      */}
    </div>
  );
};

export default DashboardMain;
