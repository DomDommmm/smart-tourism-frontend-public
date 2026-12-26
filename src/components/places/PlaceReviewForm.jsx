import { useState } from 'react';
import { Star, Send, Loader2 } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import Button from '../ui/Button';
import { Card, CardBody } from '../ui/Card';

const PlaceReviewForm = ({ placeId, onReviewAdded }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setError('Review comment cannot be empty.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await apiRequest(`/recommend/places/${placeId}/reviews`, {
        method: 'POST',
        body: {
          rating,
          comment: comment.trim(),
        },
      });

      if (response?.success) {
        setSuccess(true);
        setComment('');
        // Notify parent to append the new review dynamically
        if (onReviewAdded && response.data?.review) {
          onReviewAdded(response.data.review);
        }
      }
    } catch (err) {
      setError(err.message || 'An error occurred while submitting your review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mt-8 border border-slate-100 shadow-md transition-all duration-300 hover:shadow-lg">
      <CardBody className="space-y-6 p-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Your Review</h3>
          <p className="text-xs text-slate-400 mt-1">
            Share your experience about this place with other travelers
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Star Rating Selector */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-600 block">Rating</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const isHighlighted = hoverRating ? star <= hoverRating : star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform duration-150 hover:scale-125 focus:outline-none"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      size={28}
                      className={`transition-colors duration-200 ${
                        isHighlighted
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 fill-transparent'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-sm font-semibold text-slate-500">
                {rating} / 5
              </span>
            </div>
          </div>

          {/* Comment input */}
          <div className="space-y-2">
            <label htmlFor="review-comment" className="text-sm font-bold text-slate-600 block">
              Comment
            </label>
            <textarea
              id="review-comment"
              rows={4}
              placeholder="How is the space? How is the service?..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 p-4 text-sm text-slate-700 outline-none transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/10"
              disabled={loading}
            />
          </div>

          {/* Feedback states */}
          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-xs font-semibold text-red-600 border border-red-100">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-600 border border-emerald-100">
              Review submitted successfully! Thank you for your feedback.
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={loading}
              className="gap-2 px-5 py-2.5 bg-primary text-white hover:bg-primary/95 transition-all flex items-center justify-center font-semibold rounded-xl text-sm"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Submit Review
                </>
              )}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
};

export default PlaceReviewForm;
