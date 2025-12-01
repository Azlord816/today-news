import React from "react";
import { motion } from "framer-motion";
import { Star, MessageCircle, Share2, Bookmark, UserPlus, Sparkles, Trophy, Bell, TrendingUp, Gift } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const features = [
  {
    title: "Ratings & Reviews",
    icon: Star,
    gradient: "from-amber-500 to-yellow-600",
    bgGradient: "from-amber-50 to-yellow-50",
    description: "5-star rating system with detailed reviews and feedback",
    features: [
      "Star ratings (1-5)",
      "Written reviews",
      "Review photos",
      "Verified purchase badge",
      "Helpful votes",
      "Seller responses"
    ]
  },
  {
    title: "Comments & Discussions",
    icon: MessageCircle,
    gradient: "from-blue-500 to-indigo-600",
    bgGradient: "from-blue-50 to-indigo-50",
    description: "Threaded conversations and community engagement",
    features: [
      "Nested comment threads",
      "Reply to comments",
      "Like/upvote comments",
      "Mention users (@username)",
      "Rich text formatting",
      "Comment moderation"
    ]
  },
  {
    title: "Social Sharing",
    icon: Share2,
    gradient: "from-pink-500 to-rose-600",
    bgGradient: "from-pink-50 to-rose-50",
    description: "Share content across all major social platforms",
    features: [
      "Facebook sharing",
      "Twitter/X sharing",
      "LinkedIn sharing",
      "WhatsApp sharing",
      "Copy link",
      "Share analytics"
    ]
  },
  {
    title: "Bookmarks",
    icon: Bookmark,
    gradient: "from-purple-500 to-fuchsia-600",
    bgGradient: "from-purple-50 to-fuchsia-50",
    description: "Save content for later reading and reference",
    features: [
      "One-click bookmark",
      "Organize in collections",
      "Private bookmarks",
      "Quick access",
      "Cross-device sync",
      "Bookmark sharing"
    ]
  },
  {
    title: "Follow System",
    icon: UserPlus,
    gradient: "from-cyan-500 to-blue-600",
    bgGradient: "from-cyan-50 to-blue-50",
    description: "Follow sellers, instructors, and creators",
    features: [
      "Follow/unfollow users",
      "Follower count",
      "Following feed",
      "New content alerts",
      "Seller profiles",
      "Follow recommendations"
    ]
  },
  {
    title: "AI Recommendations",
    icon: Sparkles,
    gradient: "from-emerald-500 to-teal-600",
    bgGradient: "from-emerald-50 to-teal-50",
    description: "Personalized content based on your behavior",
    features: [
      "\"You might like\" suggestions",
      "Similar items",
      "Collaborative filtering",
      "Trending for you",
      "Smart homepage",
      "Email recommendations"
    ]
  },
  {
    title: "Gamification",
    icon: Trophy,
    gradient: "from-orange-500 to-amber-600",
    bgGradient: "from-orange-50 to-amber-50",
    description: "Badges, points, and achievements for engagement",
    features: [
      "Achievement badges",
      "Points system",
      "User levels",
      "Leaderboards",
      "Streak tracking",
      "Rewards program"
    ]
  },
  {
    title: "Notifications",
    icon: Bell,
    gradient: "from-red-500 to-pink-600",
    bgGradient: "from-red-50 to-pink-50",
    description: "Real-time alerts for important updates",
    features: [
      "New content alerts",
      "Reply notifications",
      "Like notifications",
      "Follow notifications",
      "Price drop alerts",
      "Email digests"
    ]
  },
  {
    title: "Trending",
    icon: TrendingUp,
    gradient: "from-violet-500 to-purple-600",
    bgGradient: "from-violet-50 to-purple-50",
    description: "Discover what's hot and popular right now",
    features: [
      "Trending products",
      "Popular courses",
      "Hot jobs",
      "Viral content",
      "Category trends",
      "Real-time updates"
    ]
  },
  {
    title: "Referral Program",
    icon: Gift,
    gradient: "from-green-500 to-emerald-600",
    bgGradient: "from-green-50 to-emerald-50",
    description: "Invite friends and earn rewards",
    features: [
      "Unique referral links",
      "Invite tracking",
      "Reward points",
      "Discount codes",
      "Leaderboard",
      "Social incentives"
    ]
  }
];

const implementationSteps = [
  {
    step: 1,
    title: "Ratings Are Live",
    description: "All products, courses, and jobs can be rated and reviewed",
    status: "implemented"
  },
  {
    step: 2,
    title: "Social Sharing Active",
    description: "Share to Facebook, Twitter, LinkedIn, WhatsApp from any detail page",
    status: "implemented"
  },
  {
    step: 3,
    title: "Comments Coming Soon",
    description: "Discussion threads will be added to create community engagement",
    status: "planned"
  },
  {
    step: 4,
    title: "Follow System Next",
    description: "Follow your favorite sellers and get notified of new content",
    status: "planned"
  }
];

export default function EngagementFeatures() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Engagement & Reach Features
              </h1>
              <p className="text-slate-600 mt-1">Modern tools to boost user engagement and viral growth</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-purple-600 via-pink-600 to-rose-600 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative z-10">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Drive Engagement & Growth
                </h2>
                <p className="text-white/90 text-lg mb-6 max-w-2xl">
                  Comprehensive suite of modern features to increase user engagement, build community, 
                  and achieve viral reach. From ratings to AI recommendations, we've got it all.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    10+ Features
                  </Badge>
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    AI-Powered
                  </Badge>
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    Social Integration
                  </Badge>
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    Real-time Updates
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className={`border-0 shadow-xl bg-gradient-to-br ${feature.bgGradient} hover:shadow-2xl transition-all duration-300 h-full`}>
                <CardContent className="p-6">
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center shadow-lg mb-4`}>
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{feature.title}</h3>
                  <p className="text-slate-600 text-sm mb-4">{feature.description}</p>
                  
                  <div className="space-y-2">
                    {feature.features.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${feature.gradient} mt-1.5 flex-shrink-0`} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8 mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Implementation Roadmap</h2>
          <div className="space-y-4">
            {implementationSteps.map((item) => (
              <div key={item.step} className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  item.status === 'implemented' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-blue-100 text-blue-600'
                }`}>
                  {item.status === 'implemented' ? '✓' : item.step}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-bold text-slate-900">{item.title}</h3>
                    <Badge variant={item.status === 'implemented' ? 'default' : 'outline'} className="text-xs">
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50 p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Why These Features Matter</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Increase Engagement</h3>
              <p className="text-sm text-slate-600">Ratings, comments, and social features keep users active and coming back</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Share2 className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Viral Growth</h3>
              <p className="text-sm text-slate-600">Social sharing and referrals help content reach new audiences organically</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Smart Personalization</h3>
              <p className="text-sm text-slate-600">AI recommendations and activity tracking create tailored experiences</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}