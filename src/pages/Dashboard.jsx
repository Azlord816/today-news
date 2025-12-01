import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Sparkles, TrendingUp, Star, Heart, Eye, ShoppingCart, GraduationCap, 
  Briefcase, Newspaper, ChevronRight, Clock, DollarSign, Share2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import MobileBottomNav from "../components/shared/MobileBottomNav";
import { trackImpression, trackClick } from "../components/shared/RecommendationTracker";

// Analyze user behavior patterns for personalized recommendations
const analyzeUserBehavior = (user, articles, products, courses, jobs) => {
  const activities = user.activities || [];
  
  // 1. Category/Topic Preferences (frequency-based affinity)
  const categoryFrequency = {};
  activities.forEach(a => {
    const item = [...articles, ...products, ...courses, ...jobs].find(i => i.id === a.item_id);
    if (item) {
      const category = item.category || item.job_type || 'other';
      categoryFrequency[category] = (categoryFrequency[category] || 0) + 1;
      
      // Boost for conversion actions
      if (['purchased', 'enrolled', 'applied', 'liked'].includes(a.action)) {
        categoryFrequency[category] += 2;
      }
    }
  });

  // Normalize to 0-10 scale
  const maxFreq = Math.max(...Object.values(categoryFrequency), 1);
  const categoryPreferences = {};
  Object.keys(categoryFrequency).forEach(cat => {
    categoryPreferences[cat] = (categoryFrequency[cat] / maxFreq) * 10;
  });

  // 2. Recent categories (last 10 interactions)
  const recentActivities = activities.slice(-10);
  const recentCategories = [];
  recentActivities.forEach(a => {
    const item = [...articles, ...products, ...courses, ...jobs].find(i => i.id === a.item_id);
    if (item) {
      const category = item.category || item.job_type;
      if (category && !recentCategories.includes(category)) {
        recentCategories.push(category);
      }
    }
  });

  // 3. Collaborative filtering - find similar users based on liked items
  const userLikedItems = activities.filter(a => a.action === 'liked').map(a => a.item_id);
  const similarUserLikes = [];
  
  // Boost items that are frequently liked by users who liked similar items
  const allItems = [...articles, ...products, ...courses, ...jobs];
  allItems.forEach(item => {
    // If item has high engagement and is in a preferred category, include it
    if (item.likes_count > 5 && categoryPreferences[item.category || item.job_type] > 5) {
      similarUserLikes.push(item.id);
    }
  });

  return {
    categoryPreferences,
    recentCategories,
    similarUserLikes,
    engagementScore: activities.length,
    conversionRate: activities.filter(a => ['purchased', 'enrolled', 'applied'].includes(a.action)).length / Math.max(activities.length, 1),
    totalActivities: activities.length
  };
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showStats, setShowStats] = useState(false); // Collapsed by default on mobile
  const [recommendations, setRecommendations] = useState({
    articles: [],
    products: [],
    courses: [],
    jobs: []
  });

  // Refs for scrolling (These are primarily for the desktop layout's Quick Stats)
  const articlesRef = useRef(null);
  const productsRef = useRef(null);
  const coursesRef = useRef(null);
  const jobsRef = useRef(null);

  useEffect(() => {
    loadPersonalizedContent();
  }, []);

  // This function is for desktop Quick Stats buttons to scroll to sections
  const scrollToSection = (ref) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const loadPersonalizedContent = async () => {
    setIsLoading(true);
    try {
      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        console.log("User not logged in - loading as guest");
        setCurrentUser(null);
      }

      // Load content and recommendation weights
      const [articles, products, courses, jobs, recSettings] = await Promise.all([
        base44.entities.Article.list().catch(() => []),
        base44.entities.Product.list().catch(() => []),
        base44.entities.Course.list().catch(() => []),
        base44.entities.Job.list().catch(() => []),
        base44.entities.RecommendationSettings.list().catch(() => [])
      ]);

      // Parse weights into a map
      const weights = {};
      recSettings.forEach(s => {
        weights[s.setting_key] = parseFloat(s.setting_value) || 0;
      });

      // For guests, only show approved content
      // For logged-in users, show approved content or their own content
      const approvedArticles = articles.filter(a => 
        a.admin_approved === true || (user && a.created_by === user.email)
      );
      const approvedProducts = products.filter(p => 
        p.admin_approved === true || (user && p.created_by === user.email)
      );
      const approvedCourses = courses.filter(c => 
        c.admin_approved === true || (user && c.created_by === user.email)
      );
      const approvedJobs = jobs.filter(j => 
        j.admin_approved === true || (user && j.created_by === user.email)
      );

      // Analyze user behavior patterns for personalization
      const behaviorProfile = user ? analyzeUserBehavior(user, approvedArticles, approvedProducts, approvedCourses, approvedJobs) : null;

      if (user && user.activities && user.activities.length > 0) {
        // Personalized recommendations for users with activity history
        const userActivities = user.activities.slice(-50);
        
        const viewedTypes = {};
        const likedItems = {};
        
        userActivities.forEach(activity => {
          if (activity.action === 'viewed') {
            viewedTypes[activity.item_type] = (viewedTypes[activity.item_type] || 0) + 1;
          }
          if (activity.action === 'liked') {
            likedItems[activity.item_type] = (likedItems[activity.item_type] || 0) + 1;
          }
        });

        const scoreContent = (item, type) => {
          let score = 0;
          
          // Base engagement from user activity
          score += (viewedTypes[type] || 0) * 10;
          score += (likedItems[type] || 0) * 20;

          // Category/Topic Affinity Boost
          if (behaviorProfile && behaviorProfile.categoryPreferences) {
            const categoryKey = item.category || item.job_type;
            if (categoryKey && behaviorProfile.categoryPreferences[categoryKey]) {
              const affinityWeight = weights[`${type === 'article' ? 'news' : type === 'product' ? 'ecommerce' : type}_${type === 'article' ? 'topic' : 'category'}_affinity_weight`] || 10;
              score += behaviorProfile.categoryPreferences[categoryKey] * affinityWeight;
            }
          }

          // Recency of user engagement with similar content
          if (behaviorProfile && behaviorProfile.recentCategories.includes(item.category || item.job_type)) {
            score += 15;
          }

          // Collaborative filtering signal - items similar users liked
          if (behaviorProfile && behaviorProfile.similarUserLikes && behaviorProfile.similarUserLikes.includes(item.id)) {
            score += 25;
          }
          
          // Apply configurable weights based on type
          if (type === 'article') {
            const freshnessW = weights['news_freshness_weight'] || 30;
            const engagementW = weights['news_engagement_weight'] || 40;
            const ratingW = weights['news_rating_weight'] || 20;
            
            const daysSinceCreation = (Date.now() - new Date(item.created_date).getTime()) / (1000 * 60 * 60 * 24);
            if (daysSinceCreation <= 7) score += freshnessW;
            else if (daysSinceCreation <= 30) score += freshnessW * 0.5;
            
            if (item.rating && item.rating >= 4) score += ratingW;
            if (item.views_count > 100) score += engagementW * 0.5;
            if (item.is_favorite) score += engagementW * 0.3;
          } 
          else if (type === 'product') {
            const ratingW = weights['ecommerce_rating_weight'] || 35;
            const popularityW = weights['ecommerce_popularity_weight'] || 30;
            
            if (item.rating && item.rating >= 4.5) score += ratingW;
            if (item.likes_count > 10) score += popularityW * 0.5;
            if (item.view_count > 100) score += popularityW * 0.3;
            if (item.is_featured) score += popularityW;
          }
          else if (type === 'course') {
            const ratingW = weights['course_rating_weight'] || 30;
            const popularityW = weights['course_popularity_weight'] || 25;
            
            if (item.rating && item.rating >= 4.5) score += ratingW;
            if (item.enrolled_count > 20) score += popularityW;
            if (item.reviews_count > 10) score += popularityW * 0.5;
          }
          else if (type === 'job') {
            const popularityW = weights['job_skill_match_weight'] || 30;
            
            if (item.applications && item.applications.length > 5) score += popularityW * 0.5;
            if (item.is_featured) score += popularityW;
            if (item.is_urgent) score += popularityW * 0.3;
          }
          
          return score;
        };

        const personalizedRecs = {
          articles: approvedArticles
            .map(a => ({ ...a, score: scoreContent(a, 'article'), type: 'article' }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 12),
          products: approvedProducts
            .map(p => ({ ...p, score: scoreContent(p, 'product'), type: 'product' }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 12),
          courses: approvedCourses
            .map(c => ({ ...c, score: scoreContent(c, 'course'), type: 'course' }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 12),
          jobs: approvedJobs
            .map(j => ({ ...j, score: scoreContent(j, 'job'), type: 'job' }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 12)
        };

        setRecommendations(personalizedRecs);

        // Track impressions for personalized recommendations
        const hasWeights = Object.keys(weights).length > 0;
        const hasBehaviorProfile = behaviorProfile && behaviorProfile.totalActivities > 0;
        const algorithmVersion = hasBehaviorProfile ? 'personalized_v1' : (hasWeights ? 'weighted_v1' : 'activity_based_v1');
        
        setTimeout(() => {
          if (personalizedRecs.articles.length > 0) trackImpression(user.email, personalizedRecs.articles.slice(0, 8), 'dashboard', algorithmVersion);
          if (personalizedRecs.products.length > 0) trackImpression(user.email, personalizedRecs.products.slice(0, 8), 'dashboard', algorithmVersion);
          if (personalizedRecs.courses.length > 0) trackImpression(user.email, personalizedRecs.courses.slice(0, 8), 'dashboard', algorithmVersion);
          if (personalizedRecs.jobs.length > 0) trackImpression(user.email, personalizedRecs.jobs.slice(0, 8), 'dashboard', algorithmVersion);
        }, 1500);
      } else {
        // Default recommendations for guests and new users (featured, popular, highly rated)
        const sortByPopularity = (items, type) => {
          return items.map(item => ({ ...item, type })).sort((a, b) => { // Added 'type' field here
            const scoreA = (a.rating || 0) * 10 + (a.likes_count || 0) * 5 + (a.is_featured ? 50 : 0) + (a.is_popular ? 30 : 0) + (a.views_count || 0);
            const scoreB = (b.rating || 0) * 10 + (b.likes_count || 0) * 5 + (b.is_featured ? 50 : 0) + (b.is_popular ? 30 : 0) + (b.views_count || 0);
            return scoreB - scoreA;
          });
        };

        const guestRecs = {
          articles: sortByPopularity([...approvedArticles], 'article').slice(0, 12),
          products: sortByPopularity([...approvedProducts], 'product').slice(0, 12),
          courses: sortByPopularity([...approvedCourses], 'course').slice(0, 12),
          jobs: sortByPopularity([...approvedJobs], 'job').slice(0, 12)
        };

        setRecommendations(guestRecs);

        // Track impressions for guest/new users
        if (user) {
          const hasWeights = Object.keys(weights).length > 0;
          const algorithmVersion = hasWeights ? 'weighted_v1' : 'activity_based_v1';
          
          setTimeout(() => {
            if (guestRecs.articles.length > 0) trackImpression(user.email, guestRecs.articles.slice(0, 8), 'dashboard', algorithmVersion);
            if (guestRecs.products.length > 0) trackImpression(user.email, guestRecs.products.slice(0, 8), 'dashboard', algorithmVersion);
            if (guestRecs.courses.length > 0) trackImpression(user.email, guestRecs.courses.slice(0, 8), 'dashboard', algorithmVersion);
            if (guestRecs.jobs.length > 0) trackImpression(user.email, guestRecs.jobs.slice(0, 8), 'dashboard', algorithmVersion);
          }, 1500);
        }
      }


    } catch (error) {
      console.error("Error loading content:", error);
      // Set empty arrays on error to prevent crashes
      setRecommendations({
        articles: [],
        products: [],
        courses: [],
        jobs: []
      });
    }
    setIsLoading(false);
  };

  const handleItemClick = async (item, type) => {
    if (currentUser) {
      await trackClick(currentUser.email, item.id, type, 'dashboard');
    }
  };

  // Function to create a mixed feed for the vertical mobile layout
  const createMixedFeed = () => {
    const feed = [];
    
    // Add section headers and items only if there are items in the category
    if (recommendations.articles.length > 0) {
      feed.push({ type: 'section-header', title: 'News Updates', icon: Newspaper, viewAllUrl: createPageUrl("MyLibrary") });
      feed.push(...recommendations.articles);
    }
    
    if (recommendations.products.length > 0) {
      feed.push({ type: 'section-header', title: 'Great Deals', icon: ShoppingCart, viewAllUrl: createPageUrl("EcommerceHub") });
      feed.push(...recommendations.products);
    }
    
    if (recommendations.courses.length > 0) {
      feed.push({ type: 'section-header', title: 'Daily Learnings', icon: GraduationCap, viewAllUrl: createPageUrl("CoursesHub") });
      feed.push(...recommendations.courses);
    }
    
    if (recommendations.jobs.length > 0) {
      feed.push({ type: 'section-header', title: 'Opportunities for You', icon: Briefcase, viewAllUrl: createPageUrl("JobsHub") });
      feed.push(...recommendations.jobs);
    }
    
    return feed;
  };

  // Function to render a single item in the vertical feed (for mobile)
  const renderFeedItem = (item, index) => {
    if (item.type === 'section-header') {
      return (
        <motion.div
          key={`header-${item.title}`} // Using item.title for key for uniqueness
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between py-4 px-1 sticky top-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 z-10 -mx-4 px-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <item.icon className="w-5 h-5 text-indigo-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 line-clamp-1">{item.title}</h2>
          </div>
          <Button
            onClick={() => navigate(item.viewAllUrl)}
            variant="ghost"
            size="sm"
            className="text-indigo-600 hover:text-indigo-700 flex-shrink-0"
          >
            View All
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>
      );
    }

    // Article Card
    if (item.type === 'article') {
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.03 }}
          onClick={() => {
            handleItemClick(item, 'article');
            navigate(createPageUrl("ArticleView") + "?id=" + item.id);
          }}
          className="cursor-pointer mb-4"
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all overflow-hidden bg-white/80 backdrop-blur-sm">
            {item.image_url && (
              <div className="relative w-full h-48 sm:h-64">
                <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
              </div>
            )}
            <CardContent className="p-4">
              <Badge className="mb-2 text-xs">{item.category}</Badge>
              <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2">
                {item.title}
              </h3>
              <p className="text-slate-600 text-sm line-clamp-2 mb-3">
                {item.summary}
              </p>
              <div className="flex items-center gap-4 text-slate-500 text-sm">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {item.reading_time}m
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {item.views_count || 0}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    // Product Card
    if (item.type === 'product') {
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.03 }}
          onClick={() => {
            handleItemClick(item, 'product');
            navigate(createPageUrl("ProductDetail") + "?id=" + item.id);
          }}
          className="cursor-pointer mb-4"
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all overflow-hidden bg-white/80 backdrop-blur-sm">
            <div className="relative">
              {item.images && item.images[0] && (
                <div className="relative w-full h-48 sm:h-64">
                  <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  {item.affiliate_enabled && (
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-0 shadow-lg">
                        <Share2 className="w-3 h-3 mr-1" />
                        Earn {item.affiliate_commission_rate}%
                      </Badge>
                    </div>
                  )}
                </div>
              )}
            </div>
            <CardContent className="p-4">
              {item.category && (
                <Badge variant="outline" className="mb-2 text-xs">{item.category}</Badge>
              )}
              <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2">
                {item.name}
              </h3>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-pink-600">
                  {item.currency_symbol}{item.price}
                </p>
                {item.rating && (
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span className="text-sm font-semibold">{item.rating.toFixed(1)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    // Course Card
    if (item.type === 'course') {
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.03 }}
          onClick={() => {
            handleItemClick(item, 'course');
            navigate(createPageUrl("CourseDetail") + "?id=" + item.id);
          }}
          className="cursor-pointer mb-4"
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all overflow-hidden bg-white/80 backdrop-blur-sm">
            <div className="relative">
              {item.thumbnail_url && (
                <div className="relative w-full h-48 sm:h-64">
                  <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover" />
                  {item.affiliate_enabled && (
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-0 shadow-lg">
                        <Share2 className="w-3 h-3 mr-1" />
                        Earn {item.affiliate_commission_rate}%
                      </Badge>
                    </div>
                  )}
                </div>
              )}
            </div>
            <CardContent className="p-4">
              <Badge variant="outline" className="mb-2 text-xs">{item.level}</Badge>
              <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2">
                {item.title}
              </h3>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-indigo-600">
                  {item.currency_symbol}{item.price}
                </p>
                {item.rating && (
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span className="text-sm font-semibold">{item.rating.toFixed(1)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    // Job Card - UPDATED with budget and experience level
    if (item.type === 'job') {
      const isFreelance = item.job_type === 'freelance';
      
      return (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.03 }}
          onClick={() => {
            handleItemClick(item, 'job');
            navigate(createPageUrl("JobDetail") + "?id=" + item.id);
          }}
          className="cursor-pointer mb-4"
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all overflow-hidden bg-white/80 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                {item.category && (
                <Badge variant="outline" className="text-xs">{item.category.replace(/_/g, " ")}</Badge>
              )}
                {item.affiliate_enabled && (
                  <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-0">
                    <Share2 className="w-3 h-3 mr-1" />
                    Earn {item.affiliate_commission_rate}%
                  </Badge>
                )}
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2">
                {item.title}
              </h3>
              <div className="flex items-center justify-between mb-3">
                {isFreelance ? (
                  <p className="text-2xl font-bold text-green-600">
                    ${item.budget?.toLocaleString() || 0}
                  </p>
                ) : (
                  <p className="text-lg font-bold text-blue-600">
                    {item.salary_range && (item.salary_range.min > 0 || item.salary_range.max > 0) 
                      ? `$${item.salary_range.min?.toLocaleString()} - $${item.salary_range.max?.toLocaleString()}`
                      : '$0'}
                  </p>
                )}
                <Badge variant="outline" className="text-xs">{item.experience_level}</Badge>
              </div>
              <p className="text-xs text-slate-600">
                {isFreelance ? `${item.payment_type === 'hourly' ? 'Hourly' : 'Fixed'} • ${item.currency || 'USD'}` 
                : `${item.salary_range?.period || 'yearly'} • ${item.job_location || 'Remote'}`}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    return null;
  };

  const mixedFeed = createMixedFeed();

  // The existing ScrollableSection component, now only used for desktop
  const ScrollableSection = ({ title, items, icon: Icon, viewAllUrl, itemRenderer, sectionRef }) => {
    if (items.length === 0) return null;

    const firstRow = items.slice(0, Math.min(6, Math.ceil(items.length / 2)));
    const secondRow = items.slice(Math.min(6, Math.ceil(items.length / 2)));

    return (
      <div ref={sectionRef} className="scroll-mt-24 mb-8">
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-4 px-4 md:px-6">
            <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
              <div className="w-9 h-9 md:w-10 md:h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 md:w-5 md:h-5 text-indigo-600" />
              </div>
              <span className="line-clamp-1 font-bold">{title}</span>
            </CardTitle>
            <Button
              onClick={() => navigate(viewAllUrl)}
              variant="ghost"
              size="sm"
              className="text-indigo-600 hover:text-indigo-700 text-sm flex-shrink-0"
            >
              View All
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-6 p-0">
            {/* First Row - Larger Cards */}
            {firstRow.length > 0 && (
              <div className="w-full overflow-hidden">
                <div className="flex gap-4 md:gap-6 overflow-x-auto px-4 md:px-6 pb-4 scrollbar-hide snap-x snap-mandatory">
                  {firstRow.map((item, idx) => (
                    <div 
                      key={item.id} 
                      className="flex-shrink-0 w-[85vw] sm:w-[70vw] md:w-[45vw] lg:w-[30vw] xl:w-96 snap-center"
                    >
                      {itemRenderer(item, idx, false)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Second Row - Smaller Cards */}
            {secondRow.length > 0 && (
              <div className="w-full overflow-hidden">
                <div className="flex gap-3 md:gap-4 overflow-x-auto px-4 md:px-6 pb-4 scrollbar-hide snap-x snap-mandatory">
                  {secondRow.map((item, idx) => (
                    <div 
                      key={item.id} 
                      className="flex-shrink-0 w-[70vw] sm:w-[55vw] md:w-[35vw] lg:w-[23vw] xl:w-80 snap-center"
                    >
                      {itemRenderer(item, idx, true)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };


  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
        {/* Skeleton for mobile */}
        <div className="lg:hidden max-w-2xl mx-auto">
          <Skeleton className="h-20 w-3/4 mb-6" />
          <Skeleton className="h-40 w-full mb-6" />
          <Skeleton className="h-64 w-full mb-4" />
          <Skeleton className="h-64 w-full mb-4" />
          <Skeleton className="h-64 w-full" />
        </div>
        {/* Skeleton for desktop */}
        <div className="hidden lg:block max-w-7xl mx-auto">
          <Skeleton className="h-32 w-full mb-8" />
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full mt-8" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 overflow-x-hidden pb-20 lg:pb-0">
      {/* Mobile Layout (LinkedIn-style vertical feed) */}
      <div className="lg:hidden">
        
        <div className="w-full mx-auto px-4 py-4 max-w-2xl">
          {/* Welcome Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="flex items-start gap-3 mb-2">
              <Sparkles className="w-6 h-6 text-indigo-600 flex-shrink-0" />
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-slate-900">
                  {currentUser ? `Welcome back, ${currentUser.full_name?.split(' ')[0] || 'User'}!` : 'Welcome to TodayNews'}
                </h1>
                <p className="text-slate-600 text-sm mt-1">
                  {currentUser 
                    ? 'Your personalized feed' 
                    : 'Discover trending content'}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Quick Stats - Collapsible on Mobile */}
          {currentUser && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6"
            >
              <button
                onClick={() => setShowStats(!showStats)}
                className="w-full mb-3 p-3 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-indigo-100 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  <span className="font-semibold text-slate-900">Quick Stats</span>
                </div>
                <ChevronRight className={`w-5 h-5 text-slate-600 transition-transform ${showStats ? 'rotate-90' : ''}`} />
              </button>

              {showStats && (
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                    <CardContent className="p-3 text-center">
                      <Newspaper className="w-6 h-6 mx-auto mb-1" />
                      <p className="text-2xl font-bold">{recommendations.articles.length}</p>
                      <p className="text-xs opacity-90">Articles</p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-pink-500 to-rose-600 text-white">
                    <CardContent className="p-3 text-center">
                      <ShoppingCart className="w-6 h-6 mx-auto mb-1" />
                      <p className="text-2xl font-bold">{recommendations.products.length}</p>
                      <p className="text-xs opacity-90">Products</p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
                    <CardContent className="p-3 text-center">
                      <GraduationCap className="w-6 h-6 mx-auto mb-1" />
                      <p className="text-2xl font-bold">{recommendations.courses.length}</p>
                      <p className="text-xs opacity-90">Courses</p>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                    <CardContent className="p-3 text-center">
                      <Briefcase className="w-6 h-6 mx-auto mb-1" />
                      <p className="text-2xl font-bold">{recommendations.jobs.length}</p>
                      <p className="text-xs opacity-90">Jobs</p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </motion.div>
          )}

          {/* Guest CTA */}
          {!currentUser && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6"
            >
              <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white">
                <CardContent className="p-6 text-center">
                  <h3 className="text-xl font-bold mb-2">Get Personalized Recommendations</h3>
                  <p className="text-white/90 mb-4 text-sm">
                    Sign in to get content tailored to your interests
                  </p>
                  <Button
                    onClick={async () => {
                      try {
                        await base44.auth.redirectToLogin(window.location.href);
                      } catch (error) {
                        console.error("Login error:", error);
                      }
                    }}
                    size="lg"
                    className="bg-white text-indigo-600 hover:bg-white/90 font-semibold"
                  >
                    Sign In Now
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Vertical Feed for Mobile */}
          <div className="space-y-4">
            {mixedFeed.map((item, index) => renderFeedItem(item, index))}
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav currentPage="Dashboard" />
      </div>

      {/* Desktop Layout (Original horizontal scroll) */}
      <div className="hidden lg:block">
        <div className="w-full max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-4 md:py-8">
          {/* Welcome Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 md:mb-8"
          >
            <div className="flex items-start gap-3 mb-2">
              <Sparkles className="w-6 h-6 md:w-8 md:h-8 text-indigo-600 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent break-words leading-tight">
                  {currentUser ? `Welcome back, ${currentUser.full_name?.split(' ')[0] || 'User'}!` : 'Welcome to TodayNews'}
                </h1>
                <p className="text-slate-600 text-sm md:text-base mt-1">
                  {currentUser 
                    ? 'Here are your personalized recommendations' 
                    : 'Discover trending content'}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Quick Stats - Only show for logged in users */}
          {currentUser && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 md:mb-8"
            >
              {/* Mobile Toggle Button (hidden on desktop) */}
              <button
                onClick={() => setShowStats(!showStats)}
                className="md:hidden w-full mb-3 p-3 bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-indigo-100 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  <span className="font-semibold text-slate-900">Quick Stats</span>
                </div>
                <ChevronRight className={`w-5 h-5 text-slate-600 transition-transform ${showStats ? 'rotate-90' : ''}`} />
              </button>

              {/* Stats Grid - Always visible on desktop */}
              <div className={`block`}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  <button
                    onClick={() => {
                      scrollToSection(articlesRef);
                      setShowStats(false);
                    }}
                    className="text-left transition-transform active:scale-95 md:hover:scale-105"
                  >
                    <Card className="border-0 shadow-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white cursor-pointer h-full">
                      <CardContent className="p-4 text-center">
                        <Newspaper className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2" />
                        <p className="text-xl md:text-2xl font-bold">{recommendations.articles.length}</p>
                        <p className="text-xs opacity-90">For You</p>
                      </CardContent>
                    </Card>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection(productsRef);
                      setShowStats(false);
                    }}
                    className="text-left transition-transform active:scale-95 md:hover:scale-105"
                  >
                    <Card className="border-0 shadow-lg bg-gradient-to-br from-pink-500 to-rose-600 text-white cursor-pointer h-full">
                      <CardContent className="p-4 text-center">
                        <ShoppingCart className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2" />
                        <p className="text-xl md:text-2xl font-bold">{recommendations.products.length}</p>
                        <p className="text-xs opacity-90">Products</p>
                      </CardContent>
                    </Card>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection(coursesRef);
                      setShowStats(false);
                    }}
                    className="text-left transition-transform active:scale-95 md:hover:scale-105"
                  >
                    <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-cyan-600 text-white cursor-pointer h-full">
                      <CardContent className="p-4 text-center">
                        <GraduationCap className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2" />
                        <p className="text-xl md:text-2xl font-bold">{recommendations.courses.length}</p>
                        <p className="text-xs opacity-90">Courses</p>
                      </CardContent>
                    </Card>
                  </button>

                  <button
                    onClick={() => {
                      scrollToSection(jobsRef);
                      setShowStats(false);
                    }}
                    className="text-left transition-transform active:scale-95 md:hover:scale-105"
                  >
                    <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white cursor-pointer h-full">
                      <CardContent className="p-4 text-center">
                        <Briefcase className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2" />
                        <p className="text-xl md:text-2xl font-bold">{recommendations.jobs.length}</p>
                        <p className="text-xs opacity-90">Jobs</p>
                      </CardContent>
                    </Card>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Guest CTA - Show for non-logged in users */}
          {!currentUser && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 md:mb-8"
            >
              <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white">
                <CardContent className="p-6 md:p-8 text-center">
                  <h3 className="text-xl md:text-2xl font-bold mb-2">Get Personalized Recommendations</h3>
                  <p className="text-white/90 mb-4 text-sm md:text-lg">
                    Sign in to get content tailored to your interests
                  </p>
                  <Button
                    onClick={async () => {
                      try {
                        await base44.auth.redirectToLogin(window.location.href);
                      } catch (error) {
                        console.error("Login error:", error);
                      }
                    }}
                    size="lg"
                    className="bg-white text-indigo-600 hover:bg-white/90 font-semibold"
                  >
                    Sign In Now
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Personalized Sections - Desktop horizontal scroll */}
          <div className="space-y-8">
            {/* Articles */}
            <ScrollableSection
              title="News Updates"
              items={recommendations.articles}
              icon={Newspaper}
              viewAllUrl={createPageUrl("MyLibrary")}
              sectionRef={articlesRef}
              itemRenderer={(article, idx, isSmall) => (
                <motion.div
                  key={article.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="cursor-pointer h-full"
                  onClick={() => {
                    handleItemClick(article, 'article');
                    navigate(createPageUrl("ArticleView") + "?id=" + article.id);
                  }}
                >
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                    <CardContent className={isSmall ? "p-3" : "p-4"}>
                      {article.image_url && (
                        <img 
                          src={article.image_url} 
                          alt={article.title} 
                          className={`w-full object-cover rounded-lg mb-3 ${isSmall ? 'h-32' : 'h-48'}`} 
                        />
                      )}
                      {article.category && (
                        <Badge variant="outline" className="mb-2 text-xs">{article.category}</Badge>
                      )}
                      <h3 className={`font-bold text-slate-900 line-clamp-2 mb-2 leading-tight ${isSmall ? 'text-sm' : 'text-base'}`}>
                        {article.title}
                      </h3>
                      <p className={`text-slate-600 line-clamp-2 mb-3 ${isSmall ? 'text-xs' : 'text-sm'}`}>
                        {article.summary}
                      </p>
                      <div className="flex items-center gap-3 text-slate-500 text-xs">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {article.reading_time}m
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {article.views_count || 0}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            />

            {/* Products */}
            <ScrollableSection
              title="Great Deals - Check it out"
              items={recommendations.products}
              icon={ShoppingCart}
              viewAllUrl={createPageUrl("EcommerceHub")}
              sectionRef={productsRef}
              itemRenderer={(product, idx, isSmall) => (
                <motion.div
                  key={product.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="cursor-pointer h-full relative"
                  onClick={() => {
                    handleItemClick(product, 'product');
                    navigate(createPageUrl("ProductDetail") + "?id=" + product.id);
                  }}
                >
                  {product.affiliate_enabled && (
                    <div className="absolute top-2 right-2 z-10">
                      <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-lg flex items-center gap-1 text-xs px-2 py-1">
                        <Share2 className="w-3 h-3" />
                        Earn {product.affiliate_commission_rate}%
                      </Badge>
                    </div>
                  )}
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                    <CardContent className={isSmall ? "p-3" : "p-4"}>
                      {product.images && product.images[0] && (
                        <img 
                          src={product.images[0]} 
                          alt={product.name} 
                          className={`w-full object-cover rounded-lg mb-3 ${isSmall ? 'h-32' : 'h-48'}`} 
                        />
                      )}
                      <h3 className={`font-bold text-slate-900 line-clamp-2 mb-2 leading-tight ${isSmall ? 'text-sm' : 'text-base'}`}>
                        {product.name}
                      </h3>
                      <p className={`font-bold text-pink-600 mb-2 ${isSmall ? 'text-lg' : 'text-2xl'}`}>
                        {product.currency_symbol}{product.price}
                      </p>
                      <div className="flex items-center gap-1">
                        <Star className={`fill-amber-500 text-amber-500 ${isSmall ? 'w-3 h-3' : 'w-4 h-4'}`} />
                        <span className="text-sm">{product.rating?.toFixed(1) || 'New'}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            />

            {/* Courses */}
            <ScrollableSection
              title="Daily Learnings"
              items={recommendations.courses}
              icon={GraduationCap}
              viewAllUrl={createPageUrl("CoursesHub")}
              sectionRef={coursesRef}
              itemRenderer={(course, idx, isSmall) => (
                <motion.div
                  key={course.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="cursor-pointer h-full relative"
                  onClick={() => {
                    handleItemClick(course, 'course');
                    navigate(createPageUrl("CourseDetail") + "?id=" + course.id);
                  }}
                >
                  {course.affiliate_enabled && (
                    <div className="absolute top-2 right-2 z-10">
                      <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-lg flex items-center gap-1 text-xs px-2 py-1">
                        <Share2 className="w-3 h-3" />
                        Earn {course.affiliate_commission_rate}%
                      </Badge>
                    </div>
                  )}
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                    <CardContent className={isSmall ? "p-3" : "p-4"}>
                      {course.thumbnail_url && (
                        <img 
                          src={course.thumbnail_url} 
                          alt={course.title} 
                          className={`w-full object-cover rounded-lg mb-3 ${isSmall ? 'h-32' : 'h-48'}`} 
                        />
                      )}
                      <Badge className="mb-2 text-xs">{course.level}</Badge>
                      <h3 className={`font-bold text-slate-900 line-clamp-2 mb-2 leading-tight ${isSmall ? 'text-sm' : 'text-base'}`}>
                        {course.title}
                      </h3>
                      <p className={`font-bold text-indigo-600 mb-2 ${isSmall ? 'text-lg' : 'text-2xl'}`}>
                        {course.currency_symbol}{course.price}
                      </p>
                      <div className="flex items-center gap-1">
                        <Star className={`fill-amber-500 text-amber-500 ${isSmall ? 'w-3 h-3' : 'w-4 h-4'}`} />
                        <span className="text-sm">{course.rating?.toFixed(1) || 'New'}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            />

            {/* Jobs */}
            <ScrollableSection
              title="Opportunities for You"
              items={recommendations.jobs}
              icon={Briefcase}
              viewAllUrl={createPageUrl("JobsHub")}
              sectionRef={jobsRef}
              itemRenderer={(job, idx, isSmall) => {
                const isFreelance = job.job_type === 'freelance';
                
                return (
                  <motion.div
                    key={job.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="cursor-pointer h-full relative"
                    onClick={() => {
                      handleItemClick(job, 'job');
                      navigate(createPageUrl("JobDetail") + "?id=" + job.id);
                    }}
                  >
                    {job.affiliate_enabled && (
                      <div className="absolute top-2 right-2 z-10">
                        <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-lg flex items-center gap-1 text-xs px-2 py-1">
                          <Share2 className="w-3 h-3" />
                          Earn {job.affiliate_commission_rate}%
                        </Badge>
                      </div>
                    )}
                    <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                      <CardContent className={isSmall ? "p-3" : "p-4"}>
                        {job.category && (
                          <Badge variant="outline" className="mb-2 text-xs">{job.category.replace(/_/g, " ")}</Badge>
                        )}
                        <h3 className={`font-bold text-slate-900 line-clamp-2 mb-2 leading-tight ${isSmall ? 'text-sm' : 'text-base'}`}>
                          {job.title}
                        </h3>
                        <div className="flex items-center justify-between mb-2">
                          {isFreelance ? (
                            <p className={`font-bold text-green-600 ${isSmall ? 'text-lg' : 'text-2xl'}`}>
                              ${job.budget?.toLocaleString() || 0}
                            </p>
                          ) : (
                            <p className={`font-bold text-blue-600 ${isSmall ? 'text-base' : 'text-lg'}`}>
                              {job.salary_range && (job.salary_range.min > 0 || job.salary_range.max > 0)
                                ? `$${job.salary_range.min?.toLocaleString()} - $${job.salary_range.max?.toLocaleString()}`
                                : '$0'}
                            </p>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {job.experience_level}
                          </Badge>
                        </div>
                        <p className="text-slate-600 text-xs">
                          {isFreelance 
                            ? `${job.payment_type === 'hourly' ? 'Hourly' : 'Fixed'} • ${job.currency || 'USD'}`
                            : `${job.salary_range?.period || 'yearly'} • ${job.job_location || 'Remote'}`}
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              }}
            />
          </div>
        </div>
      </div>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}