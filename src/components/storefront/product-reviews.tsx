"use client";

import { useEffect, useState } from "react";
import { LogIn, MessageSquare, Star } from "lucide-react";
import type { ProductReviews as ReviewData } from "@/features/storefront/reviews";
import { useCustomer } from "./customer-login";
import styles from "./product-detail.module.css";

export function useProductReviews(productId: string) {
  const { user } = useCustomer();
  const [result, setResult] = useState<{ data: ReviewData | null; error: string; owner?: string }>({ data: null, error: "" });
  const owner = user?.id || "guest";
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/products/${productId}/reviews?page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
        setResult({ data, error: "", owner });
      })
      .catch(error => { if (!controller.signal.aborted) setResult({ data: null, error: error.message || "Unable to load reviews.", owner }); });
    return () => controller.abort();
  }, [productId, owner, page, version]);
  return { data: result.owner === owner ? result.data : null, error: result.owner === owner ? result.error : "", page, setPage, reload: () => { setPage(1); setVersion(value => value + 1); } };
}

export function RatingStars({ rating }: { rating: number }) {
  return <span className={styles.stars} aria-label={`${rating.toFixed(1)} out of 5 stars`}>{[1, 2, 3, 4, 5].map(star => <Star key={star} size={19} fill={star <= Math.round(rating) ? "currentColor" : "none"} aria-hidden="true" />)}</span>;
}

function ReviewForm({ productId, ownReview, onSaved }: { productId: string; ownReview: ReviewData["ownReview"]; onSaved: () => void }) {
  const { user, openLogin } = useCustomer();
  const [rating, setRating] = useState(ownReview?.rating || 0);
  const [body, setBody] = useState(ownReview?.body || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (!user) return <div className={styles.loginPrompt}><span className={styles.reviewIcon}><MessageSquare /></span><div><h3>Share your experience</h3><p>Log in to rate this product and write a review.</p></div><button className={styles.darkButton} onClick={openLogin}><LogIn size={18} /> Log in to review</button></div>;
  if (ownReview && ownReview.status !== "APPROVED") return <p className={styles.notice}>Your review is being moderated. It will appear here if approved.</p>;
  return <form className={styles.reviewForm} onSubmit={async event => {
    event.preventDefault();
    if (busy) return;
    setError(""); setSaved(false);
    if (!rating || body.trim().length < 10) { setError("Choose a star rating and write at least 10 characters."); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/products/${productId}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, body }) });
      const result = await response.json();
      if (!response.ok) { if (response.status === 401) openLogin(); throw new Error(result.error || "Could not save your review."); }
      setSaved(true); onSaved();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save your review. Please try again."); }
    finally { setBusy(false); }
  }}>
    <div className={styles.reviewFormTitle}><h3>{ownReview ? "Your review" : "Write a review"}</h3><span>Posting as <strong>{user.name}</strong></span></div>
    <fieldset className={styles.ratingInput}><legend>Your rating <span>*</span></legend><div>{[1, 2, 3, 4, 5].map(value => <label key={value} title={`${value} stars`}><input type="radio" name="rating" aria-label={`${value} ${value === 1 ? "star" : "stars"}`} value={value} checked={rating === value} onChange={() => { setRating(value); setSaved(false); }} required /><Star size={32} aria-hidden="true" className={value <= rating ? styles.selectedStar : ""} fill={value <= rating ? "currentColor" : "none"} /></label>)}<span>{rating ? `${rating} / 5` : "Select a rating"}</span></div></fieldset>
    <label className={styles.reviewLabel} htmlFor="customer-review">Your review <span>*</span></label>
    <textarea id="customer-review" placeholder="What did you like? Share your experience with this product…" value={body} onChange={event => { setBody(event.target.value); setSaved(false); }} minLength={10} maxLength={2000} required rows={5} />
    <div className={styles.reviewHint}><span>Your name and review will be public.</span><span>{body.length}/2,000</span></div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {saved && <p role="status" className={styles.success}>Thank you! Your review has been saved.</p>}
    <button className={styles.darkButton} disabled={busy} type="submit">{busy ? "Saving review…" : ownReview ? "Update review" : "Submit review"}</button>
  </form>;
}

export function ProductReviews({ productId, reviews }: { productId: string; reviews: ReturnType<typeof useProductReviews> }) {
  const { user } = useCustomer();
  const { data, error, reload } = reviews;
  return <div className={styles.reviews}>
    <h2>Ratings &amp; Reviews</h2>
    {error ? <div className={styles.notice} role="alert">{error} <button onClick={reload}>Try again</button></div> : !data ? <p role="status">Loading reviews…</p> : <>
      <div className={styles.reviewSummary}><div><strong>{data.total ? data.average.toFixed(1) : "—"}<small> / 5</small></strong><RatingStars rating={data.average} /><p>{data.total} {data.total === 1 ? "customer review" : "customer reviews"}</p></div><div className={styles.ratingBars}>{[5, 4, 3, 2, 1].map(star => <div key={star}><span>{star} <Star size={13} fill="currentColor" /></span><meter min={0} max={Math.max(data.total, 1)} value={data.distribution[star - 1]} aria-label={`${star} star reviews`} /><span>{data.distribution[star - 1]}</span></div>)}</div></div>
      <ReviewForm key={user?.id || "guest"} productId={productId} ownReview={data.ownReview} onSaved={reload} />
      <div className={styles.customerReviews}><h3>Customer Reviews ({data.total})</h3>{!data.total && <p className={styles.emptyReviews}>No reviews yet. Be the first to share your experience.</p>}{data.reviews.map(review => <article key={review.id} className={styles.reviewCard}><header><div className={styles.reviewer}><span className={styles.avatar}>{review.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span><div><strong>{review.name}</strong><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time></div></div><RatingStars rating={review.rating} /></header><p>{review.body}</p></article>)}</div>
      {data.total > 10 && <nav className={styles.reviewPages} aria-label="Review pages"><button disabled={reviews.page === 1} onClick={() => reviews.setPage(reviews.page - 1)}>Previous</button><span>Page {data.page} of {Math.ceil(data.total / 10)}</span><button disabled={reviews.page * 10 >= data.total} onClick={() => reviews.setPage(reviews.page + 1)}>Next</button></nav>}
    </>}
  </div>;
}
