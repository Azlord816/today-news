import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function RatingsSummary({ reviews = [] }) {
  if (!reviews || reviews.length === 0) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8 text-center">
          <Star className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">No reviews yet</p>
          <p className="text-sm text-slate-500 mt-2">Be the first to review!</p>
        </CardContent>
      </Card>
    );
  }

  const totalReviews = reviews.length;
  const averageRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / totalReviews;
  
  // Calculate rating distribution
  const ratingCounts = [0, 0, 0, 0, 0]; // 5-star, 4-star, 3-star, 2-star, 1-star
  reviews.forEach(review => {
    const rating = review.rating || 0;
    if (rating >= 1 && rating <= 5) {
      ratingCounts[5 - rating]++;
    }
  });

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-2xl">Customer Reviews</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Overall Rating */}
          <div className="flex flex-col items-center justify-center text-center p-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl">
            <div className="text-6xl font-bold text-amber-600 mb-2">
              {averageRating ? averageRating.toFixed(1) : "0.0"}
            </div>
            <div className="flex mb-3">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-6 h-6 ${
                    i < Math.round(averageRating)
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <p className="text-slate-600 font-semibold">
              Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
            </p>
          </div>

          {/* Rating Breakdown */}
          <div className="space-y-3">
            {[5, 4, 3, 2, 1].map((rating, index) => {
              const count = ratingCounts[index];
              const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
              
              return (
                <div key={rating} className="flex items-center gap-3">
                  <div className="flex items-center gap-1 w-20">
                    <span className="text-sm font-semibold text-slate-700">{rating}</span>
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  </div>
                  <Progress value={percentage} className="flex-1 h-3" />
                  <span className="text-sm text-slate-600 w-12 text-right">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}