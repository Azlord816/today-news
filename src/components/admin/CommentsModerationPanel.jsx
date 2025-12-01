import React, { useState, useEffect } from "react";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { Article } from "@/api/entities";
import { motion } from "framer-motion";
import { MessageSquare, Trash2, Edit, CheckCircle, XCircle, Eye, Search, Filter, Star, ThumbsUp, ThumbsDown, Meh } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDistanceToNow } from "date-fns";

export default function CommentsModerationPanel({ products, courses, jobs, articles, onReload }) {
  const [allComments, setAllComments] = useState([]);
  const [editingComment, setEditingComment] = useState(null);
  const [editedText, setEditedText] = useState("");

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    contentType: "all",
    rating: "all",
    sentiment: "all",
    verified: "all",
    hasResponse: "all",
    sortBy: "newest"
  });

  useEffect(() => {
    loadAllComments();
  }, [products, courses, jobs, articles]);

  const loadAllComments = () => {
    const comments = [];

    products.forEach(product => {
      if (product.reviews) {
        product.reviews.forEach((review, idx) => {
          comments.push({
            ...review,
            itemType: 'product',
            itemId: product.id,
            itemName: product.name,
            reviewIndex: idx,
            entityType: 'review'
          });
        });
      }
    });

    courses.forEach(course => {
      if (course.reviews) {
        course.reviews.forEach((review, idx) => {
          comments.push({
            ...review,
            itemType: 'course',
            itemId: course.id,
            itemName: course.title,
            reviewIndex: idx,
            entityType: 'review'
          });
        });
      }
    });

    jobs.forEach(job => {
      if (job.reviews) {
        job.reviews.forEach((review, idx) => {
          comments.push({
            ...review,
            itemType: 'job',
            itemId: job.id,
            itemName: job.title,
            reviewIndex: idx,
            entityType: 'review'
          });
        });
      }
    });

    articles.forEach(article => {
      if (article.reviews) {
        article.reviews.forEach((review, idx) => {
          comments.push({
            ...review,
            itemType: 'article',
            itemId: article.id,
            itemName: article.title,
            reviewIndex: idx,
            entityType: 'review'
          });
        });
      }
    });

    // Sort by date (newest first by default)
    comments.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    setAllComments(comments);
  };

  // Detect sentiment from comment text (simple heuristic)
  const detectSentiment = (comment) => {
    const text = (comment.comment || "").toLowerCase();
    const positiveWords = ['great', 'excellent', 'amazing', 'love', 'best', 'wonderful', 'fantastic', 'good', 'awesome', 'perfect'];
    const negativeWords = ['bad', 'terrible', 'worst', 'hate', 'poor', 'disappointing', 'awful', 'horrible', 'useless'];
    
    const positiveCount = positiveWords.filter(word => text.includes(word)).length;
    const negativeCount = negativeWords.filter(word => text.includes(word)).length;
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  };

  // Filter comments
  const filteredComments = allComments.filter(comment => {
    // Search filter
    const matchesSearch = !searchQuery || 
      comment.comment?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.itemName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comment.title?.toLowerCase().includes(searchQuery.toLowerCase());

    // Content type filter
    const matchesContentType = filters.contentType === "all" || comment.itemType === filters.contentType;

    // Rating filter
    const matchesRating = filters.rating === "all" || 
      (filters.rating === "5" && comment.rating === 5) ||
      (filters.rating === "4" && comment.rating === 4) ||
      (filters.rating === "3" && comment.rating === 3) ||
      (filters.rating === "2" && comment.rating === 2) ||
      (filters.rating === "1" && comment.rating === 1) ||
      (filters.rating === "high" && comment.rating >= 4) ||
      (filters.rating === "low" && comment.rating <= 2);

    // Sentiment filter
    const sentiment = detectSentiment(comment);
    const matchesSentiment = filters.sentiment === "all" || sentiment === filters.sentiment;

    // Verified filter
    const isVerified = comment.verified_purchase || comment.verified_enrollment || comment.verified_employee;
    const matchesVerified = filters.verified === "all" ||
      (filters.verified === "verified" && isVerified) ||
      (filters.verified === "unverified" && !isVerified);

    // Has response filter
    const hasResponse = comment.seller_response || comment.instructor_response || comment.company_response;
    const matchesResponse = filters.hasResponse === "all" ||
      (filters.hasResponse === "responded" && hasResponse) ||
      (filters.hasResponse === "pending" && !hasResponse);

    return matchesSearch && matchesContentType && matchesRating && matchesSentiment && matchesVerified && matchesResponse;
  });

  // Sort comments
  const sortedComments = [...filteredComments].sort((a, b) => {
    switch (filters.sortBy) {
      case "newest":
        return new Date(b.created_date) - new Date(a.created_date);
      case "oldest":
        return new Date(a.created_date) - new Date(b.created_date);
      case "highest_rating":
        return b.rating - a.rating;
      case "lowest_rating":
        return a.rating - b.rating;
      case "most_helpful":
        return (b.helpful_votes || 0) - (a.helpful_votes || 0);
      default:
        return 0;
    }
  });

  const handleDeleteComment = async (comment) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;

    try {
      const Entity = {
        product: Product,
        course: Course,
        job: Job,
        article: Article
      }[comment.itemType];

      const item = {
        product: products.find(p => p.id === comment.itemId),
        course: courses.find(c => c.id === comment.itemId),
        job: jobs.find(j => j.id === comment.itemId),
        article: articles.find(a => a.id === comment.itemId)
      }[comment.itemType];

      const reviews = [...item.reviews];
      reviews.splice(comment.reviewIndex, 1);

      // Recalculate average rating
      const avgRating = reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

      await Entity.update(comment.itemId, {
        reviews,
        reviews_count: reviews.length,
        rating: avgRating
      });

      alert("Comment deleted");
      onReload();
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete comment");
    }
  };

  const handleEditComment = (comment) => {
    setEditingComment(comment);
    setEditedText(comment.comment);
  };

  const handleSaveEdit = async () => {
    try {
      const Entity = {
        product: Product,
        course: Course,
        job: Job,
        article: Article
      }[editingComment.itemType];

      const item = {
        product: products.find(p => p.id === editingComment.itemId),
        course: courses.find(c => c.id === editingComment.itemId),
        job: jobs.find(j => j.id === editingComment.itemId),
        article: articles.find(a => a.id === editingComment.itemId)
      }[editingComment.itemType];

      const reviews = [...item.reviews];
      reviews[editingComment.reviewIndex].comment = editedText;
      reviews[editingComment.reviewIndex].admin_edited = true;

      await Entity.update(editingComment.itemId, { reviews });

      alert("Comment updated");
      setEditingComment(null);
      setEditedText("");
      onReload();
    } catch (error) {
      console.error("Edit error:", error);
      alert("Failed to edit comment");
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setFilters({
      contentType: "all",
      rating: "all",
      sentiment: "all",
      verified: "all",
      hasResponse: "all",
      sortBy: "newest"
    });
  };

  const hasActiveFilters = searchQuery || 
    filters.contentType !== "all" || 
    filters.rating !== "all" || 
    filters.sentiment !== "all" ||
    filters.verified !== "all" ||
    filters.hasResponse !== "all" ||
    filters.sortBy !== "newest";

  const getSentimentBadge = (comment) => {
    const sentiment = detectSentiment(comment);
    const badges = {
      positive: { color: "bg-green-100 text-green-700 border-green-200", icon: ThumbsUp },
      negative: { color: "bg-red-100 text-red-700 border-red-200", icon: ThumbsDown },
      neutral: { color: "bg-slate-100 text-slate-700 border-slate-200", icon: Meh }
    };
    const badge = badges[sentiment];
    const Icon = badge.icon;
    
    return (
      <Badge className={`${badge.color} border text-xs`}>
        <Icon className="w-3 h-3 mr-1" />
        {sentiment}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <Card className="border-2 bg-gradient-to-br from-indigo-50 to-purple-50">
        <CardContent className="p-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="search"
              placeholder="Search comments by text, user name, or item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 rounded-xl border-2 bg-white"
            />
          </div>

          {/* Filters Row 1 */}
          <div className="flex flex-wrap gap-3">
            <Select value={filters.contentType} onValueChange={(value) => setFilters({...filters, contentType: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Content Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="product">Products</SelectItem>
                <SelectItem value="course">Courses</SelectItem>
                <SelectItem value="job">Jobs</SelectItem>
                <SelectItem value="article">Articles</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.rating} onValueChange={(value) => setFilters({...filters, rating: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Rating" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ratings</SelectItem>
                <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars</SelectItem>
                <SelectItem value="4">⭐⭐⭐⭐ 4 Stars</SelectItem>
                <SelectItem value="3">⭐⭐⭐ 3 Stars</SelectItem>
                <SelectItem value="2">⭐⭐ 2 Stars</SelectItem>
                <SelectItem value="1">⭐ 1 Star</SelectItem>
                <SelectItem value="high">⭐⭐⭐⭐+ High (4-5)</SelectItem>
                <SelectItem value="low">⭐⭐- Low (1-2)</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.sentiment} onValueChange={(value) => setFilters({...filters, sentiment: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Sentiment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sentiments</SelectItem>
                <SelectItem value="positive">👍 Positive</SelectItem>
                <SelectItem value="neutral">😐 Neutral</SelectItem>
                <SelectItem value="negative">👎 Negative</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.verified} onValueChange={(value) => setFilters({...filters, verified: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Verification" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="verified">✓ Verified Only</SelectItem>
                <SelectItem value="unverified">Unverified Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filters Row 2 */}
          <div className="flex flex-wrap gap-3">
            <Select value={filters.hasResponse} onValueChange={(value) => setFilters({...filters, hasResponse: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Response Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Comments</SelectItem>
                <SelectItem value="responded">✓ Responded</SelectItem>
                <SelectItem value="pending">⏳ Pending Response</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.sortBy} onValueChange={(value) => setFilters({...filters, sortBy: value})}>
              <SelectTrigger className="w-40 bg-white">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">🕐 Newest First</SelectItem>
                <SelectItem value="oldest">🕐 Oldest First</SelectItem>
                <SelectItem value="highest_rating">⭐ Highest Rating</SelectItem>
                <SelectItem value="lowest_rating">⭐ Lowest Rating</SelectItem>
                <SelectItem value="most_helpful">👍 Most Helpful</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="outline"
                onClick={clearFilters}
                className="bg-white border-2 border-red-200 text-red-700 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Clear All Filters
              </Button>
            )}
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2">
              <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 text-sm py-1 px-3">
                {sortedComments.length} {sortedComments.length === 1 ? 'Comment' : 'Comments'} Found
              </Badge>
              {hasActiveFilters && (
                <span className="text-xs text-slate-600">
                  (filtered from {allComments.length} total)
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comments List */}
      {sortedComments.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">No comments found matching your filters</p>
          {hasActiveFilters && (
            <Button
              onClick={clearFilters}
              variant="outline"
              className="mt-4"
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        sortedComments.map((comment, idx) => (
          <motion.div
            key={`${comment.itemType}-${comment.itemId}-${idx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.02 }}
          >
            <Card className="border-2 hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <Badge variant="outline" className="capitalize">
                        {comment.itemType}
                      </Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        {comment.itemName}
                      </span>
                      {getSentimentBadge(comment)}
                    </div>
                    
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-sm">
                          {comment.user_name?.charAt(0) || 'U'}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-slate-900">{comment.user_name}</p>
                          {(comment.verified_purchase || comment.verified_enrollment || comment.verified_employee) && (
                            <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">
                              ✓ Verified
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <span
                                key={i}
                                className={i < comment.rating ? "text-amber-500" : "text-slate-300"}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                          <span className="text-xs text-slate-500">
                            {formatDistanceToNow(new Date(comment.created_date), { addSuffix: true })}
                          </span>
                          {comment.helpful_votes > 0 && (
                            <span className="text-xs text-slate-600 flex items-center gap-1">
                              <ThumbsUp className="w-3 h-3" />
                              {comment.helpful_votes}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {editingComment?.itemId === comment.itemId && editingComment?.reviewIndex === comment.reviewIndex ? (
                      <div className="space-y-3">
                        <Textarea
                          value={editedText}
                          onChange={(e) => setEditedText(e.target.value)}
                          className="min-h-24"
                          rows={4}
                        />
                        <div className="flex gap-2">
                          <Button onClick={handleSaveEdit} size="sm" className="bg-green-600 hover:bg-green-700">
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Save
                          </Button>
                          <Button onClick={() => setEditingComment(null)} variant="outline" size="sm">
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {comment.title && (
                          <h4 className="font-bold text-slate-900 mb-2">{comment.title}</h4>
                        )}
                        <p className="text-slate-700 mb-3">{comment.comment}</p>
                        {comment.admin_edited && (
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs mb-3">
                            Edited by Admin
                          </Badge>
                        )}
                        {(comment.seller_response || comment.instructor_response || comment.company_response) && (
                          <div className="mt-3 p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                            <Badge className="bg-indigo-100 text-indigo-700 text-xs mb-2">
                              Seller Response
                            </Badge>
                            <p className="text-sm text-slate-700">
                              {comment.seller_response || comment.instructor_response || comment.company_response}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => handleEditComment(comment)}
                      size="sm"
                      variant="outline"
                      className="whitespace-nowrap"
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      onClick={() => handleDeleteComment(comment)}
                      size="sm"
                      variant="destructive"
                      className="whitespace-nowrap"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))
      )}
    </div>
  );
}