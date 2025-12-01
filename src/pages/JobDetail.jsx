import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Briefcase, Send, Edit, Heart, Eye, Calendar, DollarSign, Clock, Users, TrendingUp, CheckCircle, MapPin, Home, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";


import SocialShare from "../components/shared/SocialShare";
import EmbeddedLiveChat from "../components/shared/EmbeddedLiveChat";
import trackActivity from "../components/shared/ActivityTracker";
import InterviewQuestionnaireModal from "../components/jobs/InterviewQuestionnaireModal";
import ContactSellerButton from "../components/shared/ContactSellerButton";
import OwnerProfileCard from "../components/shared/OwnerProfileCard";
import RelatedJobs from "../components/jobs/RelatedJobs";
import ApplicationsList from "../components/jobs/ApplicationsList";
import EmploymentProcessTracker from "../components/jobs/EmploymentProcessTracker";
import AIResumeAnalysisDashboard from "../components/jobs/AIResumeAnalysisDashboard";
import JobInsightsPanel from "../components/jobs/JobInsightsPanel";
import ResumeUploadModal from "../components/jobs/ResumeUploadModal";
import MilestonePaymentModal from "../components/jobs/MilestonePaymentModal";
import PaymentModal from "../components/shared/PaymentModal";
import FreelancerProposalManager from "../components/jobs/FreelancerProposalManager";
import CandidateOfferCard from "../components/jobs/CandidateOfferCard";
import AffiliateApplicationModal from "../components/shared/AffiliateApplicationModal";
import { formatPrice, formatPriceCents } from "@/components/shared/CurrencyFormatter";
import { sanitizeHTML } from "@/components/shared/DataValidator";
import { calculateAndRecordCommission } from "@/components/shared/AffiliateCommissionService";

const categoryColors = {
  web_development: "bg-blue-100 text-blue-700",
  mobile_development: "bg-purple-100 text-purple-700",
  design: "bg-pink-100 text-pink-700",
  writing: "bg-amber-100 text-amber-700",
  marketing: "bg-green-100 text-green-700",
  video_editing: "bg-red-100 text-red-700",
  data_entry: "bg-slate-100 text-slate-700",
  consulting: "bg-indigo-100 text-indigo-700",
  other: "bg-slate-100 text-slate-700"
};

const jobTypeColors = {
  full_time: "bg-indigo-100 text-indigo-700",
  part_time: "bg-blue-100 text-blue-700",
  contract: "bg-purple-100 text-purple-700",
  freelance: "bg-emerald-100 text-emerald-700",
  internship: "bg-yellow-100 text-yellow-700",
};

const getLocationIcon = (type) => {
  switch (type) {
    case 'remote':
      return <Home className="w-3 h-3" />;
    case 'on_site':
      return <Building2 className="w-3 h-3" />;
    case 'hybrid':
      return <MapPin className="w-3 h-3" />;
    default:
      return <MapPin className="w-3 h-3" />;
  }
};

