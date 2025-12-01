import React, { useState } from "react";
import { motion } from "framer-motion";
import { Star, ThumbsUp, Shield, MessageSquare, User as UserIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatDistanceToNow } from "date-fns";

export default function ReviewList({ reviews, currentUser, isOwner, onHelpfulVote, onSellerResponse }) {
  const [respondingTo, setRespondingTo] = useState(null);
  const [response, setResponse] = useState("");

  const handleSubmitResponse = async (reviewIndex) => {
    if (!response.trim()) return;
    await onSellerResponse(reviewIndex, response);
    setResponse("");
    setRespondingTo(null);
  };

  const sortedReviews = [...reviews].sort((a, b) => 
    new Date(b.created_date) - new Date(a.created_date)
  );

  if (reviews.length === 0) {
    return (
      <div className="text-center py-12 text-slate-600">
        <Star className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <p className="text-lg font-medium">No reviews yet</p>
        <p className="text-sm mt-2">Be the first to review!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {sortedReviews.map((review, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Card className="border-2">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold">
                      {review.user_name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-bold text-slate-900">{review.user_name}</p>
                      {review.verified_purchase && (
                        <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      {review.verified_enrollment && (
                        <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          Enrolled
                        </Badge>
                      )}
                      {review.verified_employee && (
                        <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          {review.employment_status === 'current' ? 'Current Employee' : 'Former Employee'}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            className={`w-4 h-4 ${
                              review.rating >= value
                                ? "text-amber-500 fill-amber-500"
                                : "text-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDistanceToNow(new Date(review.created_date), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {review.title && (
                <h4 className="font-bold text-lg text-slate-900 mb-2">{review.title}</h4>
              )}

              <p className="text-slate-700 leading-relaxed mb-4">{review.comment}</p>

              {review.photos && review.photos.length > 0 && (
                <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mb-4">
                  {review.photos.map((photo, photoIndex) => (
                    <img
                      key={photoIndex}
                      src={photo}
                      alt={`Review photo ${photoIndex + 1}`}
                      className="w-full h-24 object-cover rounded-lg hover:scale-105 transition-transform cursor-pointer"
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center gap-4 pt-4 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onHelpfulVote(index)}
                  className="text-slate-600 hover:text-indigo-600"
                >
                  <ThumbsUp className="w-4 h-4 mr-2" />
                  Helpful ({review.helpful_votes || 0})
                </Button>

                {isOwner && !review.seller_response && !review.instructor_response && !review.company_response && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRespondingTo(index)}
                    className="text-slate-600 hover:text-indigo-600"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Respond
                  </Button>
                )}
              </div>

              {respondingTo === index && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4 p-4 bg-indigo-50 rounded-xl"
                >
                  <Label className="text-sm font-semibold text-slate-900 mb-2 block">
                    Your Response
                  </Label>
                  <Textarea
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    placeholder="Write your response..."
                    className="mb-3"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleSubmitResponse(index)}
                      size="sm"
                      className="bg-indigo-600 hover:bg-indigo-700"
                    >
                      Submit Response
                    </Button>
                    <Button
                      onClick={() => {
                        setRespondingTo(null);
                        setResponse("");
                      }}
                      variant="outline"
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </motion.div>
              )}

              {(review.seller_response || review.instructor_response || review.company_response) && (
                <div className="mt-4 p-4 bg-indigo-50 rounded-xl border-2 border-indigo-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className="bg-indigo-100 text-indigo-700">
                      Seller Response
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {formatDistanceToNow(
                        new Date(review.seller_response_date || review.instructor_response_date || review.company_response_date),
                        { addSuffix: true }
                      )}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {review.seller_response || review.instructor_response || review.company_response}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}