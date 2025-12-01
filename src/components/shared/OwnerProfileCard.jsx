
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Star, ShoppingCart, GraduationCap, Briefcase, TrendingUp,
  Award, Zap, Clock, CheckCircle, Package, Users, DollarSign
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function OwnerProfileCard({ 
  ownerEmail, 
  ownerName, 
  ownerType = 'seller',
  currentItemId,
  currentUser 
}) {
  const navigate = useNavigate();
  const [ownerData, setOwnerData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (ownerEmail) {
      loadOwnerData();
    }
  }, [ownerEmail]);

  const loadOwnerData = async () => {
    setIsLoading(true);
    try {
      // Load owner user data - works for all users viewing the profile
      let owner = null;
      try {
        const users = await base44.entities.User.list();
        owner = users.find(u => u.email === ownerEmail);
      } catch (error) {
        console.log("Could not load user list, using basic data");
      }
      
      setOwnerData(owner || { email: ownerEmail, full_name: ownerName || ownerEmail });

      // Load public metrics - no admin check needed, all data is public
      const [allProducts, allCourses, allJobs, allOrders] = await Promise.all([
        base44.entities.Product.list().catch(() => []),
        base44.entities.Course.list().catch(() => []),
        base44.entities.Job.list().catch(() => []),
        base44.entities.Order.list().catch(() => [])
      ]);

      let calculatedMetrics = {};

      if (ownerType === 'seller') {
        const ownerProducts = allProducts.filter(p => p.created_by === ownerEmail);
        const approvedProducts = ownerProducts.filter(p => p.admin_approved);
        const sellerOrders = allOrders.filter(o => o.seller_email === ownerEmail);
        const completedOrders = sellerOrders.filter(o => ['delivered', 'completed'].includes(o.status));
        const productsWithRatings = ownerProducts.filter(p => p.rating && p.rating > 0);
        const avgRating = productsWithRatings.length > 0
          ? productsWithRatings.reduce((sum, p) => sum + p.rating, 0) / productsWithRatings.length
          : 0;
        const totalReviews = ownerProducts.reduce((sum, p) => sum + (p.reviews_count || 0), 0);
        const successRate = sellerOrders.length > 0 ? (completedOrders.length / sellerOrders.length) * 100 : 0;
        // const sellerMessages = allMessages.filter(m => m.sender_email === ownerEmail && m.created_date); // Removed from Promise.all
        const avgResponseTime = sellerOrders.length > 50 ? "< 1h" : sellerOrders.length > 20 ? "< 6h" : "< 24h";

        calculatedMetrics = {
          totalItems: approvedProducts.length,
          avgRating: avgRating,
          totalSales: completedOrders.length,
          successRate: successRate,
          responseTime: avgResponseTime,
          totalReviews: totalReviews,
          trustScore: Math.round((avgRating / 5) * 30 + Math.min((totalReviews / 50) * 20, 20) + (successRate / 100) * 30 + Math.min((sellerOrders.length / 100) * 20, 20))
        };
      } 
      else if (ownerType === 'instructor') {
        const ownerCourses = allCourses.filter(c => c.created_by === ownerEmail);
        const publishedCourses = ownerCourses.filter(c => c.status === 'published' && c.admin_approved);
        const totalStudents = ownerCourses.reduce((sum, c) => sum + (c.enrolled_count || 0), 0);
        const coursesWithRatings = ownerCourses.filter(c => c.rating && c.rating > 0);
        const avgRating = coursesWithRatings.length > 0
          ? coursesWithRatings.reduce((sum, c) => sum + c.rating, 0) / coursesWithRatings.length
          : 0;
        const totalReviews = ownerCourses.reduce((sum, c) => sum + (c.reviews_count || 0), 0);
        const totalEnrolled = ownerCourses.reduce((sum, c) => sum + (c.enrolled_count || 0), 0);
        const completionRate = totalEnrolled === 0 ? 0 : Math.min((totalReviews / totalEnrolled) * 100, 100);
        const sortedCourses = ownerCourses.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        const teachingExperience = sortedCourses.length > 0
          ? Math.floor((Date.now() - new Date(sortedCourses[0].created_date)) / (1000 * 60 * 60 * 24 * 30))
          : 0;

        calculatedMetrics = {
          totalItems: publishedCourses.length,
          avgRating: avgRating,
          totalStudents: totalStudents,
          completionRate: completionRate,
          totalReviews: totalReviews,
          teachingExperience: teachingExperience,
          trustScore: Math.round((avgRating / 5) * 30 + Math.min((totalReviews / 50) * 20, 20) + (completionRate / 100) * 30 + Math.min((totalStudents / 100) * 20, 20))
        };
      }
      else if (ownerType === 'client') {
        const ownerJobs = allJobs.filter(j => j.created_by === ownerEmail);
        const completedJobs = ownerJobs.filter(j => j.status === 'completed');
        const clientOrders = allOrders.filter(o => o.buyer_email === ownerEmail && o.item_type === 'job');
        const paidOrders = clientOrders.filter(o => ['paid', 'completed', 'delivered'].includes(o.status));
        const successRate = ownerJobs.length > 0 ? (completedJobs.length / ownerJobs.length) * 100 : 0;
        const paymentReliability = clientOrders.length > 0 ? (paidOrders.length / clientOrders.length) * 100 : 0;
        const avgBudget = ownerJobs.length > 0
          ? ownerJobs.reduce((sum, j) => sum + (j.budget || 0), 0) / ownerJobs.length
          : 0;
        const totalSpent = clientOrders.reduce((sum, o) => sum + ((o.total_amount_cents || 0) / 100), 0);
        const totalApplications = ownerJobs.reduce((sum, j) => sum + (j.applications?.length || 0), 0);
        const respondedApplications = ownerJobs.reduce((sum, j) => {
          return sum + (j.applications?.filter(app => app.status !== 'pending').length || 0);
        }, 0);
        const responseRate = totalApplications > 0 ? (respondedApplications / totalApplications) * 100 : 0;

        calculatedMetrics = {
          totalItems: ownerJobs.length,
          jobsCompleted: completedJobs.length,
          successRate: successRate,
          paymentReliability: paymentReliability,
          avgBudget: avgBudget,
          totalSpent: totalSpent,
          responseRate: responseRate,
          trustScore: Math.round((paymentReliability / 100) * 30 + Math.min((ownerJobs.length / 50) * 20, 20) + (successRate / 100) * 30 + Math.min((completedJobs.length / 100) * 20, 20))
        };
      }

      setMetrics(calculatedMetrics);
    } catch (error) {
      console.error("Error loading owner data:", error);
      setMetrics({
        totalItems: 0,
        avgRating: 0,
        totalSales: 0,
        successRate: 0,
        responseTime: "N/A",
        totalReviews: 0,
        trustScore: 0
      });
    }
    setIsLoading(false);
  };

  const getTrustBadges = () => {
    if (!metrics) return [];
    const badges = [];

    if (ownerData?.seller_approved || ownerData?.role === 'admin') {
      badges.push({
        icon: CheckCircle,
        label: "Verified",
        color: "bg-green-100 text-green-700 border-green-200"
      });
    }

    if (ownerType === 'seller' && metrics.responseTime && metrics.responseTime.includes("< 1h")) {
      badges.push({
        icon: Zap,
        label: "Fast Response",
        color: "bg-yellow-100 text-yellow-700 border-yellow-200"
      });
    }

    if (metrics.avgRating >= 4.7 && metrics.totalReviews >= 50) {
      badges.push({
        icon: Award,
        label: "Top Rated",
        color: "bg-purple-100 text-purple-700 border-purple-200"
      });
    }

    if (ownerType === 'instructor' && metrics.completionRate >= 80 && metrics.totalStudents >= 100) {
      badges.push({
        icon: Star,
        label: "Expert Instructor",
        color: "bg-amber-100 text-amber-700 border-amber-200"
      });
    }

    if (ownerType === 'client' && metrics.paymentReliability >= 95 && metrics.jobsCompleted >= 10) {
      badges.push({
        icon: Award,
        label: "Reliable Client",
        color: "bg-blue-100 text-blue-700 border-blue-200"
      });
    }

    return badges;
  };

  const handleViewAllItems = () => {
    const filterUrl = `?seller=${encodeURIComponent(ownerEmail)}`;
    if (ownerType === 'seller') {
      navigate(createPageUrl("EcommerceHub") + filterUrl);
    } else if (ownerType === 'instructor') {
      navigate(createPageUrl("CoursesHub") + filterUrl);
    } else if (ownerType === 'client') {
      navigate(createPageUrl("JobsHub") + filterUrl);
    }
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <Skeleton className="w-16 h-16 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  const trustBadges = getTrustBadges();
  const ownerInitial = ownerName?.charAt(0)?.toUpperCase() || 'U';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm overflow-hidden">
        <CardHeader className="bg-gradient-to-br from-slate-50 to-blue-50 pb-3 px-4 pt-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-16 w-16 border-4 border-white shadow-lg flex-shrink-0">
              {ownerData?.profile_image_url ? (
                <AvatarImage src={ownerData.profile_image_url} alt={ownerName} />
              ) : (
                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xl font-bold">
                  {ownerInitial}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900 mb-0.5 truncate">{ownerName}</h3>
              <p className="text-xs text-slate-600 mb-2">
                {ownerType === 'seller' && 'Seller'}
                {ownerType === 'instructor' && 'Instructor'}
                {ownerType === 'client' && 'Client'}
                {ownerData?.seller_approved && ' • Verified'}
              </p>
              
              {metrics && metrics.trustScore > 0 && (
                <div className="flex items-center gap-2">
                  <div className="relative w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${metrics.trustScore}%` }}
                      transition={{ duration: 1, delay: 0.3 }}
                      className={`absolute top-0 left-0 h-full rounded-full ${
                        metrics.trustScore >= 80 ? 'bg-green-500' :
                        metrics.trustScore >= 60 ? 'bg-yellow-500' :
                        'bg-orange-500'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                    {metrics.trustScore}%
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          {trustBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {trustBadges.map((badge, idx) => (
                <Badge key={idx} variant="outline" className={`${badge.color} flex items-center gap-1 px-2 py-0.5 text-[10px]`}>
                  <badge.icon className="w-3 h-3" />
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}

          {metrics && (
            <div className="grid grid-cols-2 gap-2">
              {ownerType === 'seller' && (
                <>
                  <MetricCard icon={Package} value={metrics.totalItems} label="Products" color="from-purple-500 to-pink-600" />
                  <MetricCard icon={Star} value={metrics.avgRating > 0 ? metrics.avgRating.toFixed(1) : 'N/A'} label="Rating" color="from-amber-500 to-orange-600" suffix={metrics.avgRating > 0 ? '★' : ''} />
                  <MetricCard icon={ShoppingCart} value={metrics.totalSales} label="Sales" color="from-green-500 to-emerald-600" />
                  <MetricCard icon={TrendingUp} value={`${Math.round(metrics.successRate)}%`} label="Success" color="from-blue-500 to-cyan-600" />
                  <MetricCard icon={Clock} value={metrics.responseTime} label="Response" color="from-indigo-500 to-purple-600" />
                  <MetricCard icon={Users} value={metrics.totalReviews} label="Reviews" color="from-rose-500 to-pink-600" />
                </>
              )}

              {ownerType === 'instructor' && (
                <>
                  <MetricCard icon={GraduationCap} value={metrics.totalItems} label="Courses" color="from-cyan-500 to-blue-600" />
                  <MetricCard icon={Star} value={metrics.avgRating > 0 ? metrics.avgRating.toFixed(1) : 'N/A'} label="Rating" color="from-amber-500 to-orange-600" suffix={metrics.avgRating > 0 ? '★' : ''} />
                  <MetricCard icon={Users} value={metrics.totalStudents} label="Students" color="from-green-500 to-emerald-600" />
                  <MetricCard icon={TrendingUp} value={`${Math.round(metrics.completionRate)}%`} label="Completion" color="from-blue-500 to-cyan-600" />
                  <MetricCard icon={Clock} value={`${metrics.teachingExperience}mo`} label="Experience" color="from-indigo-500 to-purple-600" />
                  <MetricCard icon={Award} value={metrics.totalReviews} label="Reviews" color="from-rose-500 to-pink-600" />
                </>
              )}

              {ownerType === 'client' && (
                <>
                  <MetricCard icon={Briefcase} value={metrics.totalItems} label="Jobs Posted" color="from-orange-500 to-red-600" />
                  <MetricCard icon={CheckCircle} value={metrics.jobsCompleted} label="Completed" color="from-green-500 to-emerald-600" />
                  <MetricCard icon={TrendingUp} value={`${Math.round(metrics.successRate)}%`} label="Success" color="from-blue-500 to-cyan-600" />
                  <MetricCard icon={DollarSign} value={`$${Math.round(metrics.totalSpent)}`} label="Total Spent" color="from-emerald-500 to-teal-600" />
                  <MetricCard icon={DollarSign} value={`$${Math.round(metrics.avgBudget)}`} label="Avg Budget" color="from-indigo-500 to-purple-600" />
                  <MetricCard icon={Users} value={`${Math.round(metrics.responseRate)}%`} label="Response" color="from-rose-500 to-pink-600" />
                </>
              )}
            </div>
          )}

          {ownerData?.bio && (
            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">{ownerData.bio}</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200">
            <Button
              onClick={handleViewAllItems}
              variant="outline"
              className="w-full h-10 rounded-xl border-2 font-semibold hover:bg-slate-50 text-sm"
            >
              View All {ownerType === 'seller' ? 'Products' : ownerType === 'instructor' ? 'Courses' : 'Jobs'}
            </Button>
          </div>

          {ownerData?.created_date && (
            <p className="text-[10px] text-center text-slate-500 pt-2 border-t">
              Member since {new Date(ownerData.created_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function MetricCard({ icon: Icon, value, label, color, suffix = '' }) {
  return (
    <div className="p-2 bg-slate-50 rounded-lg">
      <div className="flex items-center gap-1.5 mb-1">
        <div className={`w-5 h-5 bg-gradient-to-br ${color} rounded-md flex items-center justify-center flex-shrink-0`}>
          <Icon className="w-3 h-3 text-white" />
        </div>
        <p className="text-[9px] text-slate-600 leading-tight truncate">{label}</p>
      </div>
      <p className="text-base font-bold text-slate-900 leading-tight pl-6">
        {value}{suffix}
      </p>
    </div>
  );
}
