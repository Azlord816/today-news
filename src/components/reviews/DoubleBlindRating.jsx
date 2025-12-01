import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Star, Send, Eye, EyeOff, AlertCircle } from "lucide-react";

export default function DoubleBlindRating({ 
  jobId,
  isClient,
  existingReview,
  otherPartyReview,
  onSubmit 
}) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [detailedRatings, setDetailedRatings] = useState({
    communication: existingReview?.communication || 5,
    quality: existingReview?.quality || 5,
    timeliness: existingReview?.timeliness || 5,
    professionalism: existingReview?.professionalism || 5
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      alert("Please select a rating");
      return;
    }

    if (!comment.trim()) {
      alert("Please write a review");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        rating,
        comment: comment.trim(),
        ...detailedRatings,
        created_date: new Date().toISOString(),
        published: false // Double-blind: won't publish until both submit
      });
    } catch (error) {
      console.error("Submit error:", error);
      alert("Failed to submit review");
    }
    setIsSubmitting(false);
  };

  const categories = isClient ? [
    { key: "communication", label: "Communication" },
    { key: "quality", label: "Work Quality" },
    { key: "timeliness", label: "Timeliness" },
    { key: "professionalism", label: "Professionalism" }
  ] : [
    { key: "communication", label: "Communication" },
    { key: "clarity", label: "Clarity of Requirements" },
    { key: "payment_timeliness", label: "Payment Timeliness" },
    { key: "professionalism", label: "Professionalism" }
  ];

  const bothSubmitted = existingReview && otherPartyReview;
  const published = existingReview?.published || false;

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>
            Rate {isClient ? "Freelancer" : "Client"}
          </CardTitle>
          {existingReview && !published && (
            <Badge className="bg-amber-100 text-amber-700">
              <EyeOff className="w-3 h-3 mr-1" />
              Pending
            </Badge>
          )}
          {published && (
            <Badge className="bg-green-100 text-green-700">
              <Eye className="w-3 h-3 mr-1" />
              Published
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {!existingReview ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Overall Rating */}
            <div>
              <Label className="text-lg font-bold text-slate-900 mb-3 block">
                Overall Rating *
              </Label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onMouseEnter={() => setHoverRating(value)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(value)}
                    className="transition-transform duration-200 hover:scale-110"
                  >
                    <Star
                      className={`w-10 h-10 ${
                        (hoverRating || rating) >= value
                          ? "text-amber-500 fill-amber-500"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
                {rating > 0 && (
                  <span className="ml-3 text-lg font-bold text-amber-600">
                    {rating} {rating === 1 ? "star" : "stars"}
                  </span>
                )}
              </div>
            </div>

            {/* Detailed Ratings */}
            <div className="space-y-4">
              <Label className="text-sm font-semibold text-slate-700">
                Detailed Ratings
              </Label>
              {categories.map(category => (
                <div key={category.key}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-700">{category.label}</span>
                    <span className="text-sm font-bold text-slate-900">
                      {detailedRatings[category.key] || 5}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setDetailedRatings({
                          ...detailedRatings,
                          [category.key]: value
                        })}
                        className="flex-1"
                      >
                        <div 
                          className={`h-2 rounded-full transition-colors ${
                            value <= (detailedRatings[category.key] || 5)
                              ? "bg-amber-500"
                              : "bg-slate-200"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Written Review */}
            <div>
              <Label htmlFor="comment" className="text-sm font-semibold text-slate-700 mb-2 block">
                Your Review *
              </Label>
              <Textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={`Share your experience working ${isClient ? "with this freelancer" : "with this client"}...`}
                className="min-h-32 rounded-xl border-2"
                rows={6}
              />
            </div>

            {/* Double-Blind Notice */}
            <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-blue-900">Double-Blind Review</p>
                  <p className="text-sm text-blue-700 mt-1">
                    Your review won't be visible to the other party until both of you have submitted reviews. 
                    This ensures honest, unbiased feedback.
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-xl"
            >
              {isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <Send className="w-5 h-5 mr-2" />
                  Submit Review
                </>
              )}
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Show submitted review */}
            <div className="p-4 bg-green-50 rounded-xl border-2 border-green-200">
              <p className="font-semibold text-green-900 mb-2">✓ Review Submitted</p>
              <div className="flex items-center gap-1 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < existingReview.rating
                        ? "text-amber-500 fill-amber-500"
                        : "text-slate-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm text-green-700">{existingReview.comment}</p>
            </div>

            {!bothSubmitted && (
              <div className="p-4 bg-amber-50 rounded-xl border-2 border-amber-200">
                <div className="flex gap-3">
                  <EyeOff className="w-5 h-5 text-amber-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Waiting for other party</p>
                    <p className="text-sm text-amber-700 mt-1">
                      Your review will be published once the {isClient ? "freelancer" : "client"} submits their review.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {bothSubmitted && published && (
              <div className="p-4 bg-green-50 rounded-xl border-2 border-green-200">
                <div className="flex gap-3">
                  <Eye className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-green-900">Reviews Published</p>
                    <p className="text-sm text-green-700 mt-1">
                      Both reviews are now visible on your profiles.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}