export default function JobDetail() {
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [myAffiliateCode, setMyAffiliateCode] = useState(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [error, setError] = useState(null);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [activeTab, setActiveTab] = useState("company");
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [milestonesForPayment, setMilestonesForPayment] = useState([]);
  const [showApplicationModal, setShowApplicationModal] = useState(false);

  useEffect(() => {
    loadData();

    window.handleFreelanceHire = (applicant) => {
      setSelectedApplicant(applicant);
      setShowMilestoneModal(true);
    };

    return () => {
      delete window.handleFreelanceHire;
    };
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const jobId = urlParams.get("id");
      const refParam = urlParams.get("ref");

      // CRITICAL: Store referral code in localStorage for conversion tracking
      if (refParam) {
        console.log("🔗 Affiliate link clicked with code:", refParam);
        const referralData = {
          code: refParam,
          jobId: jobId,
          timestamp: Date.now(),
          expiryDays: 30
        };
        localStorage.setItem(`affiliate_ref_${jobId}`, JSON.stringify(referralData));
        console.log("💾 Stored referral code in localStorage");
      }

      if (!jobId) {
        setError("No job ID provided");
        setIsLoading(false);
        return;
      }

      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        console.log("User not logged in:", error.message);
      }

      let foundJob = null;
      let retryCount = 0;
      const maxRetries = 3;

      while (!foundJob && retryCount < maxRetries) {
        try {
          await new Promise(resolve => setTimeout(resolve, retryCount * 500));
          const data = await base44.entities.Job.list();
          foundJob = data.find(j => j.id === jobId);
          break;
        } catch (err) {
          retryCount++;
          console.error(`Attempt ${retryCount} to load job failed:`, err);
          if (retryCount >= maxRetries) {
            throw new Error("Failed to load job after multiple attempts");
          }
        }
      }

      if (!foundJob) {
        setError("Job not found");
        setIsLoading(false);
        return;
      }

      if (!user && !foundJob.admin_approved) {
        setError("This job is not available");
        setIsLoading(false);
        return;
      }

      setJob(foundJob);

      if (user && foundJob.affiliate_enabled && foundJob.affiliate_approved) {
        try {
          const allLinks = await base44.entities.AffiliateLink.list();
          const myLink = allLinks.find(
            l => l.affiliate_email === user.email && 
                 l.item_id === foundJob.id &&
                 l.item_type === 'job' &&
                 l.active
          );
          
          if (myLink) {
            setMyAffiliateCode(myLink.code);
          }
        } catch (error) {
          console.log("Could not load affiliate data (non-critical):", error);
        }
      }

      if (user) {
        try {
          await trackActivity("viewed", "job", foundJob.id, foundJob.title);
        } catch (error) {
          console.log("Could not track activity (non-critical):", error);
        }
      }

      try {
        await base44.entities.Job.update(foundJob.id, {
          view_count: (foundJob.view_count || 0) + 1
        });
      } catch (err) {
        console.log("Could not update view count (non-critical):", err);
      }

    } catch (error) {
      console.error("Error loading job details:", error);
      const errorMessage = error.message || "Failed to load job details. Please try again.";
      setError(errorMessage);
    }

    setIsLoading(false);
  };

  const isOwner = currentUser && job && job.created_by === currentUser.email;
  const hasApplied = currentUser && job && job.applications?.some(app => app.freelancer_email === currentUser.email);
  const isAffiliate = myAffiliateCode !== null;

  const handleHireClick = (application) => {
    if (!currentUser) {
      alert("Please log in to hire");
      return;
    }
    setSelectedApplicant(application);
    setShowMilestoneModal(true);
  };

  const handleMilestonesConfirmed = (milestones) => {
    setMilestonesForPayment(milestones);
    setShowMilestoneModal(false);
    setShowPayment(true);
  };

  const sendHiringNotification = async (order, job, applicant) => {
    try {
      const users = await base44.entities.User.list();
      const freelancer = users.find(u => u.email === applicant.freelancer_email);
      
      if (freelancer) {
        const subject = `🎉 You've Been Hired! - ${job.title}`;
        const body = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
              <h1 style="color: white; margin: 0;">🎉 Congratulations!</h1>
              <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">You've been selected for a job</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <p>Hi ${applicant.freelancer_name},</p>
              <p><strong>Great news!</strong> You've been hired for the following job:</p>
              
              <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                <h3 style="margin: 0 0 15px 0; color: #1e293b;">${job.title}</h3>
                <p style="margin: 5px 0; color: #64748b;"><strong>Client:</strong> ${order.buyer_name}</p>
                <p style="margin: 5px 0; color: #64748b;"><strong>Budget:</strong> $${((order.total_amount_cents || 0) / 100).toFixed(2)}</p>
                <p style="margin: 5px 0; color: #64748b;"><strong>Order #:</strong> ${order.order_number}</p>
              </div>

              <div style="background: #fef3c7; padding: 20px; border-radius: 12px; margin: 20px 0;">
                <p style="margin: 0; color: #78350f;"><strong>💰 Payment Info:</strong></p>
                <p style="margin: 10px 0 0 0; color: #78350f; font-size: 14px;">
                  Payment is secured in escrow and will be released as you complete each milestone. 
                  You'll receive your payout (after 5% platform fee) once the client approves your work.
                </p>
              </div>

              ${order.milestones && order.milestones.length > 0 ? `
                <div style="background: #e0e7ff; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <p style="margin: 0 0 10px 0; color: #3730a3; font-weight: bold;">📋 Milestones:</p>
                  ${order.milestones.map((m, idx) => `
                    <div style="margin: 10px 0; padding: 10px; background: white; border-radius: 8px;">
                      <p style="margin: 0; color: #1e293b; font-weight: bold;">${idx + 1}. ${m.title}</p>
                      <p style="margin: 5px 0 0 0; color: #64748b; font-size: 14px;">$${((m.amount_cents || 0) / 100).toFixed(2)} (${m.percentage}%)</p>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <div style="margin-top: 30px; text-align: center;">
                <p style="color: #64748b; font-size: 14px;">Get started by logging into your account</p>
              </div>
            </div>
          </div>
        `;

        await base44.integrations.Core.SendEmail({
          from_name: "TodayNews Jobs",
          to: applicant.freelancer_email,
          subject: subject,
          body: body
        });

        const notifications = freelancer.notifications || [];
        notifications.unshift({
          id: Date.now().toString(),
          type: "job_hired",
          title: "You've Been Hired!",
          message: `Congratulations! You've been hired for ${job.title}. Payment: $${((order.total_amount_cents || 0) / 100).toFixed(2)}`,
          link: createPageUrl("Dashboard"),
          created_at: new Date().toISOString(),
          read: false,
          metadata: {
            order_id: order.id,
            job_id: job.id
          }
        });

        await base44.entities.User.update(freelancer.id, {
          notifications: notifications.slice(0, 50)
        });
      }
    } catch (error) {
      console.error("Error sending hiring notification:", error);
    }
  };

  const handlePaymentSuccess = async (paymentData) => {
    if (!job || !currentUser || !selectedApplicant) return;

    try {
      const totalAmountFromMilestones = milestonesForPayment.reduce((sum, m) => sum + (m.amount_cents || 0), 0);
      const totalBudgetCents = totalAmountFromMilestones > 0 ? totalAmountFromMilestones : Math.round((job.budget || 0) * 100);
      
      // Get dynamic platform fee from settings
      let platformFeeRate = 0.05; // default 5%
      try {
        const feeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'seller_fee_job' });
        if (feeSettings.length > 0) {
          platformFeeRate = parseFloat(feeSettings[0].setting_value) / 100;
        }
      } catch (error) {
        console.log("Using default platform fee for jobs");
      }
      const platformFeeCents = Math.round(totalBudgetCents * platformFeeRate);

      const orderData = {
        order_number: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        buyer_email: currentUser.email,
        buyer_name: currentUser.full_name,
        seller_email: selectedApplicant.freelancer_email,
        seller_name: selectedApplicant.freelancer_name,
        item_id: job.id,
        item_type: 'job',
        item_name: job.title,
        quantity: 1,
        unit_price_cents: totalBudgetCents,
        subtotal_cents: totalBudgetCents,
        total_amount_cents: totalBudgetCents,
        currency: job.currency || "USD",
        status: 'paid',
        escrow_status: 'held',
        release_type: 'milestone_based',
        escrow_amount_cents: totalBudgetCents,
        platform_fee_cents: platformFeeCents,
        seller_payout_cents: totalBudgetCents - platformFeeCents, // Will be adjusted if affiliate commission exists
        payment_intent_id: paymentData.payment_intent_id || 'mock_intent',
        payment_provider: paymentData.payment_provider || 'stripe',
        payment_gateway_used: paymentData.payment_gateway_used,
        paid_at: new Date().toISOString(),
        milestones: milestonesForPayment
      };

      // CRITICAL: Check both URL and localStorage for referral code
      const effectiveReferralCode = new URLSearchParams(window.location.search).get('ref') || (() => {
        const stored = localStorage.getItem(`affiliate_ref_${job.id}`);
        if (stored) {
          try {
            const data = JSON.parse(stored);
            const daysSinceClick = (Date.now() - data.timestamp) / (1000 * 60 * 60 * 24);
            return daysSinceClick <= data.expiryDays ? data.code : null;
          } catch (e) {
            return null;
          }
        }
        return null;
      })();

      console.log("🔍 Checking affiliate referral:", {
        effectiveReferralCode,
        affiliate_enabled: job.affiliate_enabled,
        affiliate_approved: job.affiliate_approved
      });

      if (effectiveReferralCode && job.affiliate_enabled && job.affiliate_approved) {
        console.log("✅ Valid affiliate referral found, processing...");
        try {
          const allLinks = await base44.entities.AffiliateLink.list();
          const referredLink = allLinks.find(l => l.code === effectiveReferralCode && l.item_id === job.id);

          if (referredLink) {
            const commissionCents = Math.round(totalBudgetCents * (job.affiliate_commission_rate / 100));
            
            // Get affiliate platform fee
            let affiliateFeeRate = 0.10; // default 10%
            try {
              const affFeeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'affiliate_fee_job' });
              if (affFeeSettings.length > 0) {
                affiliateFeeRate = parseFloat(affFeeSettings[0].setting_value) / 100;
              }
            } catch (error) {
              console.log("Using default affiliate fee for jobs");
            }
            const affiliatePlatformFeeCents = Math.round(commissionCents * affiliateFeeRate);

            orderData.affiliate_email = referredLink.affiliate_email;
            orderData.affiliate_link_id = referredLink.id;
            orderData.affiliate_commission_cents = commissionCents - affiliatePlatformFeeCents; // Net to affiliate
            orderData.affiliate_program_id = referredLink.program_id;
            orderData.affiliate_platform_fee_cents = affiliatePlatformFeeCents;
            
            // CRITICAL: Adjust seller payout to deduct affiliate commission (gross)
            orderData.seller_payout_cents = totalBudgetCents - platformFeeCents - commissionCents;
            
            console.log("💰 Affiliate commission added to order:", {
              affiliate: referredLink.affiliate_email,
              commission: commissionCents / 100,
              seller_payout: orderData.seller_payout_cents / 100
            });
            
            // Clear stored referral after successful use
            localStorage.removeItem(`affiliate_ref_${job.id}`);
            console.log("🗑️ Cleared stored referral code");
          } else {
            console.warn("⚠️ Affiliate link not found for code:", effectiveReferralCode);
          }
        } catch (error) {
          console.error("Error processing affiliate:", error);
        }
      } else {
        console.log("ℹ️ No affiliate referral to process");
      }

      const newOrder = await base44.entities.Order.create(orderData);

      if (orderData.affiliate_email) {
        try {
          await calculateAndRecordCommission({
            order: newOrder,
            affiliateEmail: orderData.affiliate_email,
            affiliateLinkId: orderData.affiliate_link_id,
            commissionRate: job.affiliate_commission_rate
          });
        } catch (error) {
          console.error("Error recording affiliate commission:", error);
        }
      }

      await base44.entities.Job.update(job.id, {
        status: 'in_progress',
        payment_status: 'escrowed',
        selected_freelancer: selectedApplicant.freelancer_email
      });

      const updatedApplications = (job.applications || []).map(app => 
        app.freelancer_email === selectedApplicant.freelancer_email
          ? { ...app, status: 'hired' }
          : app
      );
      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      await sendHiringNotification(newOrder, job, selectedApplicant);

      await trackActivity("hired", "job", job.id, job.title);

      alert("🎉 Payment successful! Freelancer has been hired.\n\nFunds are held in escrow until milestones are completed.\n\n📦 Track your job progress in \"My Orders\" page.");
      setShowPayment(false);
      setSelectedApplicant(null);
      setMilestonesForPayment([]);
      
      navigate(createPageUrl("OrderManagement"));
    } catch (error) {
      console.error("Payment error:", error);
      alert("Payment successful but failed to update job status");
    }
  };

  const handleApplyClick = async () => {
    if (!currentUser) {
      alert("Please log in to apply for this job");
      return;
    }
    
    if (hasApplied) {
      alert("You have already applied for this job");
      return;
    }

    setShowResumeModal(true);
  };

  const handleResumeUploadComplete = () => {
    setShowResumeModal(false);
    setShowInterviewModal(true);
  };

  const handleSubmitApplication = async (interviewData) => {
    if (!job || !currentUser) return;

    try {
      const applications = job.applications || [];
      
      const newApplication = {
        freelancer_email: currentUser.email,
        freelancer_name: currentUser.full_name,
        applied_date: new Date().toISOString(),
        status: 'pending',
        interview_answers: interviewData.questions,
        ai_analysis: interviewData.ai_analysis
      };

      applications.push(newApplication);

      await base44.entities.Job.update(job.id, {
        applications: applications
      });

      await trackActivity("applied", "job", job.id, job.title);

      alert("Application submitted successfully!");
      setShowInterviewModal(false);
      await loadData();
    } catch (error) {
      console.error("Error submitting application:", error);
      alert("Failed to submit application. Please try again.");
    }
  };

  const handleToggleLike = async () => {
    if (!currentUser) {
      alert("Please log in to like jobs");
      return;
    }

    try {
      const likes = job.likes_count || 0;
      const likedBy = job.liked_by || [];
      const hasLiked = likedBy.includes(currentUser.email);

      if (hasLiked) {
        setJob({
          ...job,
          likes_count: Math.max(0, likes - 1),
          liked_by: likedBy.filter(email => email !== currentUser.email)
        });
      } else {
        setJob({
          ...job,
          likes_count: likes + 1,
          liked_by: [...likedBy, currentUser.email]
        });
        await trackActivity("liked", "job", job.id, job.title);
      }

      await base44.entities.Job.update(job.id, {
        likes_count: hasLiked ? Math.max(0, likes - 1) : likes + 1,
        liked_by: hasLiked ? likedBy.filter(email => email !== currentUser.email) : [...likedBy, currentUser.email]
      });

    } catch (error) {
      console.error("Error toggling like:", error);
      loadData(); 
    }
  };

  const handleShare = async () => {
    try {
      const updatedCount = (job.shares_count || 0) + 1;
      await base44.entities.Job.update(job.id, {
        shares_count: updatedCount
      });
      setJob({...job, shares_count: updatedCount});

      if (currentUser) {
        await trackActivity("shared", "job", job.id, job.title);
      }
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-96 w-full mb-8 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-10 h-10 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              {error || "Job not found"}
            </h2>
            <p className="text-slate-600 mb-6">
              {error === "No job ID provided" 
                ? "The job link appears to be invalid. Please try accessing the job from the Jobs Hub."
                : error === "Job not found"
                ? "This job may have been removed or is no longer available."
                : error === "This job is not available"
                ? "This job is pending approval and is not yet publicly visible."
                : "Unable to load job details. Please try again."}
            </p>
            <Button onClick={() => navigate(createPageUrl("JobsHub"))} size="lg">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Jobs Hub
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasLiked = currentUser && job.liked_by?.includes(currentUser.email);

  const myApplication = currentUser && job && job.applications?.find(
    app => app.freelancer_email === currentUser.email
  );
  
  const getCurrentStep = () => {
    return job.employment_process_step || 1;
  };

  const isFullTimeJob = job && ["full_time", "part_time", "contract", "internship"].includes(job.job_type);
  const isFreelanceJob = job && job.job_type === "freelance";

  const canApply = !isOwner && (job.status === "open" || job.status === "draft" || job.status === "active") && !hasApplied;
  const showApplyButton = !isOwner && (job.status === "open" || job.status === "draft" || job.status === "active");

  const hasCompanyInfo = isFullTimeJob && (job.company_name || job.company_website || job.company_size || job.company_industry || (job.employment_benefits && job.employment_benefits.length > 0) || job.work_schedule);
  const hasRoleDetails = job.qualifications?.length > 0 || job.responsibilities?.length > 0;

  const needsProposal = hasApplied && isFreelanceJob && getCurrentStep() >= 2 && 
    myApplication && !myApplication.proposal;

  const hasReceivedOffer = hasApplied && myApplication && myApplication.status === 'offered';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <Button
          onClick={() => navigate(createPageUrl("JobsHub"))}
          variant="ghost"
          className="mb-6 hover:bg-white/80"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    {job.category && (
                      <Badge className={`${categoryColors[job.category] || categoryColors.other} text-sm border`}>
                        {job.category?.replace(/_/g, " ")}
                      </Badge>
                    )}
                    {job.job_type && (
                      <Badge className={`${jobTypeColors[job.job_type] || ''} text-sm`}>
                        {job.job_type.replace(/_/g, ' ')}
                      </Badge>
                    )}
                    {job.location_type && (
                      <Badge variant="outline" className="text-sm flex items-center gap-1">
                        {getLocationIcon(job.location_type)}
                        {job.location_type.replace(/_/g, ' ')}
                      </Badge>
                    )}
                    {job.status === "draft" && isOwner && (
                      <Badge variant="outline" className="border-amber-200 text-amber-600 text-sm">
                        Draft
                      </Badge>
                    )}
                    {/* Only show affiliate badge for logged-in users */}
                    {currentUser && job.affiliate_enabled && job.affiliate_approved && (
                      <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Earn {job.affiliate_commission_rate || 10}%
                      </Badge>
                    )}
                  </div>
                  {isOwner && (
                    <Button
                      onClick={() => navigate(createPageUrl("PostJob") + "?edit=" + job.id)}
                      variant="outline"
                      size="sm"
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                  )}
                </div>

                <h1 className="text-4xl font-bold text-slate-900 mb-4">{job.title}</h1>

                <div className="flex items-center gap-6 mb-6 flex-wrap">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Eye className="w-4 h-4" />
                    <span>{job.view_count || 0} views</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Users className="w-4 h-4" />
                    <span>{(job.applications || []).length} applications</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Calendar className="w-4 h-4" />
                    <span>Posted {format(new Date(job.created_date), "MMM d, yyyy")}</span>
                  </div>
                </div>

                {isFullTimeJob && (hasCompanyInfo || hasRoleDetails) ? (
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
                    <TabsList className="flex gap-2 border-b border-slate-200 mb-4 bg-transparent p-0">
                      {hasCompanyInfo && (
                        <TabsTrigger
                          value="company"
                          className="px-4 py-2 font-semibold transition-colors data-[state=active]:text-indigo-600 data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:shadow-none text-slate-600 hover:text-slate-900"
                        >
                          Company Information
                        </TabsTrigger>
                      )}
                      <TabsTrigger
                        value="description"
                        className="px-4 py-2 font-semibold transition-colors data-[state=active]:text-indigo-600 data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:shadow-none text-slate-600 hover:text-slate-900"
                      >
                        Job Description
                      </TabsTrigger>
                      {hasRoleDetails && (
                        <TabsTrigger
                          value="role"
                          className="px-4 py-2 font-semibold transition-colors data-[state=active]:text-indigo-600 data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:shadow-none text-slate-600 hover:text-slate-900"
                        >
                          Role Details
                        </TabsTrigger>
                      )}
                    </TabsList>

                    {hasCompanyInfo && (
                      <TabsContent value="company" className="mt-0">
                        <div className="space-y-6">
                          <div className="flex items-start gap-4">
                            {job.company_logo && (
                              <img 
                                src={job.company_logo} 
                                alt={job.company_name}
                                className="w-20 h-20 object-contain rounded-lg border border-slate-200"
                              />
                            )}
                            <div className="flex-1">
                              <h2 className="text-2xl font-bold text-slate-900 mb-2">{job.company_name}</h2>
                              {job.company_industry && (
                                <p className="text-slate-600 mb-1">
                                  <span className="font-semibold">Industry:</span> {job.company_industry}
                                </p>
                              )}
                              {job.company_size && (
                                <p className="text-slate-600 mb-1">
                                  <span className="font-semibold">Company Size:</span> {job.company_size} employees
                                </p>
                              )}
                              {job.company_website && (
                                <a 
                                  href={job.company_website} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-indigo-600 hover:text-indigo-700 underline"
                                >
                                  Visit Company Website →
                                </a>
                              )}
                            </div>
                          </div>

                          {job.employment_benefits && job.employment_benefits.length > 0 && (
                            <div>
                              <h3 className="font-bold text-slate-900 mb-3 text-lg">Benefits & Perks</h3>
                              <div className="flex flex-wrap gap-2">
                                {job.employment_benefits.map((benefit, idx) => (
                                  <Badge key={idx} variant="outline" className="text-sm">
                                    {benefit}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {job.work_schedule && (
                            <div>
                              <h3 className="font-bold text-slate-900 mb-2 text-lg">Work Schedule</h3>
                              <p className="text-slate-700">{job.work_schedule}</p>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    )}

                    <TabsContent value="description" className="mt-0">
                      {job.description ? (
                        <div
                          className="prose max-w-none text-slate-700 break-words"
                          dangerouslySetInnerHTML={{ __html: job.description }}
                        />
                      ) : (
                        <p className="text-slate-600 text-center py-8">No description available</p>
                      )}
                    </TabsContent>

                    {hasRoleDetails && (
                      <TabsContent value="role" className="mt-0">
                        <div className="space-y-6">
                          {job.qualifications && job.qualifications.length > 0 && (
                            <div>
                              <h3 className="font-bold text-slate-900 mb-3 text-lg">Qualifications</h3>
                              <ul className="space-y-2">
                                {job.qualifications.map((qual, idx) => (
                                  <li key={idx} className="flex items-start gap-2 text-slate-700">
                                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                                    <span>{qual}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {job.responsibilities && job.responsibilities.length > 0 && (
                            <div>
                              <h3 className="font-bold text-slate-900 mb-3 text-lg">Responsibilities</h3>
                              <ul className="space-y-2">
                                {job.responsibilities.map((resp, idx) => (
                                  <li key={idx} className="flex items-start gap-2 text-slate-700">
                                    <Briefcase className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                                    <span>{resp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    )}
                  </Tabs>
                ) : (
                  <div className="mb-6">
                    {job.description ? (
                      <div
                        className="prose max-w-none text-slate-700 break-words"
                        dangerouslySetInnerHTML={{ __html: sanitizeHTML(job.description) }}
                      />
                    ) : (
                      <p className="text-slate-600 text-center py-8">No description available</p>
                    )}
                  </div>
                )}

                {job.skills_required && job.skills_required.length > 0 && (
                  <div className="mb-6">
                    <h3 className="font-bold text-slate-900 mb-3">Required Skills:</h3>
                    <div className="flex flex-wrap gap-2">
                      {job.skills_required.map((skill, idx) => (
                        <Badge key={idx} variant="outline">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {!isOwner && hasReceivedOffer && (
              <CandidateOfferCard
                job={job}
                myApplication={myApplication}
                onUpdate={loadData}
              />
            )}

            {!isOwner && hasApplied && isFreelanceJob && getCurrentStep() >= 2 && myApplication && !myApplication.proposal && !hasReceivedOffer && (
              <FreelancerProposalManager
                job={job}
                myApplication={myApplication}
                onUpdate={loadData}
              />
            )}

            {!isOwner && hasApplied && myApplication && !hasReceivedOffer && (
              <EmploymentProcessTracker 
                job={job}
                currentStep={getCurrentStep()}
                applicationStatus={myApplication.status?.replace('_', ' ')}
                isApplicant={true}
                isJobOwner={false}
                onUpdate={loadData}
              />
            )}

            {isOwner && job.applications && job.applications.length > 0 && (
              <>
                <AIResumeAnalysisDashboard applications={job.applications} />
                
                <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <Users className="w-6 h-6 text-indigo-600" />
                      Applications ({(job.applications || []).length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <ApplicationsList 
                      job={job}
                      applications={job.applications || []}
                      onRefresh={loadData}
                      onHireClick={handleHireClick}
                    />
                  </CardContent>
                </Card>
              </>
            )}

            {isOwner && (
              <EmploymentProcessTracker 
                job={job}
                currentStep={getCurrentStep()}
                isApplicant={false}
                isJobOwner={true}
                onUpdate={loadData}
              />
            )}

            <EmbeddedLiveChat
              itemId={job.id}
              itemType="job"
              itemTitle={job.title}
              sellerId={job.created_by}
            />

            <RelatedJobs currentJob={job} currentUser={currentUser} />
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="sticky top-8 space-y-6">
              <OwnerProfileCard
                ownerEmail={job.created_by}
                ownerName={job.created_by?.split('@')[0]}
                currentItemId={job.id}
                currentUser={currentUser}
              />

              {isOwner && <JobInsightsPanel job={job} />}

              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <DollarSign className="w-5 h-5 text-green-600" />
                    Job Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="pb-3 border-b border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">
                      {isFreelanceJob ? "Budget" : "Salary Range"}
                    </p>
                    {isFreelanceJob ? (
                      <>
                        <p className="text-3xl font-bold text-green-600">
                          {formatPrice(job.budget || 0, job.currency, job.currency_symbol)}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {job.payment_type === "hourly" ? "Hourly Rate" : "Fixed Price"} • {job.currency || "USD"}
                        </p>
                      </>
                    ) : (
                      <>
                        {job.salary_range && (job.salary_range.min > 0 || job.salary_range.max > 0) ? (
                          <>
                            <p className="text-2xl font-bold text-green-600">
                              {formatPrice(job.salary_range.min || 0, job.salary_range.currency || job.currency, job.currency_symbol)} - {formatPrice(job.salary_range.max || 0, job.salary_range.currency || job.currency, job.currency_symbol)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              Per {job.salary_range.period || "year"} • {job.salary_range.currency || job.currency || "USD"}
                            </p>
                          </>
                        ) : (
                          <p className="text-sm text-slate-500">Salary not specified</p>
                        )}
                      </>
                    )}
                  </div>

                  {job.estimated_hours && isFreelanceJob && (
                    <div className="pb-3 border-b border-slate-200">
                      <p className="text-xs text-slate-600 mb-1">
                        <Clock className="w-3 h-3 inline mr-1" />
                        Estimated Hours
                      </p>
                      <p className="font-semibold text-slate-900">{job.estimated_hours} hours</p>
                    </div>
                  )}

                  {job.deadline && isFreelanceJob && (
                    <div className="pb-3 border-b border-slate-200">
                      <p className="text-xs text-slate-600 mb-1">
                        <Calendar className="w-3 h-3 inline mr-1" />
                        Deadline
                      </p>
                      <p className="font-semibold text-slate-900">
                        {format(new Date(job.deadline), "MMM d, yyyy")}
                      </p>
                    </div>
                  )}

                  {job.work_schedule && !isFreelanceJob && (
                    <div className="pb-3 border-b border-slate-200">
                      <p className="text-xs text-slate-600 mb-1">
                        <Clock className="w-3 h-3 inline mr-1" />
                        Work Schedule
                      </p>
                      <p className="font-semibold text-slate-900">{job.work_schedule}</p>
                    </div>
                  )}

                  <div className="pb-3 border-b border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">Experience Level</p>
                    <Badge variant="outline" className="text-xs">{job.experience_level}</Badge>
                  </div>

                  <div className="pb-3 border-b border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">Status</p>
                    <Badge className={
                      job.status === 'open' || job.status === 'active' ? "bg-green-100 text-green-700 text-xs" :
                      job.status === 'in_progress' ? "bg-blue-100 text-blue-700 text-xs" :
                      job.status === 'completed' ? "bg-purple-100 text-purple-700 text-xs" :
                      "bg-slate-100 text-slate-700 text-xs"
                    }>
                      {job.status?.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  {showApplyButton && (
                    <div className="pt-3 space-y-3">
                      {canApply ? (
                        <Button
                          onClick={handleApplyClick}
                          className="w-full h-12 text-base font-semibold bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 rounded-xl shadow-lg"
                        >
                          <Briefcase className="w-5 h-5 mr-2" />
                          Apply Now
                        </Button>
                      ) : hasApplied ? (
                        <div className="text-center py-4">
                          <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                            <CheckCircle className="w-7 h-7 text-green-600" />
                          </div>
                          <p className="text-lg font-bold text-green-600 mb-0.5">Applied!</p>
                          <p className="text-xs text-slate-600">Application submitted</p>
                        </div>
                      ) : null}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="flex-1 h-11 rounded-xl border-2"
                          onClick={handleToggleLike}
                        >
                          <Heart className={`w-4 h-4 mr-2 ${hasLiked ? 'fill-red-500 text-red-500' : ''}`} />
                          {job.likes_count || 0}
                        </Button>
                        
                        <SocialShare
                          item={job}
                          itemType="job"
                          isAffiliateEnabled={job.affiliate_enabled && job.affiliate_approved}
                          commissionRate={job.affiliate_commission_rate}
                          referralCode={myAffiliateCode}
                          onShare={handleShare}
                          className="flex-1 h-11 rounded-xl border-2"
                        />
                      </div>

                      {job.affiliate_enabled && job.affiliate_approved && !isOwner && !isAffiliate && currentUser && (
                        <div className="mt-3 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl">
                          <div className="flex items-start gap-2">
                            <TrendingUp className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <p className="font-semibold text-emerald-900 text-xs mb-1">
                                💰 Earn {job.affiliate_commission_rate}% Commission
                              </p>
                              <p className="text-xs text-emerald-700 mb-2">
                                Refer successful hires and earn money!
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
                    </div>
                  )}
                </CardContent>
              </Card>

              {!isOwner && hasApplied && (
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <ContactSellerButton
                      itemType="job"
                      itemId={job.id}
                      itemTitle={job.title}
                      sellerEmail={job.created_by}
                      sellerName={job.created_by}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>

      <ResumeUploadModal
        isOpen={showResumeModal}
        onClose={() => setShowResumeModal(false)}
        onComplete={handleResumeUploadComplete}
        userEmail={currentUser?.email}
      />

      {showInterviewModal && job.ai_generated_questions && job.ai_generated_questions.length > 0 && (
        <InterviewQuestionnaireModal
          isOpen={showInterviewModal}
          questions={job.ai_generated_questions}
          jobTitle={job.title}
          onSubmit={handleSubmitApplication}
          onClose={() => setShowInterviewModal(false)}
        />
      )}

      {showMilestoneModal && selectedApplicant && (
        <MilestonePaymentModal
          isOpen={showMilestoneModal}
          onClose={() => {
            setShowMilestoneModal(false);
            setSelectedApplicant(null);
            setMilestonesForPayment([]);
          }}
          job={job}
          applicant={selectedApplicant}
          onConfirm={(milestones) => {
            handleMilestonesConfirmed(milestones);
          }}
        />
      )}

      {showPayment && selectedApplicant && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => {
            setShowPayment(false);
            setSelectedApplicant(null);
            setMilestonesForPayment([]);
          }}
          amount={milestonesForPayment.reduce((sum, m) => sum + (m.amount_cents || 0), 0) / 100 || job.budget || 0}
          currency={job.currency || "USD"}
          itemName={`${job.title} - Hiring ${selectedApplicant.freelancer_name}`}
          itemType="job"
          itemId={job.id}
          sellerId={selectedApplicant.freelancer_email}
          onSuccess={handlePaymentSuccess}
          metadata={{ 
            jobId: job.id, 
            applicantEmail: selectedApplicant.freelancer_email,
            milestones: milestonesForPayment
          }}
          currentUser={currentUser}
        />
      )}

      {showApplicationModal && (
        <AffiliateApplicationModal
          item={job}
          itemType="job"
          isOpen={showApplicationModal}
          onClose={() => setShowApplicationModal(false)}
          onSuccess={() => {
            setShowApplicationModal(false);
            alert("Affiliate application submitted! The job poster will review your application.");
          }}
        />
      )}
    </div>
  );
}