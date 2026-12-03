import React, { useState, useEffect, useCallback } from "react";
import {
  Star,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle,
  AlertTriangle,
  Clock,
  Send,
  RefreshCw,
} from "lucide-react";
import api from "../../lib/api";

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const formatTime = (seconds) => {
  if (seconds <= 0) return "00:00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const getTimerColor = (seconds) => {
  if (seconds <= 0) return "#9E9E9E";
  if (seconds < 300) return "#F44336"; // < 5 min
  if (seconds < 3600) return "#FF9800"; // < 1 hour
  return "#2196F3";
};

// ─── STAR RATING COMPONENT ───────────────────────────────────────────────────
const StarRating = ({ rating, size = 15 }) => (
  <div className="flex items-center gap-[2px]">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star
        key={i}
        size={size}
        strokeWidth={1.8}
        className={
          i <= rating
            ? "fill-[#FFB800] text-[#FFB800]"
            : "fill-transparent text-[#D7DCE2]"
        }
      />
    ))}
    <span className="ml-2 text-[11px] text-[#667085]">
      ({rating} star{rating > 1 ? "s" : ""})
    </span>
  </div>
);

// ─── COUNTDOWN TIMER ─────────────────────────────────────────────────────────
const CountdownTimer = ({ initialSeconds }) => {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return;
    const interval = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, [seconds]);

  const color = getTimerColor(seconds);

  return (
    <div className="flex items-center gap-1" style={{ color }}>
      <Clock size={13} />
      <span className="text-xs font-medium">{formatTime(seconds)}</span>
    </div>
  );
};

