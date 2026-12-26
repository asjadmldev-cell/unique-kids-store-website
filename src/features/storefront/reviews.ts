export type CustomerReview = {
  id: string;
  rating: number;
  body: string;
  name: string;
  createdAt: string;
};

export type ProductReviews = {
  reviews: CustomerReview[];
  total: number;
  average: number;
  distribution: number[];
  page: number;
  ownReview: { rating: number; body: string; status: string } | null;
};
