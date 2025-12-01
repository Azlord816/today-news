import React, { useState, useEffect } from "react";
import { Article } from "@/api/entities";
import { User } from "@/api/entities";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Star, ExternalLink, Clock, Calendar, User as UserIcon, BookOpen, Eye, Hash, MessageSquare, TrendingUp, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import trackActivity from "../components/shared/ActivityTracker";

import ReviewForm from "../components/reviews/ReviewForm";
import ReviewList from "../components/reviews/ReviewList";
import RatingsSummary from "../components/reviews/RatingsSummary";
import SocialShare from "../components/shared/SocialShare";

const categoryColors = {
  technology: "bg-blue-100 text-blue-700 border-blue-200",
  business: "bg-emerald-100 text-emerald-700 border-emerald-200",
  politics: "bg-red-100 text-red-700 border-red-200",
  science: "bg-purple-100 text-purple-700 border-purple-200",
  health: "bg-green-100 text-green-700 border-green-200",
  entertainment: "bg-pink-100 text-pink-700 border-pink-200",
  sports: "bg-orange-100 text-orange-700 border-orange-200",
  world: "bg-indigo-100 text-indigo-700 border-indigo-200",
  opinion: "bg-yellow-100 text-yellow-700 border-yellow-200",
  lifestyle: "bg-teal-100 text-teal-700 border-teal-200"
};