// ─── REVIEW CARD ─────────────────────────────────────────────────────────────
const ReviewCard = ({ review, onRespond }) => {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.comment && review.comment.length > 120;

  const isResponded = review.status === "responded";
  const isExpired = review.status === "expired";
  const isActive = review.status === "active";

  return (
    <div className="relative rounded-[10px] border border-[#E6EAF0] bg-white px-5 py-5 shadow-[0_1px_3px_rgba(16,24,40,0.08)]">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-[#F2F4F7] px-3 py-1 text-[13px] font-bold text-[#1D2939]">
            Order: {review.orderNumber}
          </span>

          <span className="text-[13px] font-medium text-[#98A2B3]">|</span>

          <span className="text-[13px] text-[#667085]">
            {review.orderDate}
          </span>
        </div>

        {isResponded && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#47B65C] px-3 py-1 text-[11px] font-bold text-white">
            <CheckCircle size={12} />
            Responded
          </span>
        )}

        {isExpired && (
          <span className="rounded-full bg-[#9E9E9E] px-3 py-1 text-[11px] font-bold text-white">
            Expired
          </span>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between">
        <div>
          <p className="text-[15px] font-bold text-[#101828]">
            {review.price}
          </p>

          <p className="mt-4 text-[13px] text-[#98A2B3]">
            {review.hashedPhone}
          </p>
        </div>

        <div className="pt-6">
          <StarRating rating={review.starRating} />
        </div>
      </div>

      <p className="mt-4 max-w-[680px] text-[14px] leading-6 text-[#1D2939]">
        &quot;
        {expanded || !isLong
          ? review.comment
          : review.comment.slice(0, 120) + "..."}
        &quot;
      </p>

      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-1 text-[12px] font-medium text-[#2196F3] hover:underline"
        >
          {expanded ? "Collapse" : "Expand"}
        </button>
      )}

      <p className="mt-5 text-[12px] text-[#98A2B3]">
        Reviewed: {review.reviewedAt}
      </p>

      {isResponded && review.response && (
        <div className="mt-4">
          <p className="text-[12px] text-[#47B65C]">
            Responded: {review.respondedAt}
          </p>

          <div className="mt-4 rounded-[8px] border border-[#D0D5DD] bg-[#FCFCFD] px-4 py-3">
            <p className="text-[12px] font-medium text-[#667085]">
              Your response:
            </p>

            <p className="mt-1 text-[14px] italic leading-6 text-[#667085]">
              &quot;{review.response}&quot;
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#47B65C]" />
              <span className="text-[11px] text-[#667085]">Sent via WhatsApp</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between">
        <div>
          {isActive && review.remainingSeconds > 0 && (
            <CountdownTimer initialSeconds={review.remainingSeconds} />
          )}
        </div>

        {isActive && (
          <button
            onClick={() => onRespond(review)}
            className="h-10 rounded-[7px] bg-[#9E9E9E] px-6 text-[13px] font-bold text-white transition hover:bg-[#7E7E7E]"
          >
            Respond
          </button>
        )}

        {isExpired && (
          <button
            disabled
            className="h-10 cursor-not-allowed rounded-[7px] bg-[#9E9E9E] px-6 text-[13px] font-bold text-white"
          >
            Respond
          </button>
        )}

        {isResponded && (
          <button className="inline-flex h-10 items-center gap-2 rounded-[7px] bg-[#47B65C] px-5 text-[13px] font-bold text-white">
            <CheckCircle size={14} />
            Responded
            <ChevronDown size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

// ─── COMPOSER MODAL ──────────────────────────────────────────────────────────
const ComposerModal = ({ review, onClose, onSend, sending }) => {
  const [text, setText] = useState("");
  const maxChars = 1000;
  const canSend = text.trim().length > 0 && !sending;

  if (!review) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#1C2833]">Respond to Review</h3>
          <button onClick={onClose} className="text-[#909497] hover:text-[#1C2833]">
            <X size={20} />
          </button>
        </div>

        {/* Review context */}
        <div className="mt-4 rounded-lg bg-[#F5F7FA] p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1C2833]">
              Order: {review.orderNumber}
            </span>
            <StarRating rating={review.starRating} size={14} />
          </div>
          <p className="mt-2 text-sm italic text-[#566573]">&ldquo;{review.comment}&rdquo;</p>
          <p className="mt-1 text-[11px] text-[#909497]">{review.hashedPhone} • {review.reviewedAt}</p>
        </div>

        {/* Textarea */}
        <div className="mt-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, maxChars))}
            rows={5}
            placeholder="Write your response to the customer..."
            className="w-full resize-none rounded-lg border border-gray-200 p-3 text-sm text-[#1C2833] outline-none placeholder:text-[#909497] focus:border-[#2196F3]"
          />
          <div className="mt-1 flex justify-end">
            <span className={`text-xs ${text.length >= maxChars ? "text-[#F44336]" : "text-[#909497]"}`}>
              {text.length} / {maxChars}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#566573] hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onSend(text)}
            disabled={!canSend}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2196F3] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#1976D2] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={14} /> {sending ? "Sending..." : "Send Response"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────
const ReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("Newest First");
  const [starFilter, setStarFilter] = useState([]);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [composerReview, setComposerReview] = useState(null);
  const [sending, setSending] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const perPage = 4;

  // Fetch reviews from API
  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/api/reviews/my");
      if (res.data && res.data.success) {
        setReviews(res.data.data || []);
        setLastUpdated(new Date());
      } else {
        setError(res.data?.message || "Failed to load reviews.");
      }
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
      if (err.response?.status === 403) {
        setError("No franchise associated with your account.");
      } else {
        setError("Failed to load reviews. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(fetchReviews, 60000);
    return () => clearInterval(interval);
  }, [fetchReviews]);

  // Send response handler
  const handleSendResponse = async (text) => {
    if (!composerReview) return;
    setSending(true);
    try {
      const res = await api.post(`/api/reviews/${composerReview.id}/reply`, {
        response: text,
      });
      if (res.data && res.data.success) {
        // Update the review in local state
        setReviews((prev) =>
          prev.map((r) =>
            r.id === composerReview.id
              ? {
                  ...r,
                  status: "responded",
                  response: text,
                  respondedAt: res.data.respondedAt,
                  remainingSeconds: 0,
                }
              : r
          )
        );
        setToasts((prev) => [
          ...prev,
          {
            id: Date.now(),
            message: `Response sent for Order ${composerReview.orderNumber}`,
            type: "success",
          },
        ]);
        setComposerReview(null);
      } else {
        setToasts((prev) => [
          ...prev,
          {
            id: Date.now(),
            message: res.data?.message || "Failed to send response.",
            type: "error",
          },
        ]);
      }
    } catch (err) {
      console.error("Failed to send response:", err);
      setToasts((prev) => [
        ...prev,
        {
          id: Date.now(),
          message: err.response?.data?.message || "Failed to send response. Please try again.",
          type: "error",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  // Filter logic
  const filtered = reviews.filter((r) => {
    if (filter === "Pending" && r.status !== "active") return false;
    if (filter === "Responded" && r.status !== "responded") return false;
    if (filter === "Expired" && r.status !== "expired") return false;
    if (pendingOnly && r.status !== "active") return false;
    if (starFilter.length > 0 && !starFilter.includes(r.starRating)) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortOrder === "Newest First") return b.id - a.id;
    if (sortOrder === "Oldest First") return a.id - b.id;
    if (sortOrder === "Highest Rating") return b.starRating - a.starRating;
    if (sortOrder === "Lowest Rating") return a.starRating - b.starRating;
    if (sortOrder === "Least Time Left") {
      const aTime = a.status === "active" ? a.remainingSeconds : Number.MAX_SAFE_INTEGER;
      const bTime = b.status === "active" ? b.remainingSeconds : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    }
    return 0;
  });

  const totalPages = Math.ceil(sorted.length / perPage);
  const paginated = sorted.slice((currentPage - 1) * perPage, currentPage * perPage);

  const toggleStar = (star) => {
    setStarFilter((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
    );
    setCurrentPage(1);
  };

  const dismissToast = (id) => setToasts((t) => t.filter((toast) => toast.id !== id));

  // Auto-dismiss toasts after 5 seconds
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [toasts]);

  return (
    <div className="relative min-h-screen bg-[#F5F7FA]">
      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed right-4 top-4 z-40 flex flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-2 rounded-lg border px-4 py-3 shadow-md ${
                toast.type === "success"
                  ? "border-green-100 bg-white"
                  : "border-orange-100 bg-white"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle size={16} className="mt-0.5 text-[#47B65C]" />
              ) : (
                <AlertTriangle size={16} className="mt-0.5 text-[#FF9800]" />
              )}
              <p className="text-xs text-[#1C2833]">{toast.message}</p>
              <button onClick={() => dismissToast(toast.id)} className="ml-2 text-[#909497] hover:text-[#1C2833]">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Page Content */}
      <div className="mx-auto max-w-4xl px-4 py-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#1C2833]">Reviews</h1>
            <p className="mt-1 text-sm text-[#566573]">
              View and respond to customer reviews from WhatsApp
            </p>
          </div>
          <button
            onClick={fetchReviews}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-[#566573] hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Loading State */}
        {loading && reviews.length === 0 && (
          <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
            <RefreshCw size={32} className="animate-spin text-[#2196F3]" />
            <p className="mt-4 text-[14px] text-[#98A2B3]">Loading reviews...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
            <AlertTriangle size={32} className="text-[#FF9800]" />
            <p className="mt-4 text-[14px] text-[#667085]">{error}</p>
            <button
              onClick={fetchReviews}
              className="mt-4 text-[14px] font-medium text-[#2196F3] hover:underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <>
            {/* Filter Bar */}
            <div className="mb-6 border-b border-[#D0D5DD] pb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-10 w-[120px] rounded-[6px] border border-[#D0D5DD] bg-white px-4 text-[14px] text-[#344054] outline-none focus:border-[#2196F3]"
                  >
                    <option>All</option>
                    <option>Pending</option>
                    <option>Responded</option>
                    <option>Expired</option>
                  </select>

                  <select
                    value={sortOrder}
                    onChange={(e) => {
                      setSortOrder(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-10 w-[150px] rounded-[6px] border border-[#D0D5DD] bg-white px-4 text-[14px] text-[#344054] outline-none focus:border-[#2196F3]"
                  >
                    <option>Newest First</option>
                    <option>Oldest First</option>
                    <option>Highest Rating</option>
                    <option>Lowest Rating</option>
                    <option>Least Time Left</option>
                  </select>

                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => toggleStar(s)}
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                          starFilter.includes(s)
                            ? "bg-[#FFE8A3] ring-2 ring-[#FFB800]"
                            : "bg-[#FFF3CD] hover:bg-[#FFE8A3]"
                        }`}
                      >
                        <Star
                          size={17}
                          className="fill-[#FFB800] text-[#FFB800]"
                          strokeWidth={1.8}
                        />
                      </button>
                    ))}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#98A2B3]">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingOnly((prev) => !prev);
                        setCurrentPage(1);
                      }}
                      className={`relative h-5 w-10 rounded-full transition ${
                        pendingOnly ? "bg-[#2196F3]" : "bg-[#E4E7EC]"
                      }`}
                    >
                      <span
                        className={`absolute top-[2px] h-4 w-4 rounded-full bg-white shadow transition ${
                          pendingOnly ? "left-[22px]" : "left-[2px]"
                        }`}
                      />
                    </button>
                    Pending only
                  </label>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#98A2B3]">
                  <span className="text-[13px]">↻</span>
                  <span>
                    {lastUpdated
                      ? `Updated ${lastUpdated.toLocaleTimeString()}`
                      : "Updated just now"}
                  </span>
                </div>
              </div>
            </div>

            {/* Review Cards */}
            <div className="space-y-4">
              {paginated.length === 0 && (
                <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F2F4F7]">
                    <div className="flex h-8 w-8 items-center justify-center rounded-[6px] border-2 border-[#98A2B3] text-[#98A2B3]">
                      <span className="text-xl leading-none">□</span>
                    </div>
                  </div>

                  <h3 className="text-[17px] font-bold text-[#101828]">
                    {reviews.length === 0
                      ? "No reviews yet"
                      : "No reviews match the selected filters"}
                  </h3>

                  <p className="mt-3 text-[14px] text-[#98A2B3]">
                    {reviews.length === 0
                      ? "Customer reviews will appear here after they rate their orders."
                      : "Try adjusting your filter criteria to see more results."}
                  </p>

                  {reviews.length > 0 && (
                    <button
                      onClick={() => {
                        setFilter("All");
                        setSortOrder("Newest First");
                        setStarFilter([]);
                        setPendingOnly(false);
                        setCurrentPage(1);
                      }}
                      className="mt-5 text-[14px] font-medium text-[#2196F3] hover:underline"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              )}
              {paginated.map((review) => (
                <ReviewCard key={review.id} review={review} onRespond={setComposerReview} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-[#566573] hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-8 w-8 rounded-lg text-xs font-medium transition ${
                      currentPage === page
                        ? "bg-[#2196F3] text-white"
                        : "border border-gray-200 text-[#566573] hover:bg-gray-50"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-[#566573] hover:bg-gray-50 disabled:opacity-40"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Composer Modal */}
      {composerReview && (
        <ComposerModal
          review={composerReview}
          onClose={() => setComposerReview(null)}
          onSend={handleSendResponse}
          sending={sending}
        />
      )}
    </div>
  );
};

export default ReviewsPage;
