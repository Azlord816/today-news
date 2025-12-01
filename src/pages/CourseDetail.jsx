import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, GraduationCap, Star, BookOpen, Edit, Heart, Users, Clock, Video, Calendar, Share2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import format from "date-fns/format";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import PaymentModal from "../components/shared/PaymentModal";
import RatingsSummary from "../components/reviews/RatingsSummary";
import ReviewForm from "../components/reviews/ReviewForm";
import ReviewList from "../components/reviews/ReviewList";
import SocialShare from "../components/shared/SocialShare";
import EmbeddedLiveChat from "../components/shared/EmbeddedLiveChat";
import VideoPlayer from "../components/courses/VideoPlayer";
import QuizTaker from "../components/courses/QuizTaker";
import trackActivity from "../components/shared/ActivityTracker";
import AffiliateApplicationModal from "../components/shared/AffiliateApplicationModal";
import RelatedCourses from "../components/courses/RelatedCourses";
import ContactSellerButton from "../components/shared/ContactSellerButton";
import OwnerProfileCard from "../components/shared/OwnerProfileCard";
import { CourseNotifications } from "@/components/shared/NotificationService";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { sanitizeHTML } from "@/components/shared/DataValidator";
import { calculateAndRecordCommission } from "@/components/shared/AffiliateCommissionService";

async function sendEnrollmentNotification(order, course) {
  try {
    await CourseNotifications.newEnrollment(order, course, course.created_by);
    console.log("✅ Enrollment notifications sent successfully");
  } catch (error) {
    console.error("Error sending enrollment notifications:", error);
  }
}

const categoryColors = {
  programming: "bg-blue-100 text-blue-700",
  business: "bg-emerald-100 text-emerald-700",
  design: "bg-purple-100 text-purple-700",
  marketing: "bg-pink-100 text-pink-700",
  data_science: "bg-indigo-100 text-indigo-700",
  language: "bg-amber-100 text-amber-700",
  music: "bg-rose-100 text-rose-700",
  photography: "bg-cyan-100 text-cyan-700",
  fitness: "bg-green-100 text-green-700",
  other: "bg-slate-100 text-slate-700"
};

const levelColors = {
  beginner: "bg-green-100 text-green-700",
  intermediate: "bg-yellow-100 text-yellow-700",
  advanced: "bg-red-100 text-red-700",
  all_levels: "bg-blue-100 text-blue-700",
};