export default function ArticleView() {
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [relatedArticles, setRelatedArticles] = useState([]);

  useEffect(() => {
    loadArticle();
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
    } catch (error) {
      console.log("User not logged in");
    }
  };

  const loadArticle = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const articleId = urlParams.get("id");

    if (!articleId) {
      navigate(createPageUrl("MyLibrary"));
      return;
    }

    setIsLoading(true);
    const data = await Article.list();
    const foundArticle = data.find(a => a.id === articleId);
    
    if (foundArticle) {
      setArticle(foundArticle);
      
      if (!foundArticle.is_read) {
        await Article.update(articleId, { is_read: true });
      }
      
      await trackActivity("viewed", "article", articleId, foundArticle.title);
      
      // Load related articles using smart recommendation
      const related = getSmartRecommendations(foundArticle, data);
      setRelatedArticles(related);
    }
    
    setIsLoading(false);
  };

  // Smart recommendation algorithm
  const getSmartRecommendations = (currentArticle, allArticles) => {
    if (!currentArticle || !allArticles) return [];

    const scored = allArticles
      .filter(a => a.id !== currentArticle.id)
      .map(article => {
        let score = 0;

        // Same category (high weight)
        if (article.category === currentArticle.category) score += 50;

        // Matching tags (medium weight)
        const matchingTags = (article.tags || []).filter(tag => 
          (currentArticle.tags || []).includes(tag)
        ).length;
        score += matchingTags * 20;

        // Same sentiment (low weight)
        if (article.sentiment === currentArticle.sentiment) score += 10;

        // Similar reading time (low weight)
        const timeDiff = Math.abs((article.reading_time || 0) - (currentArticle.reading_time || 0));
        if (timeDiff <= 5) score += 15;

        // Recency bonus (prefer newer articles)
        const daysSinceCreation = (Date.now() - new Date(article.created_date).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceCreation <= 7) score += 25;
        else if (daysSinceCreation <= 30) score += 10;

        // Popular articles bonus
        if (article.is_favorite) score += 15;
        if ((article.reviews_count || 0) > 0) score += 10;

        return { article, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(item => item.article);

    return scored;
  };

  const handleToggleFavorite = async () => {
    await Article.update(article.id, { is_favorite: !article.is_favorite });
    setArticle({ ...article, is_favorite: !article.is_favorite });
    
    if (!article.is_favorite) {
      await trackActivity("liked", "article", article.id, article.title);
    }
  };

  const handleSubmitReview = async (reviewData) => {
    setIsSubmittingReview(true);
    try {
      const reviews = article.reviews || [];
      const newReview = {
        ...reviewData,
        user_email: currentUser.email,
        user_name: currentUser.full_name,
        created_date: new Date().toISOString(),
        helpful_votes: 0
      };

      reviews.push(newReview);

      const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

      await Article.update(article.id, {
        reviews,
        reviews_count: reviews.length,
        rating: avgRating
      });

      alert("Review submitted successfully!");
      setShowReviewForm(false);
      loadArticle();
    } catch (error) {
      console.error("Review error:", error);
      alert("Failed to submit review");
    }
    setIsSubmittingReview(false);
  };

  const handleHelpfulVote = async (reviewIndex) => {
    try {
      const reviews = [...article.reviews];
      reviews[reviewIndex].helpful_votes = (reviews[reviewIndex].helpful_votes || 0) + 1;

      await Article.update(article.id, { reviews });
      loadArticle();
    } catch (error) {
      console.error("Vote error:", error);
    }
  };

  // Render HTML content safely with proper styling
  const renderContent = (htmlContent) => {
    if (!htmlContent) return null;

    return (
      <div 
        className="prose prose-slate prose-lg max-w-none break-words overflow-hidden
          prose-headings:font-bold prose-headings:text-slate-900
          prose-h1:text-3xl prose-h1:mb-4 prose-h1:mt-8
          prose-h2:text-2xl prose-h2:mb-3 prose-h2:mt-6
          prose-h3:text-xl prose-h3:mb-2 prose-h3:mt-4
          prose-p:text-slate-700 prose-p:leading-relaxed prose-p:mb-4
          prose-a:text-indigo-600 prose-a:no-underline hover:prose-a:underline
          prose-strong:text-slate-900 prose-strong:font-bold
          prose-em:text-slate-700 prose-em:italic
          prose-ul:list-disc prose-ul:ml-6 prose-ul:mb-4
          prose-ol:list-decimal prose-ol:ml-6 prose-ol:mb-4
          prose-li:text-slate-700 prose-li:mb-2
          prose-blockquote:border-l-4 prose-blockquote:border-indigo-500 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-slate-600
          prose-code:bg-slate-100 prose-code:px-2 prose-code:py-1 prose-code:rounded prose-code:text-sm prose-code:text-slate-800
          prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:p-4 prose-pre:rounded-xl prose-pre:overflow-x-auto
          prose-img:rounded-xl prose-img:shadow-lg prose-img:my-6 prose-img:max-w-full"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-12 w-48 mb-8" />
          <Skeleton className="h-64 w-full mb-6" />
          <Skeleton className="h-8 w-3/4 mb-4" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Article not found</p>
          <Button
            onClick={() => navigate(createPageUrl("MyLibrary"))}
            className="mt-4"
          >
            Back to Library
          </Button>
        </div>
      </div>
    );
  }

  const userHasReviewed = article.reviews?.some(r => r.user_email === currentUser?.email);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto overflow-hidden">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-6"
            >
              <Button
                variant="outline"
                onClick={() => navigate(createPageUrl("MyLibrary"))}
                className="rounded-xl border-2"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Library
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm overflow-hidden">
                {article.image_url && (
                  <div className="relative h-96 overflow-hidden bg-slate-100">
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  </div>
                )}

                <CardContent className="p-8">
                  <div className="flex flex-wrap items-center gap-3 mb-6">
                    {article.category && (
                      <Badge className={`${categoryColors[article.category]} border`}>
                        {article.category}
                      </Badge>
                    )}
                    {article.source && (
                      <span className="text-sm font-medium text-slate-600">{article.source}</span>
                    )}
                    {article.reading_time && (
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <Clock className="w-4 h-4" />
                        {article.reading_time} min read
                      </div>
                    )}
                  </div>

                  <h1 className="text-4xl font-bold text-slate-900 mb-4 leading-tight">
                    {article.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-4 mb-6 text-sm text-slate-600">
                    {article.author && (
                      <div className="flex items-center gap-2">
                        <UserIcon className="w-4 h-4" />
                        {article.author}
                      </div>
                    )}
                    {article.published_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(article.published_date), "MMMM d, yyyy")}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3 mb-8 pb-8 border-b border-slate-200">
                    <Button
                      onClick={handleToggleFavorite}
                      variant="outline"
                      className="rounded-xl border-2"
                    >
                      <Star className={`w-4 h-4 mr-2 ${article.is_favorite ? "fill-amber-500 text-amber-500" : ""}`} />
                      {article.is_favorite ? "Favorited" : "Add to Favorites"}
                    </Button>
                    {article.url && (
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" className="rounded-xl border-2">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Original
                        </Button>
                      </a>
                    )}
                    <SocialShare
                      url={article.url || window.location.href}
                      title={article.title}
                      description={article.summary}
                      itemType="article"
                      itemId={article.id}
                    />
                  </div>

                  {article.summary && (
                    <div className="mb-8 p-6 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl border-2 border-indigo-100">
                      <h3 className="font-bold text-lg text-slate-900 mb-3 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-indigo-600" />
                        Quick Summary
                      </h3>
                      <p className="text-slate-700 leading-relaxed">{article.summary}</p>
                    </div>
                  )}

                  {article.content && (
                    <div className="mb-8">
                      {renderContent(article.content)}
                    </div>
                  )}

                  {article.tags && article.tags.length > 0 && (
                    <div className="mb-8 pb-8 border-b border-slate-200">
                      <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <Hash className="w-5 h-5 text-slate-600" />
                        Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {article.tags.map(tag => (
                          <Badge key={tag} variant="outline" className="text-sm hover:bg-slate-100 cursor-pointer transition-colors">
                            <Hash className="w-3 h-3 mr-1" />
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Tabs defaultValue="summary" className="mt-6">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="summary">Ratings Summary</TabsTrigger>
                  <TabsTrigger value="reviews">All Reviews ({article.reviews_count || 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-6">
                  <RatingsSummary reviews={article.reviews || []} />
                </TabsContent>

                <TabsContent value="reviews" className="mt-6 space-y-6">
                  {currentUser && !userHasReviewed && !showReviewForm && (
                    <Button
                      onClick={() => setShowReviewForm(true)}
                      className="w-full h-14 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 rounded-xl text-lg font-semibold"
                    >
                      <Star className="w-5 h-5 mr-2" />
                      Write a Review
                    </Button>
                  )}

                  {showReviewForm && (
                    <ReviewForm
                      onSubmit={handleSubmitReview}
                      onCancel={() => setShowReviewForm(false)}
                      isSubmitting={isSubmittingReview}
                      itemType="article"
                    />
                  )}

                  <ReviewList
                    reviews={article.reviews || []}
                    currentUser={currentUser}
                    isOwner={false}
                    onHelpfulVote={handleHelpfulVote}
                    onSellerResponse={() => {}}
                  />
                </TabsContent>
              </Tabs>
            </motion.div>
          </div>

          {/* Sidebar - Related Articles - 1/3 width */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="sticky top-4"
            >
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h3 className="font-bold text-xl text-slate-900 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    Recommended for You
                  </h3>
                  
                  {relatedArticles.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      No recommendations yet. Read more articles to get personalized suggestions!
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {relatedArticles.map((related, idx) => (
                        <motion.div
                          key={related.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          onClick={() => {
                            window.location.href = createPageUrl(`ArticleView?id=${related.id}`);
                          }}
                          className="group cursor-pointer p-4 rounded-xl border-2 border-slate-200 hover:border-indigo-300 hover:shadow-lg transition-all duration-300 bg-white"
                        >
                          {related.image_url && (
                            <div className="w-full h-32 rounded-lg overflow-hidden mb-3 bg-slate-100">
                              <img 
                                src={related.image_url} 
                                alt={related.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                          )}
                          
                          <h4 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 mb-2">
                            {related.title}
                          </h4>
                          
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            {related.category && (
                              <Badge className={`${categoryColors[related.category]} text-xs`}>
                                {related.category}
                              </Badge>
                            )}
                            {related.reading_time && (
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {related.reading_time}min
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}