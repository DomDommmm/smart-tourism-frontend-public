import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, Heart, Loader2, MapPin, RefreshCw, Star, Trash2 } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { apiRequest, setAuthSession } from '../../utils/api';
import {
  formatOperatingHours,
  formatTypeLabel,
  getOpenStatus,
  getPlaceTypes
} from '../../utils/place';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=800';

const getPlaceId = (place) => place?.id || place?._id || '';

const formatRating = (place) => {
  const rating = Number(place?.googleRating);
  return Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : 'N/A';
};

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingPlaceId, setRemovingPlaceId] = useState('');

  const loadFavorites = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await apiRequest('/users/favorites');
      setFavorites(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      setError(requestError.message || 'Could not load saved places.');
      setFavorites([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadFavorites, 0);
    return () => window.clearTimeout(timer);
  }, [loadFavorites]);

  const removeFavorite = async (placeId) => {
    if (!placeId || removingPlaceId) return;

    const previousFavorites = favorites;
    setRemovingPlaceId(placeId);
    setError('');
    setFavorites((current) => current.filter((place) => getPlaceId(place) !== placeId));

    try {
      const response = await apiRequest(`/users/favorites/${encodeURIComponent(placeId)}`, {
        method: 'DELETE'
      });
      if (response.data) setAuthSession({ user: response.data });
    } catch (requestError) {
      setFavorites(previousFavorites);
      setError(requestError.message || 'Could not remove saved place.');
    } finally {
      setRemovingPlaceId('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-dark-bg">Saved Places</h1>
        <p className="text-slate-500">Quick access to places you marked with the heart button.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-danger">
          <AlertCircle size={17} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardBody className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
            <Loader2 size={20} className="animate-spin text-primary" /> Loading saved places
          </CardBody>
        </Card>
      ) : favorites.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-100 bg-surface py-20 text-center">
          <Heart size={48} className="mx-auto text-slate-200 mb-4" />
          <h3 className="text-xl font-bold text-slate-400">No saved places yet</h3>
          <Link to="/dashboard">
            <Button variant="secondary" className="mt-4">Explore Places</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {favorites.map((place, index) => {
            const placeId = getPlaceId(place);
            const isOpen = getOpenStatus(place.operatingHours);
            const types = getPlaceTypes(place).slice(0, 2);

            return (
              <motion.div
                key={placeId || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <Card className="h-full overflow-hidden transition hover:border-primary/30 hover:shadow-lg">
                  <Link to={`/place/${placeId}`} className="block">
                    <div className="relative aspect-video overflow-hidden bg-slate-100">
                      <img
                        src={place.imageUrl || FALLBACK_IMAGE}
                        alt={place.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                        <Badge variant={isOpen === false ? 'danger' : 'secondary'}>
                          {isOpen === null ? 'Hours unverified' : isOpen ? 'Open' : 'Closed'}
                        </Badge>
                      </div>
                    </div>
                  </Link>
                  <CardBody className="space-y-4">
                    <div className="space-y-2">
                      <Link to={`/place/${placeId}`} className="block">
                        <h3 className="line-clamp-2 text-lg font-bold text-dark-bg transition-colors hover:text-primary">
                          {place.name}
                        </h3>
                      </Link>
                      <p className="flex items-start gap-1.5 text-sm text-slate-500">
                        <MapPin size={14} className="mt-0.5 shrink-0" />
                        <span className="line-clamp-2">{place.address || 'Address unavailable'}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {types.map((type) => (
                        <Badge key={type} variant="slate">{formatTypeLabel(type)}</Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="space-y-1 text-sm">
                        <span className="flex items-center gap-1 font-bold text-yellow-500">
                          <Star size={14} fill="currentColor" /> {formatRating(place)}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <Clock size={12} /> {formatOperatingHours(place.operatingHours)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFavorite(placeId)}
                        disabled={removingPlaceId === placeId}
                        className="rounded-lg p-2 text-slate-300 transition-colors hover:bg-red-50 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Remove ${place.name} from saved places`}
                        title="Remove saved place"
                      >
                        {removingPlaceId === placeId ? <RefreshCw size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      </button>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Favorites;
