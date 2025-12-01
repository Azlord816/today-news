import React from "react";
import { motion } from "framer-motion";
import { X, Activity, Heart, ShoppingBag, GraduationCap, Briefcase, TrendingUp, Eye, Calendar, Hash, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDistanceToNow, format, differenceInDays } from "date-fns";

export default function UserAnalyticsModal({ user, isOpen, onClose }) {
  const activities = user.activities || [];
  
  // Calculate engagement metrics
  const getEngagementMetrics = () => {
    const activityByType = {
      viewed: activities.filter(a => a.action === "viewed").length,
      liked: activities.filter(a => a.action === "liked").length,
      purchased: activities.filter(a => a.action === "purchased").length,
      enrolled: activities.filter(a => a.action === "enrolled").length,
      applied: activities.filter(a => a.action === "applied").length
    };

    const contentTypePreferences = {};
    activities.forEach(a => {
      contentTypePreferences[a.item_type] = (contentTypePreferences[a.item_type] || 0) + 1;
    });

    const mostEngagedContentType = Object.keys(contentTypePreferences).sort((a, b) => 
      contentTypePreferences[b] - contentTypePreferences[a]
    )[0];

    const uniqueDates = new Set(activities.map(a => format(new Date(a.timestamp), 'yyyy-MM-dd')));
    const activeDays = uniqueDates.size;
    
    const lastActivity = activities.length > 0 ? 
      new Date(activities[activities.length - 1].timestamp) : null;
    
    const daysSinceJoined = differenceInDays(new Date(), new Date(user.created_date));
    const engagementRate = daysSinceJoined > 0 ? (activeDays / daysSinceJoined * 100).toFixed(1) : 0;

    return {
      activityByType,
      contentTypePreferences,
      mostEngagedContentType,
      activeDays,
      lastActivity,
      totalActivities: activities.length,
      engagementRate,
      daysSinceJoined
    };
  };

  // Get personalization insights
  const getPersonalizationInsights = () => {
    const metrics = getEngagementMetrics();
    const insights = [];

    // Content type preference
    if (metrics.mostEngagedContentType) {
      const typeNames = {
        article: "articles",
        product: "products",
        course: "courses",
        job: "jobs"
      };
      insights.push({
        type: "preference",
        icon: Target,
        color: "from-blue-500 to-indigo-600",
        title: "Content Preference",
        description: `Highly engaged with ${typeNames[metrics.mostEngagedContentType]}`,
        recommendation: `Show more ${typeNames[metrics.mostEngagedContentType]} on homepage`
      });
    }

    // Engagement level
    if (metrics.engagementRate > 50) {
      insights.push({
        type: "engagement",
        icon: TrendingUp,
        color: "from-green-500 to-emerald-600",
        title: "High Engagement",
        description: `Active ${metrics.activeDays} days (${metrics.engagementRate}% engagement rate)`,
        recommendation: "Power user - consider premium features or early access"
      });
    } else if (metrics.engagementRate < 20 && metrics.totalActivities > 0) {
      insights.push({
        type: "engagement",
        icon: TrendingUp,
        color: "from-amber-500 to-orange-600",
        title: "Low Engagement",
        description: `Only active ${metrics.activeDays} days (${metrics.engagementRate}% engagement rate)`,
        recommendation: "Send re-engagement emails or personalized notifications"
      });
    }

    // Buyer intent
    if (metrics.activityByType.purchased > 0) {
      insights.push({
        type: "buyer",
        icon: ShoppingBag,
        color: "from-pink-500 to-rose-600",
        title: "Active Buyer",
        description: `Made ${metrics.activityByType.purchased} purchases`,
        recommendation: "Show related products and exclusive deals"
      });
    } else if (metrics.activityByType.viewed > 10) {
      insights.push({
        type: "buyer",
        icon: Eye,
        color: "from-purple-500 to-fuchsia-600",
        title: "High Browse Intent",
        description: `Viewed ${metrics.activityByType.viewed} items but no purchases yet`,
        recommendation: "Offer first-time buyer discount or limited-time offers"
      });
    }

    // Learner profile
    if (metrics.activityByType.enrolled > 0) {
      insights.push({
        type: "learner",
        icon: GraduationCap,
        color: "from-cyan-500 to-blue-600",
        title: "Active Learner",
        description: `Enrolled in ${metrics.activityByType.enrolled} courses`,
        recommendation: "Recommend related courses and learning paths"
      });
    }

    // Job seeker
    if (metrics.activityByType.applied > 0) {
      insights.push({
        type: "career",
        icon: Briefcase,
        color: "from-orange-500 to-amber-600",
        title: "Job Seeker",
        description: `Applied to ${metrics.activityByType.applied} jobs`,
        recommendation: "Send job alerts matching their profile"
      });
    }

    return insights;
  };

  const metrics = getEngagementMetrics();
  const insights = getPersonalizationInsights();

  const getActivityIcon = (itemType) => {
    const icons = {
      article: Activity,
      product: ShoppingBag,
      course: GraduationCap,
      job: Briefcase
    };
    return icons[itemType] || Activity;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              {user.profile_image_url ? (
                <img src={user.profile_image_url} alt={user.full_name} className="w-full h-full rounded-xl object-cover" />
              ) : (
                <span className="text-white font-bold text-lg">
                  {user.full_name ? user.full_name.charAt(0) : 'U'}
                </span>
              )}
            </div>
            <div>
              <div>{user.full_name} - User Analytics</div>
              <p className="text-sm font-normal text-slate-600">{user.email}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Engagement Overview */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Viewed", value: metrics.activityByType.viewed, icon: Eye, color: "from-blue-500 to-indigo-600" },
              { label: "Liked", value: metrics.activityByType.liked, icon: Heart, color: "from-pink-500 to-rose-600" },
              { label: "Purchased", value: metrics.activityByType.purchased, icon: ShoppingBag, color: "from-emerald-500 to-teal-600" },
              { label: "Enrolled", value: metrics.activityByType.enrolled, icon: GraduationCap, color: "from-purple-500 to-fuchsia-600" },
              { label: "Applied", value: metrics.activityByType.applied, icon: Briefcase, color: "from-orange-500 to-amber-600" }
            ].map((stat) => (
              <Card key={stat.label} className="border-2">
                <CardContent className="p-4 text-center">
                  <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                    <stat.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Key Metrics */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                Engagement Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Total Activities</p>
                  <p className="text-2xl font-bold text-slate-900">{metrics.totalActivities}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Active Days</p>
                  <p className="text-2xl font-bold text-slate-900">{metrics.activeDays}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Engagement Rate</p>
                  <p className="text-2xl font-bold text-slate-900">{metrics.engagementRate}%</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Last Activity</p>
                  <p className="text-sm font-bold text-slate-900">
                    {metrics.lastActivity ? formatDistanceToNow(metrics.lastActivity, { addSuffix: true }) : 'Never'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Personalization Insights */}
          <Card className="border-2 bg-gradient-to-br from-indigo-50 to-purple-50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                Personalization Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              {insights.length === 0 ? (
                <p className="text-center text-slate-600 py-8">Not enough activity data for personalization insights</p>
              ) : (
                <div className="space-y-4">
                  {insights.map((insight, idx) => (
                    <Card key={idx} className="border-2 bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className={`w-12 h-12 bg-gradient-to-br ${insight.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                            <insight.icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-slate-900 mb-1">{insight.title}</h4>
                            <p className="text-sm text-slate-600 mb-2">{insight.description}</p>
                            <div className="flex items-start gap-2 p-3 bg-indigo-50 rounded-lg">
                              <span className="text-indigo-600 font-semibold text-xs">💡</span>
                              <p className="text-xs font-semibold text-indigo-900">{insight.recommendation}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity Timeline */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                Recent Activity Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="text-center text-slate-600 py-8">No activity recorded yet</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {activities.slice().reverse().slice(0, 20).map((activity, idx) => {
                    const Icon = getActivityIcon(activity.item_type);
                    return (
                      <div key={idx} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Icon className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-900 text-sm">
                            {activity.action.charAt(0).toUpperCase() + activity.action.slice(1)} {activity.item_type}
                          </p>
                          <p className="text-xs text-slate-600 truncate">{activity.item_title}</p>
                        </div>
                        <div className="text-xs text-slate-500 flex-shrink-0">
                          {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* User Preferences */}
          {user.preferences && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Hash className="w-5 h-5 text-indigo-600" />
                  User Preferences
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {user.preferences.favorite_categories && user.preferences.favorite_categories.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-700 mb-2">Favorite Categories</p>
                      <div className="flex flex-wrap gap-2">
                        {user.preferences.favorite_categories.map((cat, idx) => (
                          <Badge key={idx} variant="outline">{cat}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {user.preferences.interests && user.preferences.interests.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-slate-700 mb-2">Interests</p>
                      <div className="flex flex-wrap gap-2">
                        {user.preferences.interests.map((interest, idx) => (
                          <Badge key={idx} variant="outline">{interest}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}