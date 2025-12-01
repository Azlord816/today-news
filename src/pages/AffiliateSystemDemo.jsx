import React from "react";
import { motion } from "framer-motion";
import { 
  TrendingUp, DollarSign, Users, Shield, BarChart3, Award,
  CheckCircle, Link as LinkIcon, Gift, Zap, Target, Star
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AffiliateSystemDemo() {
  const navigate = useNavigate();

  const features = [
    {
      phase: "Phase 1: Database Layer",
      items: [
        "✅ 7 Comprehensive Entities",
        "✅ AffiliateAccount - User registration",
        "✅ AffiliateProgram - Seller programs",
        "✅ AffiliateApplication - Join programs",
        "✅ AffiliateLink - Tracking URLs",
        "✅ AffiliateClick - Click tracking",
        "✅ AffiliateReferral - Conversions",
        "✅ AffiliatePayout - Payments"
      ],
      color: "from-blue-500 to-cyan-600",
      icon: Shield
    },
    {
      phase: "Phase 2: Integration Layer",
      items: [
        "✅ 40+ Backend Functions",
        "✅ Account Management",
        "✅ Program CRUD Operations",
        "✅ Link Generation & Tracking",
        "✅ Commission Calculation",
        "✅ Payout Processing",
        "✅ Analytics & Reporting"
      ],
      color: "from-purple-500 to-pink-600",
      icon: Zap
    },
    {
      phase: "Phase 3: Core UI Pages",
      items: [
        "✅ Affiliate Hub - Landing page",
        "✅ Registration (3-step wizard)",
        "✅ Affiliate Dashboard",
        "✅ Program Browser",
        "✅ Link Manager",
        "✅ Seller Management"
      ],
      color: "from-emerald-500 to-teal-600",
      icon: Star
    },
    {
      phase: "Phase 4: Advanced Features",
      items: [
        "🆕 Admin Account Moderation",
        "🆕 Seller Program Creator",
        "🆕 Payout Management UI",
        "🆕 Advanced Analytics",
        "🆕 AI Fraud Detection"
      ],
      color: "from-orange-500 to-red-600",
      icon: Award
    }
  ];

  const pages = [
    {
      title: "Affiliate Hub",
      description: "Main landing page with quick access to all features",
      url: "AffiliateHub",
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-600",
      userType: "All Users"
    },
    {
      title: "Affiliate Registration",
      description: "3-step wizard to register as an affiliate",
      url: "AffiliateRegistration",
      icon: Users,
      color: "from-purple-500 to-pink-600",
      userType: "New Affiliates"
    },
    {
      title: "Affiliate Dashboard",
      description: "View earnings, stats, and performance metrics",
      url: "AffiliateDashboard",
      icon: BarChart3,
      color: "from-blue-500 to-cyan-600",
      userType: "Affiliates"
    },
    {
      title: "Program Browser",
      description: "Browse and apply to affiliate programs",
      url: "AffiliateProgramBrowser",
      icon: Gift,
      color: "from-indigo-500 to-purple-600",
      userType: "Affiliates"
    },
    {
      title: "Link Manager",
      description: "Create and track affiliate links",
      url: "AffiliateLinkManager",
      icon: LinkIcon,
      color: "from-cyan-500 to-blue-600",
      userType: "Affiliates"
    },
    {
      title: "Seller Program Creator",
      description: "Create affiliate programs for your products",
      url: "SellerProgramCreator",
      icon: Target,
      color: "from-orange-500 to-amber-600",
      userType: "Sellers",
      badge: "NEW"
    },
    {
      title: "Seller Management",
      description: "Manage programs, applications, and payouts",
      url: "SellerAffiliateManagement",
      icon: DollarSign,
      color: "from-green-500 to-emerald-600",
      userType: "Sellers"
    },
    {
      title: "Payout Management",
      description: "Process affiliate commission payouts",
      url: "AffiliatePayoutManagement",
      icon: DollarSign,
      color: "from-emerald-500 to-teal-600",
      userType: "Admin",
      badge: "NEW"
    },
    {
      title: "Advanced Analytics",
      description: "Comprehensive performance insights & cohorts",
      url: "AffiliateAnalyticsDashboard",
      icon: BarChart3,
      color: "from-indigo-500 to-purple-600",
      userType: "Admin",
      badge: "NEW"
    },
    {
      title: "Fraud Detection",
      description: "AI-powered fraud detection & prevention",
      url: "AffiliateFraudDetection",
      icon: Shield,
      color: "from-red-500 to-orange-600",
      userType: "Admin",
      badge: "NEW"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-24 h-24 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
            <Award className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-4">
            🎉 Affiliate System Complete!
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-6">
            A comprehensive, production-ready affiliate marketing system with 40+ functions, 
            10+ pages, and advanced fraud detection.
          </p>
          <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white text-lg px-6 py-2">
            ✅ All 4 Phases Complete
          </Badge>
        </motion.div>

        {/* System Overview */}
        <Card className="mb-12 border-0 shadow-2xl bg-gradient-to-r from-indigo-600 to-purple-600">
          <CardContent className="p-8">
            <div className="grid md:grid-cols-4 gap-6 text-white">
              {[
                { label: "Total Entities", value: "7", icon: Shield },
                { label: "Backend Functions", value: "40+", icon: Zap },
                { label: "UI Pages", value: "10+", icon: Star },
                { label: "Lines of Code", value: "5000+", icon: Award }
              ].map((stat, idx) => (
                <div key={idx} className="text-center">
                  <stat.icon className="w-12 h-12 mx-auto mb-3 opacity-80" />
                  <p className="text-4xl font-bold mb-1">{stat.value}</p>
                  <p className="text-indigo-100">{stat.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Feature Phases */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-8">
            Development Phases
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((phase, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="border-0 shadow-xl h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <div className={`w-12 h-12 bg-gradient-to-br ${phase.color} rounded-xl flex items-center justify-center`}>
                        <phase.icon className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-lg">{phase.phase}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {phase.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="text-slate-700">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* All Pages */}
        <div>
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-8">
            All Available Pages
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pages.map((page, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card 
                  className="border-2 border-slate-200 hover:border-indigo-300 hover:shadow-2xl transition-all cursor-pointer group h-full"
                  onClick={() => navigate(createPageUrl(page.url))}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-14 h-14 bg-gradient-to-br ${page.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <page.icon className="w-7 h-7 text-white" />
                      </div>
                      {page.badge && (
                        <Badge className="bg-gradient-to-r from-orange-500 to-red-600 text-white">
                          {page.badge}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                      {page.title}
                    </h3>
                    <p className="text-slate-600 mb-4 text-sm">{page.description}</p>
                    <Badge variant="outline" className="text-xs">
                      {page.userType}
                    </Badge>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-12"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-r from-emerald-600 to-teal-600">
            <CardContent className="p-12 text-center">
              <h2 className="text-4xl font-bold text-white mb-4">
                Explore the System
              </h2>
              <p className="text-xl text-emerald-50 mb-8 max-w-2xl mx-auto">
                Click on any page above to explore the full affiliate marketing system. 
                Each page is fully functional with real-time data.
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Button
                  onClick={() => navigate(createPageUrl("AffiliateHub"))}
                  size="lg"
                  className="bg-white text-emerald-600 hover:bg-emerald-50 text-lg h-14 px-8"
                >
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Go to Affiliate Hub
                </Button>
                <Button
                  onClick={() => navigate(createPageUrl("AdminDashboard"))}
                  size="lg"
                  variant="outline"
                  className="bg-transparent border-2 border-white text-white hover:bg-white/10 text-lg h-14 px-8"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  Admin Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}