export default function CourseDetail() {
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null); 
  const [selectedSessionForQuiz, setSelectedSessionForQuiz] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false); // Renamed from showAffiliateModal
  const [myAffiliateCode, setMyAffiliateCode] = useState(null); // New state

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);

    try {
      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        console.log("User not logged in");
      }

      const urlParams = new URLSearchParams(window.location.search);
      const courseId = urlParams.get("id");
      const refParam = urlParams.get("ref");

      // CRITICAL: Store referral code in localStorage for conversion tracking
      if (refParam) {
        console.log("🔗 Affiliate link clicked with code:", refParam);
        const referralData = {
          code: refParam,
          courseId: courseId,
          timestamp: Date.now(),
          expiryDays: 30
        };
        localStorage.setItem(`affiliate_ref_${courseId}`, JSON.stringify(referralData));
        console.log("💾 Stored referral code in localStorage");
      }

      if (!courseId) {
        navigate(createPageUrl("CoursesHub"));
        return;
      }

      const data = await base44.entities.Course.list();
      const foundCourse = data.find(c => c.id === courseId);

      if (!foundCourse) {
        alert("Course not found");
        navigate(createPageUrl("CoursesHub"));
        return;
      }

      if (!user && !foundCourse.admin_approved) {
        alert("This course is not available");
        navigate(createPageUrl("CoursesHub"));
        return;
      }

      setCourse(foundCourse);

      // Load affiliate link if user is approved affiliate
      if (user && foundCourse.affiliate_enabled && foundCourse.affiliate_approved) {
        console.log("🔍 Checking for affiliate links on course...");
        try {
          const allLinks = await base44.entities.AffiliateLink.list();
          
          const myLink = allLinks.find(
            l => l.affiliate_email === user.email && 
                 l.item_id === foundCourse.id &&
                 l.item_type === 'course' &&
                 l.active
          );
          
          if (myLink) {
            console.log("✅ Found my affiliate link for course!", myLink.code);
            setMyAffiliateCode(myLink.code);
          } else {
            console.log("❌ No affiliate link found for this course");
          }
        } catch (error) {
          console.error("Error loading affiliate link:", error);
        }
      }

      // Set default video (only for intro, sessions locked until enrolled)
      if (foundCourse.video_url) {
        setSelectedVideo({
          url: foundCourse.video_url,
          title: `${foundCourse.title} - Introduction`,
          type: "intro"
        });
      }

      // Pre-select the first session with quiz questions for the quiz tab
      if (foundCourse.live_sessions && foundCourse.live_sessions.length > 0) {
          const firstQuizSessionIndex = foundCourse.live_sessions.findIndex(s => s.quiz_questions && s.quiz_questions.length > 0);
          if (firstQuizSessionIndex !== -1) {
              setSelectedSessionForQuiz(firstQuizSessionIndex);
          }
      }

      // Track view activity
      if (user) {
        await trackActivity("viewed", "course", foundCourse.id, foundCourse.title);
      }
    } catch (error) {
      if (error.response?.status === 429) {
        alert("Too many requests. Please wait a moment and refresh the page.");
      } else {
        console.error("Error loading data:", error);
        alert("Failed to load course. Please try again.");
        navigate(createPageUrl("CoursesHub"));
      }
    }

    setIsLoading(false);
  };

  const isOwner = currentUser && course && course.created_by === currentUser.email;
  const isEnrolled = currentUser && course && course.enrolled_students?.some(s => s.user_email === currentUser.email);
  const userHasReviewed = course?.reviews?.some(r => r.user_email === currentUser?.email);
  const isLikedByUser = course?.liked_by?.includes(currentUser?.email);
  const userQuizResults = course?.enrolled_students?.find(s => s.user_email === currentUser?.email)?.quiz_results || [];
  const isAffiliate = myAffiliateCode !== null;


  const handleEnrollNow = () => {
    if (!currentUser) {
      alert("Please log in to enroll in this course");
      return;
    }
    setShowPayment(true);
  };

  const handlePaymentSuccess = async (paymentData) => {
    console.log("🔄 Starting enrollment process...", { paymentData });
    
    let createdOrderNumber = null;
    
    try {
      const priceCents = Math.round((course.price || 0) * 100);

      // Get dynamic platform fee from settings
      let platformFeeRate = 0.05; // default 5%
      try {
        const feeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'seller_fee_course' });
        if (feeSettings.length > 0) {
          platformFeeRate = parseFloat(feeSettings[0].setting_value) / 100;
        }
      } catch (error) {
        console.log("Using default platform fee");
      }
      const platformFeeCents = Math.round(priceCents * platformFeeRate);

      console.log("📝 Creating order data...");
      const orderData = {
        order_number: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        buyer_email: currentUser.email,
        buyer_name: currentUser.full_name,
        seller_email: course.created_by,
        seller_name: course.instructor,
        item_id: course.id,
        item_type: 'course',
        item_name: course.title,
        quantity: 1,
        unit_price_cents: priceCents,
        subtotal_cents: priceCents,
        total_amount_cents: priceCents,
        currency: course.currency || "USD",
        status: 'paid',
        escrow_status: 'held',
        release_type: 'instant',
        escrow_amount_cents: priceCents,
        platform_fee_cents: platformFeeCents,
        seller_payout_cents: priceCents - platformFeeCents, // Will be adjusted if affiliate commission exists
        payment_intent_id: paymentData.payment_intent_id || 'mock_intent',
        payment_provider: paymentData.payment_provider || 'stripe',
        payment_gateway_used: paymentData.payment_gateway_used,
        paid_at: new Date().toISOString()
      };

      createdOrderNumber = orderData.order_number;

      // Get auto-release duration
      let autoReleaseDays = 7;
      try {
        const settings = await base44.entities.PlatformSettings.filter({ setting_key: 'course_escrow_days' });
        if (settings.length > 0) {
          autoReleaseDays = parseInt(settings[0].setting_value) || 7;
        }
      } catch (error) {
        console.log("Using default auto-release duration:", error);
      }

      const autoReleaseDate = new Date();
      autoReleaseDate.setDate(autoReleaseDate.getDate() + autoReleaseDays);
      orderData.auto_release_at = autoReleaseDate.toISOString();

      let effectiveAffiliateCommissionRate = 0;

      // Check for affiliate referral
      const affiliateCode = new URLSearchParams(window.location.search).get('ref');
      if (affiliateCode && course.affiliate_enabled && course.affiliate_approved) {
        try {
          const allAffiliates = await base44.entities.Affiliate.list();
          const affiliate = allAffiliates.find(
            a => a.referral_code === affiliateCode &&
                 a.item_id === course.id &&
                 a.item_type === 'course' &&
                 a.status === 'approved'
          );

          if (affiliate) {
            effectiveAffiliateCommissionRate = affiliate.commission_rate;
            const commissionCents = Math.round(priceCents * (effectiveAffiliateCommissionRate / 100));

            // Get affiliate platform fee
            let affiliateFeeRate = 0.10; // default 10%
            try {
              const affFeeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'affiliate_fee_course' });
              if (affFeeSettings.length > 0) {
                affiliateFeeRate = parseFloat(affFeeSettings[0].setting_value) / 100;
              }
            } catch (error) {
              console.log("Using default affiliate fee");
            }
            const affiliatePlatformFeeCents = Math.round(commissionCents * affiliateFeeRate);

            orderData.affiliate_email = affiliate.affiliate_email;
            orderData.affiliate_name = affiliate.affiliate_name;
            orderData.affiliate_link_id = affiliateCode;
            orderData.affiliate_commission_cents = commissionCents - affiliatePlatformFeeCents; // Net to affiliate
            orderData.affiliate_platform_fee_cents = affiliatePlatformFeeCents;

            // CRITICAL: Adjust seller payout to deduct affiliate commission (gross)
            orderData.seller_payout_cents = priceCents - platformFeeCents - commissionCents;
          }
        } catch (error) {
          console.error("Error processing affiliate:", error);
        }
      }

      console.log("💾 Creating order record...");
      const newOrder = await base44.entities.Order.create(orderData);
      console.log("✅ Order created:", newOrder.id);

      // Record affiliate commission if applicable
      if (orderData.affiliate_email && orderData.affiliate_commission_cents && orderData.affiliate_commission_cents > 0) {
        try {
          console.log("💰 Recording affiliate commission...");
          await calculateAndRecordCommission({
            order: newOrder,
            affiliateEmail: orderData.affiliate_email,
            affiliateLinkId: orderData.affiliate_link_id,
            commissionRate: effectiveAffiliateCommissionRate
          });
          console.log("✅ Affiliate commission recorded");
        } catch (error) {
          console.error("Error recording affiliate commission:", error);
        }
      }

      console.log("👥 Updating enrolled students...");
      const enrolledStudents = course.enrolled_students || [];
      
      // Check if already enrolled (safety check)
      const alreadyEnrolled = enrolledStudents.some(s => s.user_email === currentUser.email);
      
      if (!alreadyEnrolled) {
        enrolledStudents.push({
          user_email: currentUser.email,
          user_name: currentUser.full_name,
          enrolled_date: new Date().toISOString(),
          payment_status: "completed",
          quiz_results: []
        });

        console.log("💾 Updating course with new enrollment...");
        await base44.entities.Course.update(course.id, {
          enrolled_count: enrolledStudents.length,
          enrolled_students: enrolledStudents
        });
        console.log("✅ Course updated with enrollment");
      } else {
        console.log("⚠️ User already enrolled, skipping enrollment update");
      }

      console.log("📧 Sending enrollment notifications...");
      await sendEnrollmentNotification(newOrder, course);

      console.log("📊 Tracking activity...");
      await trackActivity("enrolled", "course", course.id, course.title);

      console.log("✅ Enrollment complete!");
      alert(`🎉 Successfully enrolled in ${course.title}!\n\nYou now have full access to all course content.\n\n📚 View your enrollment details in "My Orders" page.`);

      setShowPayment(false);
      // isEnrolled is now a derived state, will update on reloadData
      
      // Reload data to reflect enrollment
      console.log("🔄 Reloading course data...");
      await loadData();

    } catch (error) {
      console.error("❌ Enrollment error:", error);
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        response: error.response
      });
      
      alert(`⚠️ Payment was successful, but there was an issue with enrollment.\n\nError: ${error.message}\n\nPlease contact support with Order ID: ${createdOrderNumber || 'N/A'}`);
    }
  };

  const handleLike = async () => {
    if (!currentUser) {
      alert("Please log in to like this course");
      return;
    }

    try {
      const likedBy = course.liked_by || [];
      const isLiked = likedBy.includes(currentUser.email);

      let updatedLikedBy;
      let updatedCount;

      if (isLiked) {
        updatedLikedBy = likedBy.filter(email => email !== currentUser.email);
        updatedCount = Math.max(0, (course.likes_count || 0) - 1);
      } else {
        updatedLikedBy = [...likedBy, currentUser.email];
        updatedCount = (course.likes_count || 0) + 1;
        await trackActivity("liked", "course", course.id, course.title);
      }

      await base44.entities.Course.update(course.id, {
        liked_by: updatedLikedBy,
        likes_count: updatedCount
      });

      setCourse({...course, liked_by: updatedLikedBy, likes_count: updatedCount});
    } catch (error) {
      console.error("Like error:", error);
    }
  };

  const handleShare = async () => {
    try {
      const updatedCount = (course.shares_count || 0) + 1;
      await base44.entities.Course.update(course.id, {
        shares_count: updatedCount
      });
      setCourse({...course, shares_count: updatedCount});

      if (currentUser) {
        await trackActivity("shared", "course", course.id, course.title);
      }
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const handleSubmitReview = async (reviewData) => {
    if (!currentUser) {
      alert("Please log in to submit a review");
      return;
    }

    setIsSubmittingReview(true);
    try {
      const reviews = course.reviews || [];
      const newReview = {
        ...reviewData,
        user_email: currentUser.email,
        user_name: currentUser.full_name,
        verified_enrollment: isEnrolled,
        created_date: new Date().toISOString(),
        helpful_votes: 0
      };

      reviews.push(newReview);

      const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = reviews.length > 0 ? (totalRating / reviews.length) : 0;

      await base44.entities.Course.update(course.id, {
        reviews: reviews,
        reviews_count: reviews.length,
        rating: parseFloat(avgRating.toFixed(1))
      });
      
      setCourse({
        ...course,
        reviews: reviews,
        reviews_count: reviews.length,
        rating: parseFloat(avgRating.toFixed(1))
      });

      alert("Review submitted successfully!");
      setShowReviewForm(false);

    } catch (error) {
      console.error("Review error:", error);
      alert("Failed to submit review");
    }
    setIsSubmittingReview(false);
  };

  const handleHelpfulVote = async (reviewIndex) => {
    try {
      const reviews = [...(course.reviews || [])];
      reviews[reviewIndex].helpful_votes = (reviews[reviewIndex].helpful_votes || 0) + 1;

      await base44.entities.Course.update(course.id, { reviews });
      setCourse({ ...course, reviews });
    } catch (error) {
      console.error("Vote error:", error);
      alert("Failed to record vote");
    }
  };

  const handleInstructorResponse = async (reviewIndex, response) => {
    try {
      const reviews = [...(course.reviews || [])];
      reviews[reviewIndex].instructor_response = response;
      reviews[reviewIndex].instructor_response_date = new Date().toISOString();

      await base44.entities.Course.update(course.id, { reviews });
      setCourse({ ...course, reviews });
    } catch (error) {
      console.error("Response error:", error);
      alert("Failed to submit response");
    }
  };

  const handleQuizSubmit = async (results) => {
    if (!currentUser || selectedSessionForQuiz === null) return;

    const sessionToSubmit = course.live_sessions[selectedSessionForQuiz];
    if (!sessionToSubmit) {
      console.error("Session not found for quiz submission at index:", selectedSessionForQuiz);
      return;
    }

    try {
      const enrolledStudents = [...(course.enrolled_students || [])];
      const studentIndex = enrolledStudents.findIndex(s => s.user_email === currentUser.email);

      if (studentIndex >= 0) {
        const quizResults = enrolledStudents[studentIndex].quiz_results || [];
        // Ensure each result entry has a session_id
        const newResult = { ...results, session_id: sessionToSubmit.session_id || `session-${selectedSessionForQuiz}` };
        quizResults.push(newResult);
        enrolledStudents[studentIndex].quiz_results = quizResults;

        await base44.entities.Course.update(course.id, { enrolled_students: enrolledStudents });

        // Track quiz activity
        await trackActivity("completed_quiz", "course", course.id, `${course.title} - ${sessionToSubmit.title}`);
      }
    } catch (error) {
      console.error("Quiz submit error:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-blue-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-12 w-48 mb-8" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-blue-50 p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Course not found</p>
          <Button
            onClick={() => navigate(createPageUrl("CoursesHub"))}
            className="mt-4"
          >
            Back to Courses
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("CoursesHub"))}
            className="rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Courses
          </Button>

          {isOwner && (
            <Button
              variant="outline"
              onClick={() => navigate(createPageUrl("EditCourse") + "?id=" + course.id)}
              className="rounded-xl border-2"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Course
            </Button>
          )}
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Video/Presentation Area - LARGE TOP SECTION */}
          <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm overflow-hidden">
            <div className="h-[500px] md:h-[600px]">
              {isEnrolled || isOwner || selectedVideo?.type === "intro" ? (
                <VideoPlayer
                  videoUrl={selectedVideo?.url}
                  title={selectedVideo?.title}
                  type={selectedVideo?.type}
                />
              ) : (
                <div className="h-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center">
                  <div className="text-center p-8">
                    <GraduationCap className="w-24 h-24 text-white/80 mx-auto mb-6" />
                    <h3 className="text-3xl font-bold text-white mb-4">Enroll to Access Content</h3>
                    <p className="text-white/90 text-lg mb-8">This course content is available only to enrolled students</p>
                    <Button
                      onClick={handleEnrollNow}
                      size="lg"
                      className="bg-white text-purple-600 hover:bg-white/90 h-14 px-8 text-lg font-semibold"
                    >
                      Enroll Now - {formatPrice(course.price || 0, course.currency, course.currency_symbol)}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Video Selector - Below Video */}
            {(isEnrolled || isOwner) && (course.video_url || (course.live_sessions && course.live_sessions.length > 0)) && (
              <div className="p-4 bg-slate-50 border-t border-slate-200">
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {course.video_url && (
                    <Button
                      variant={selectedVideo?.type === "intro" ? "default" : "outline"}
                      onClick={() => {
                        setSelectedVideo({
                          url: course.video_url,
                          title: `${course.title} - Introduction`,
                          type: "intro"
                        });
                        setSelectedSession(null);
                      }}
                      className="rounded-xl flex-shrink-0"
                    >
                      <Video className="w-4 h-4 mr-2" />
                      Intro Video
                    </Button>
                  )}

                  {course.live_sessions?.map((session, idx) => (
                    session.meeting_link && (
                      <Button
                        key={idx}
                        variant={selectedVideo?.url === session.meeting_link ? "default" : "outline"}
                        onClick={() => {
                          setSelectedVideo({
                            url: session.meeting_link,
                            title: session.title || `Session ${idx + 1}`,
                            type: "live"
                          });
                          setSelectedSession(session);
                        }}
                        className="rounded-xl flex-shrink-0"
                      >
                        <Video className="w-4 h-4 mr-2" />
                        {session.title || `Session ${idx + 1}`}
                      </Button>
                    )
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Around the course info section, add affiliate badge */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              {course.category && (
                <Badge className={`${categoryColors[course.category]} border text-xs`}>
                  {course.category}
                </Badge>
              )}
              {course.level && (
                <Badge className={`${levelColors[course.level]} text-xs`}>
                  {course.level}
                </Badge>
              )}
              {course.status === "draft" && isOwner && (
                <Badge variant="outline" className="border-amber-200 text-amber-600 text-xs">
                  Draft
                </Badge>
              )}
              {/* Only show affiliate badge for logged-in users */}
              {currentUser && course.affiliate_enabled && course.affiliate_approved && (
                <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Earn {course.affiliate_commission_rate || 10}%
                </Badge>
              )}
            </div>
          </div>

          {/* Middle Row: Live Discussion + Owner Info */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Live Discussion + Description - Left 2/3 */}
            <div className="lg:col-span-2 space-y-8">
              <EmbeddedLiveChat
                itemId={course.id}
                itemType="course"
                itemTitle={course.title}
                sellerId={course.created_by}
                sellerName={course.instructor}
              />
            </div>

            {/* Right 1/3: Owner Profile Card + Actions */}
            <div className="space-y-6">
              {/* Owner Profile Card */}
              <div className="sticky top-8">
                <OwnerProfileCard
                  ownerEmail={course.created_by}
                  ownerName={course.instructor}
                  ownerType="instructor"
                  currentItemId={course.id}
                  currentUser={currentUser}
                />
              </div>

              {/* Actions Card */}
              {!isOwner && course.status === "published" && (
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    {!isEnrolled ? (
                      <>
                        {/* Price Display with Label */}
                        {course.price && course.price > 0 ? (
                          <div className="text-center pb-4 border-b border-slate-200">
                            <p className="text-sm font-semibold text-slate-600 mb-1">Course Price</p>
                            <p className="text-3xl font-bold text-cyan-600">
                              {formatPrice(course.price, course.currency, course.currency_symbol)}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">One-time payment • {course.currency || 'USD'}</p>
                          </div>
                        ) : (
                          <div className="text-center pb-4 border-b border-slate-200">
                            <p className="text-3xl font-bold text-emerald-600">FREE</p>
                            <p className="text-xs text-slate-600 mt-1">No payment required</p>
                          </div>
                        )}

                        <Button
                          onClick={handleEnrollNow}
                          className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-xl shadow-lg"
                        >
                          <GraduationCap className="w-5 h-5 mr-2" />
                          Enroll Now
                        </Button>
                      </>
                    ) : (
                      <div className="text-center pb-4 border-b border-slate-200">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <GraduationCap className="w-8 h-8 text-green-600" />
                        </div>
                        <p className="text-xl font-bold text-green-600 mb-1">You're Enrolled!</p>
                        <p className="text-sm text-slate-600">Access all course content</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 h-12 rounded-xl border-2"
                        onClick={handleLike}
                      >
                        <Heart className={`w-5 h-5 mr-2 ${isLikedByUser ? 'fill-red-500 text-red-500' : ''}`} />
                        {course.likes_count || 0}
                      </Button>
                      <SocialShare
                        item={course}
                        itemType="course"
                        isAffiliateEnabled={course.affiliate_enabled && course.affiliate_approved}
                        commissionRate={course.affiliate_commission_rate}
                        referralCode={myAffiliateCode}
                        onShare={handleShare}
                        className="flex-1 h-12 rounded-xl border-2"
                      />
                    </div>

                    {course.shares_count > 0 && (
                      <p className="text-xs text-center text-slate-500 mt-1">{course.shares_count} shares</p>
                    )}

                    {course.affiliate_enabled && course.affiliate_approved && !isOwner && !isAffiliate && currentUser && (
                      <div className="mt-3 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl">
                        <div className="flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-semibold text-emerald-900 text-xs mb-1">
                              💰 Earn {course.affiliate_commission_rate}% Commission
                            </p>
                            <p className="text-xs text-emerald-700 mb-2">
                              Share this course and earn money on every enrollment!
                            </p>
                            <Button
                              onClick={() => setShowApplicationModal(true)}
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs"
                            >
                              Become Affiliate
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Contact Instructor - ONLY AFTER ENROLLMENT */}
              {!isOwner && isEnrolled && (
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <ContactSellerButton
                      itemType="course"
                      itemId={course.id}
                      itemTitle={course.title}
                      sellerEmail={course.created_by}
                      sellerName={course.instructor}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Course Content Tabs */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <Tabs defaultValue="about" className="w-full">
                <TabsList className="grid w-full grid-cols-5 mb-6">
                  <TabsTrigger value="about">About</TabsTrigger>
                  <TabsTrigger value="syllabus">Syllabus</TabsTrigger>
                  <TabsTrigger value="sessions">Sessions</TabsTrigger>
                  <TabsTrigger value="content">Tips</TabsTrigger>
                  <TabsTrigger value="quiz">
                    Quiz
                    {isEnrolled && selectedSessionForQuiz !== null && (
                      <Badge className="ml-2 bg-purple-100 text-purple-700">Live</Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="about" className="mt-0">
                  {course.description ? (
                    <div
                      className="prose max-w-none text-slate-700 leading-relaxed break-words"
                      dangerouslySetInnerHTML={{ __html: sanitizeHTML(course.description) }}
                    />
                  ) : (
                    <p className="text-slate-600 text-center py-8">No description available</p>
                  )}
                </TabsContent>

                <TabsContent value="syllabus" className="mt-0">
                  {course.syllabus && course.syllabus.length > 0 ? (
                    <div className="space-y-4">
                      {course.syllabus.map((module, idx) => (
                        <Card key={idx} className="border-2">
                          <CardContent className="p-6">
                            <h4 className="font-bold text-lg text-slate-900 mb-3">
                              Module {idx + 1}: {module.module_title}
                            </h4>
                            <ul className="space-y-2 ml-4">
                              {module.lessons.map((lesson, lessonIdx) => (
                                <li key={lessonIdx} className="flex items-start gap-2 text-slate-700">
                                  <span className="text-cyan-600 mt-1">•</span>
                                  <span>{lesson}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-8">No syllabus available</p>
                  )}
                </TabsContent>

                <TabsContent value="sessions" className="mt-0">
                  {course.live_sessions && course.live_sessions.length > 0 ? (
                    <div className="space-y-3">
                      {course.live_sessions.map((session, idx) => (
                        <Card key={idx} className="border-2 hover:shadow-lg transition-all">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex-1">
                                <h4 className="font-bold text-lg text-slate-900 mb-2">{session.title}</h4>
                                {session.scheduled_date && (
                                  <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
                                    <Calendar className="w-4 h-4 text-cyan-600" />
                                    <span className="font-semibold">
                                      {format(new Date(session.scheduled_date), 'PPP p')}
                                    </span>
                                  </div>
                                )}
                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                  <Clock className="w-4 h-4" />
                                  <span>Duration: {session.duration_minutes} minutes</span>
                                </div>
                                
                                <div className="flex gap-2 mt-3 flex-wrap">
                                  {session.quiz_questions && session.quiz_questions.length > 0 && (
                                    <Badge className="bg-purple-100 text-purple-700">
                                      {session.quiz_questions.length} Quiz Questions
                                    </Badge>
                                  )}
                                  {session.presentation_url && (
                                    <Badge className="bg-indigo-100 text-indigo-700">
                                      📊 Slides Available
                                    </Badge>
                                  )}
                                  {session.recording_url && (
                                    <Badge className="bg-red-100 text-red-700">
                                      🎥 Recording Available
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <Badge variant="outline">Session {idx + 1}</Badge>
                            </div>

                            {(isEnrolled || isOwner) && (
                              <div className="flex gap-2 flex-wrap">
                                {session.meeting_link && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedVideo({
                                        url: session.meeting_link,
                                        title: session.title,
                                        type: "live"
                                      });
                                      setSelectedSession(session);
                                    }}
                                  >
                                    <Video className="w-4 h-4 mr-2" />
                                    Join Live Session
                                  </Button>
                                )}
                                {session.presentation_url && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => window.open(session.presentation_url, '_blank')}
                                    className="border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                                  >
                                    📊 View Slides
                                  </Button>
                                )}
                                {session.recording_url && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedVideo({
                                        url: session.recording_url,
                                        title: `${session.title} (Recording)`,
                                        type: "recording"
                                      });
                                      setSelectedSession(session);
                                    }}
                                    className="border-red-200 text-red-600 hover:bg-red-50"
                                  >
                                    🎥 Watch Recording
                                  </Button>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-8">No live sessions scheduled</p>
                  )}
                </TabsContent>

                <TabsContent value="content" className="mt-0">
                  {course.ai_content_suggestions && course.ai_content_suggestions.length > 0 ? (
                    <div className="space-y-2">
                      {course.ai_content_suggestions.map((suggestion, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-4 bg-cyan-50 rounded-lg">
                          <span className="text-cyan-600 mt-1">✓</span>
                          <span className="text-slate-700">{suggestion}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-600 text-center py-8">No content suggestions available</p>
                  )}
                </TabsContent>

                <TabsContent value="quiz" className="mt-0">
                  {isEnrolled || isOwner ? (
                    <div className="space-y-6">
                      {/* Session Selector */}
                      <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                        <Label className="text-sm font-semibold text-slate-700 mb-2 block">
                          Select Session to Take Quiz
                        </Label>
                        <Select
                          value={selectedSessionForQuiz !== null ? selectedSessionForQuiz.toString() : ""}
                          onValueChange={(value) => setSelectedSessionForQuiz(parseInt(value))}
                        >
                          <SelectTrigger className="h-12 rounded-xl border-2 bg-white">
                            <SelectValue placeholder="Choose a session to take its quiz..." />
                          </SelectTrigger>
                          <SelectContent>
                            {course.live_sessions && course.live_sessions.filter(s => s.quiz_questions && s.quiz_questions.length > 0).length > 0 ? (
                              course.live_sessions.map((session, idx) =>
                                session.quiz_questions && session.quiz_questions.length > 0 && (
                                  <SelectItem key={idx} value={idx.toString()}>
                                    Session {idx + 1}: {session.title || "Untitled"}
                                    <Badge className="ml-2 bg-purple-100 text-purple-700">
                                      {session.quiz_questions.length} Questions
                                    </Badge>
                                  </SelectItem>
                                )
                              )
                            ) : (
                              <SelectItem value="none" disabled>No quizzes available yet</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Quiz Content */}
                      {selectedSessionForQuiz !== null && course.live_sessions[selectedSessionForQuiz]?.quiz_questions?.length > 0 ? (
                        <QuizTaker
                          session={course.live_sessions[selectedSessionForQuiz]}
                          onSubmit={handleQuizSubmit}
                          previousResult={userQuizResults.find(r => r.session_id === course.live_sessions[selectedSessionForQuiz].session_id)}
                        />
                      ) : (
                        <Card className="border-dashed border-2">
                          <CardContent className="flex flex-col items-center justify-center py-12">
                            <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                            <p className="text-slate-600 font-medium mb-2">
                              {selectedSessionForQuiz !== null
                                ? "No quiz available for this session yet"
                                : "Select a Session to Take Quiz"
                              }
                            </p>
                            <p className="text-sm text-slate-500">
                              {selectedSessionForQuiz !== null
                                ? "The instructor hasn't added quiz questions for this session"
                                : "Choose a session from the dropdown above to view its quiz"
                              }
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  ) : (
                    <Card className="border-dashed border-2">
                      <CardContent className="flex flex-col items-center justify-center py-12">
                        <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600 font-medium mb-2">Enroll to Access Quizzes</p>
                        <p className="text-sm text-slate-500 mb-4">Only enrolled students can take quizzes</p>
                        <Button onClick={handleEnrollNow} className="bg-gradient-to-r from-cyan-600 to-blue-600">
                          Enroll Now
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Reviews Section */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm mb-8">
            <CardHeader>
              <CardTitle className="text-2xl">Student Reviews</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="summary">Ratings Summary</TabsTrigger>
                  <TabsTrigger value="reviews">All Reviews ({course.reviews_count || 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="summary">
                  <RatingsSummary reviews={course.reviews || []} />
                </TabsContent>

                <TabsContent value="reviews" className="space-y-6">
                  {currentUser && !userHasReviewed && !showReviewForm && !isOwner && isEnrolled && (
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
                      itemType="course"
                    />
                  )}

                  <ReviewList
                    reviews={course.reviews || []}
                    currentUser={currentUser}
                    isOwner={isOwner}
                    onHelpfulVote={handleHelpfulVote}
                    onSellerResponse={handleInstructorResponse}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Related Courses */}
          <RelatedCourses currentCourse={course} currentUser={currentUser} />
        </motion.div>
      </div>

      {showPayment && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          amount={course.price || 0}
          currency={course.currency || "USD"}
          itemName={course.title}
          itemType="course"
          itemId={course.id}
          sellerId={course.created_by}
          onSuccess={handlePaymentSuccess}
          metadata={{ courseId: course.id }}
          currentUser={currentUser}
        />
      )}

      {showApplicationModal && (
        <AffiliateApplicationModal
          item={course}
          itemType="course"
          isOpen={showApplicationModal}
          onClose={() => setShowApplicationModal(false)}
          onSuccess={() => {
            setShowApplicationModal(false);
            alert("Affiliate application submitted! The instructor will review your application.");
          }}
        />
      )}
    </div>
  );
}