import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Code, Database, Workflow, Zap, Package, GitBranch, 
  Server, Shield, MessageSquare, TrendingUp, ShoppingCart,
  GraduationCap, Briefcase, CreditCard, Users, FileText,
  Globe, Layers, Box, ChevronRight
} from "lucide-react";

export default function AppArchitecture() {
  const [currentUser, setCurrentUser] = React.useState(null);

  React.useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
      
      if (user.role !== 'admin') {
        alert("Admin access required");
        window.location.href = "/";
      }
    } catch (error) {
      alert("Please log in as admin");
      window.location.href = "/";
    }
  };

  const techStack = [
    { name: "React 18", category: "Frontend Framework", icon: Code, color: "from-blue-500 to-cyan-600" },
    { name: "Tailwind CSS", category: "Styling", icon: Layers, color: "from-purple-500 to-pink-600" },
    { name: "shadcn/ui", category: "UI Components", icon: Box, color: "from-indigo-500 to-purple-600" },
    { name: "Lucide React", category: "Icons", icon: Zap, color: "from-amber-500 to-orange-600" },
    { name: "React Router", category: "Navigation", icon: GitBranch, color: "from-green-500 to-emerald-600" },
    { name: "Framer Motion", category: "Animations", icon: Zap, color: "from-rose-500 to-pink-600" },
    { name: "Recharts", category: "Data Visualization", icon: TrendingUp, color: "from-cyan-500 to-blue-600" },
    { name: "React Query", category: "State Management", icon: Database, color: "from-violet-500 to-purple-600" },
    { name: "date-fns", category: "Date Handling", icon: Package, color: "from-teal-500 to-cyan-600" },
    { name: "Base44 Backend", category: "BaaS Platform", icon: Server, color: "from-slate-700 to-slate-900" }
  ];

  const entities = [
    { name: "User", description: "Platform users with roles (admin/user) and types (seller/author/affiliate)", icon: Users },
    { name: "Article", description: "News articles with categories, ratings, and reviews", icon: FileText },
    { name: "Product", description: "E-commerce items with pricing, inventory, and affiliate support", icon: ShoppingCart },
    { name: "Course", description: "Educational courses with videos, quizzes, and live sessions", icon: GraduationCap },
    { name: "Job", description: "Job postings (freelance & full-time) with applications and milestones", icon: Briefcase },
    { name: "Order", description: "Unified order system with escrow, affiliate tracking, and payments", icon: CreditCard },
    { name: "Message", description: "Messaging system with conversations and notifications", icon: MessageSquare },
    { name: "AffiliateProgram", description: "Seller-created programs with commission structures", icon: TrendingUp },
    { name: "AffiliateAccount", description: "Affiliate registrations with earnings and payout info", icon: Users },
    { name: "AffiliateLink", description: "Unique tracking links with click and conversion data", icon: GitBranch },
    { name: "AffiliateReferral", description: "Commission records for successful referrals", icon: TrendingUp },
    { name: "RecommendationImpression", description: "Track when recommendations are shown to users", icon: TrendingUp },
    { name: "RecommendationClick", description: "Track user clicks on recommendations", icon: TrendingUp },
    { name: "Activity", description: "User activity tracking for personalization", icon: Workflow }
  ];

  const keyFlows = [
    {
      name: "Affiliate Marketing Flow",
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-600",
      steps: [
        "User registers as affiliate → AffiliateAccount created",
        "Affiliate applies to program → AffiliateApplication pending",
        "Seller approves → AffiliateLink auto-generated",
        "Affiliate shares link → Click tracked",
        "Customer purchases via link → Order created with affiliate_email",
        "Commission recorded → AffiliateReferral created",
        "Affiliate requests payout → AffiliatePayout processed by admin"
      ]
    },
    {
      name: "Escrow & Payment Flow",
      icon: CreditCard,
      color: "from-blue-500 to-indigo-600",
      steps: [
        "Buyer completes checkout → PaymentIntent created",
        "Payment successful → Order status = 'paid'",
        "Funds held in escrow → escrow_status = 'held'",
        "Product: Delivery confirmed → escrow_status = 'release_pending'",
        "Course: Instant access, auto-release after 7 days",
        "Job: Milestone-based release",
        "Funds released → seller_payout_cents transferred",
        "Platform fee & affiliate commission deducted automatically"
      ]
    },
    {
      name: "Content Publishing Flow",
      icon: FileText,
      color: "from-purple-500 to-pink-600",
      steps: [
        "Author/Seller creates content (Product/Course/Job/Article)",
        "Content status = 'draft', admin_approved = false",
        "Admin reviews in Admin Dashboard → Content Moderation tab",
        "Admin approves → admin_approved = true, status = 'active/published'",
        "Content visible to public in respective hubs",
        "Users interact → Activity tracking for recommendations"
      ]
    },
    {
      name: "Recommendation Engine Flow",
      icon: Zap,
      color: "from-amber-500 to-orange-600",
      steps: [
        "User browses platform → Activity tracked",
        "Dashboard loads → analyzeUserBehavior() calculates preferences",
        "Content scored based on: category affinity, engagement, ratings",
        "Top recommendations shown → RecommendationImpression created",
        "User clicks item → RecommendationClick tracked",
        "User converts (purchase/enroll) → conversion_type recorded",
        "Engine learns from conversions → improves future recommendations"
      ]
    },
    {
      name: "Messaging & Notifications Flow",
      icon: MessageSquare,
      color: "from-rose-500 to-red-600",
      steps: [
        "User initiates chat → Conversation created",
        "Messages sent → Message entity records",
        "Notifications triggered via NotificationService",
        "Recipients see notification bell update",
        "In-app toasts for real-time events",
        "Email notifications for critical events (enrollment, orders, etc.)"
      ]
    }
  ];

  const integrations = [
    { name: "InvokeLLM", description: "AI content generation, data extraction, smart suggestions", package: "Core" },
    { name: "SendEmail", description: "Transactional emails for orders, applications, notifications", package: "Core" },
    { name: "UploadFile", description: "File uploads to public storage (images, documents)", package: "Core" },
    { name: "GenerateImage", description: "AI-powered image generation for content", package: "Core" },
    { name: "ExtractDataFromUploadedFile", description: "Parse CSV, PDF, images for data import", package: "Core" },
    { name: "UploadPrivateFile", description: "Secure file storage with signed URL access", package: "Core" }
  ];

  const pageStructure = [
    { category: "Public Access", pages: ["Dashboard", "MyLibrary", "ArticleView"] },
    { category: "Marketplace", pages: ["EcommerceHub", "ProductDetail", "CoursesHub", "CourseDetail", "JobsHub", "JobDetail"] },
    { category: "User Account", pages: ["UserProfile", "OrderManagement", "MessagesCenter", "FreelancerJobsDashboard"] },
    { category: "Content Creation", pages: ["AddArticle", "AddProduct", "CreateCourse", "PostJob", "EditArticle", "EditProduct", "EditCourse", "EditJob"] },
    { category: "Sales Management", pages: ["SalesManagementDashboard", "SellerOrderManagement", "SellerAffiliateManagement", "SellerProgramCreator"] },
    { category: "Affiliate System", pages: ["AffiliateRegistration", "AffiliateHub", "AffiliateProgramBrowser", "AffiliateLinkManager"] },
    { category: "Admin Tools", pages: ["AdminDashboard", "RecommendationEngine", "SecurityDashboard", "InvestorPresentation", "AdminProgramApproval", "AffiliatePayoutManagement", "AffiliateAnalyticsDashboard", "AffiliateFraudDetection", "AppArchitecture"] },
    { category: "Other", pages: ["UserGuide", "TestingGuide", "BecomeSeller", "PaymentSystem", "SearchFilterFeatures"] }
  ];

  const securityFeatures = [
    "Role-based access control (admin vs user)",
    "User type permissions (seller, author, affiliate)",
    "Built-in authentication via Base44 (no custom login page)",
    "Escrow system for payment protection",
    "Audit logs for admin actions",
    "Data subject requests (GDPR compliance)",
    "Secure file storage with signed URLs",
    "Session management and tracking"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
              <Code className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                App Architecture
              </h1>
              <p className="text-slate-600 mt-1">Complete technical overview of TodayNews platform</p>
            </div>
          </div>
        </motion.div>

        <Tabs defaultValue="stack" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="stack">Tech Stack</TabsTrigger>
            <TabsTrigger value="entities">Entities</TabsTrigger>
            <TabsTrigger value="flows">Key Flows</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="pages">Pages</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          {/* Tech Stack */}
          <TabsContent value="stack">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {techStack.map((tech, idx) => (
                <motion.div
                  key={tech.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-all">
                    <CardContent className="p-6">
                      <div className={`w-12 h-12 bg-gradient-to-br ${tech.color} rounded-xl flex items-center justify-center mb-3`}>
                        <tech.icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="font-bold text-lg text-slate-900 mb-1">{tech.name}</h3>
                      <p className="text-sm text-slate-600">{tech.category}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <Card className="border-0 shadow-xl mt-6">
              <CardHeader>
                <CardTitle>Additional Libraries</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-3">
                  {["react-quill", "react-hook-form", "moment", "lodash", "react-markdown", "three.js", "react-leaflet", "@hello-pangea/dnd"].map(lib => (
                    <Badge key={lib} variant="outline" className="text-sm p-2">
                      <Package className="w-3 h-3 mr-2" />
                      {lib}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Entities */}
          <TabsContent value="entities">
            <div className="grid md:grid-cols-2 gap-4">
              {entities.map((entity, idx) => (
                <motion.div
                  key={entity.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <Card className="border-0 shadow-lg hover:shadow-xl transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <entity.icon className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 mb-1">{entity.name}</h3>
                          <p className="text-sm text-slate-600">{entity.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <Card className="border-0 shadow-xl mt-6 bg-gradient-to-br from-indigo-50 to-purple-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-600" />
                  Built-in Attributes (All Entities)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-4 gap-3">
                  {["id", "created_date", "updated_date", "created_by"].map(attr => (
                    <Badge key={attr} className="bg-indigo-600 text-white text-sm p-2">
                      {attr}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Key Flows */}
          <TabsContent value="flows">
            <div className="space-y-6">
              {keyFlows.map((flow, idx) => (
                <motion.div
                  key={flow.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="border-0 shadow-xl">
                    <CardHeader className="bg-gradient-to-r from-slate-50 to-indigo-50">
                      <CardTitle className="flex items-center gap-3">
                        <div className={`w-10 h-10 bg-gradient-to-br ${flow.color} rounded-xl flex items-center justify-center`}>
                          <flow.icon className="w-5 h-5 text-white" />
                        </div>
                        <span>{flow.name}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-3">
                        {flow.steps.map((step, stepIdx) => (
                          <div key={stepIdx} className="flex items-start gap-3">
                            <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                              <span className="text-xs font-bold text-indigo-600">{stepIdx + 1}</span>
                            </div>
                            <p className="text-sm text-slate-700 flex-1">{step}</p>
                            {stepIdx < flow.steps.length - 1 && (
                              <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* Integrations */}
          <TabsContent value="integrations">
            <Card className="border-0 shadow-xl mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-600" />
                  Base44 Core Integrations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {integrations.map((integration, idx) => (
                    <motion.div
                      key={integration.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 bg-gradient-to-r from-slate-50 to-amber-50 rounded-lg border-2 border-amber-100"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="font-bold text-slate-900 mb-1">{integration.name}</h4>
                          <p className="text-sm text-slate-600">{integration.description}</p>
                        </div>
                        <Badge className="bg-amber-600 text-white">{integration.package}</Badge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 to-cyan-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-blue-600" />
                  Base44 SDK Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 font-mono text-sm">
                  <div className="p-3 bg-white rounded-lg">
                    <p className="text-slate-600">// Import pre-initialized client</p>
                    <p className="text-blue-600">import {`{ base44 }`} from '@/api/base44Client';</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg">
                    <p className="text-slate-600">// Entity operations</p>
                    <p className="text-green-600">await base44.entities.Product.list();</p>
                    <p className="text-green-600">await base44.entities.Order.create(data);</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg">
                    <p className="text-slate-600">// Authentication</p>
                    <p className="text-purple-600">await base44.auth.me();</p>
                    <p className="text-purple-600">await base44.auth.updateMe(data);</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg">
                    <p className="text-slate-600">// Integrations</p>
                    <p className="text-amber-600">await base44.integrations.Core.InvokeLLM({`{...}`});</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pages */}
          <TabsContent value="pages">
            <div className="grid md:grid-cols-2 gap-6">
              {pageStructure.map((section, idx) => (
                <motion.div
                  key={section.category}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="border-0 shadow-xl">
                    <CardHeader className="bg-gradient-to-r from-slate-50 to-indigo-50">
                      <CardTitle className="text-lg">{section.category}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="flex flex-wrap gap-2">
                        {section.pages.map(page => (
                          <Badge key={page} variant="outline" className="text-xs">
                            {page}
                          </Badge>
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-3">
                        {section.pages.length} pages
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <Card className="border-0 shadow-xl mt-6 bg-gradient-to-br from-purple-50 to-pink-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-purple-600" />
                  Component Architecture
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-slate-700">
                  <p>• <strong>Shared Components:</strong> PaymentModal, ActivityTracker, EmbeddedLiveChat, SocialShare, ContactSellerButton, OwnerProfileCard, AffiliateTracker, NotificationBell</p>
                  <p>• <strong>Domain Components:</strong> ProductGrid, CourseGrid, JobGrid, RelatedProducts, RelatedCourses, RelatedJobs</p>
                  <p>• <strong>Admin Components:</strong> UserAnalyticsModal, ContentModerationModal, EscrowReleaseManager, PlatformSettingsManager</p>
                  <p>• <strong>Review System:</strong> RatingsSummary, ReviewForm, ReviewList</p>
                  <p>• <strong>Affiliate Components:</strong> AffiliateApplicationModal, ShareToEarnButton, WeightsConfigurator</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security">
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-red-600" />
                  Security & Access Control
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {securityFeatures.map((feature, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="flex items-start gap-3 p-4 bg-red-50 rounded-lg border-2 border-red-100"
                    >
                      <Shield className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <p className="text-slate-700">{feature}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-lg">User Roles & Permissions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-red-50 rounded-lg border-2 border-red-200">
                    <p className="font-bold text-red-900 mb-1">Admin</p>
                    <p className="text-sm text-red-700">Full platform access, moderation, analytics, user management</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg border-2 border-purple-200">
                    <p className="font-bold text-purple-900 mb-1">Seller</p>
                    <p className="text-sm text-purple-700">Manage products/courses/jobs, orders, affiliate programs</p>
                  </div>
                  <div className="p-3 bg-indigo-50 rounded-lg border-2 border-indigo-200">
                    <p className="font-bold text-indigo-900 mb-1">Author</p>
                    <p className="text-sm text-indigo-700">Create and publish articles</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg border-2 border-green-200">
                    <p className="font-bold text-green-900 mb-1">Affiliate</p>
                    <p className="text-sm text-green-700">Generate links, track commissions, request payouts</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg border-2 border-blue-200">
                    <p className="font-bold text-blue-900 mb-1">User</p>
                    <p className="text-sm text-blue-700">Browse, purchase, enroll, apply for jobs</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-lg">Payment & Escrow</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-700">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="font-semibold text-blue-900 mb-1">Supported Gateways</p>
                    <p className="text-blue-700">Stripe, PayPal, VNPay, MoMo, Bank Transfer, COD</p>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-lg">
                    <p className="font-semibold text-amber-900 mb-1">Escrow Flow</p>
                    <p className="text-amber-700">held → release_pending → released</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="font-semibold text-green-900 mb-1">Fee Structure</p>
                    <p className="text-green-700">5% platform fee + 10% on affiliate commissions</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Architecture Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-slate-900 to-indigo-900 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Globe className="w-6 h-6" />
                System Architecture Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm">
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <p className="font-bold mb-2">Frontend Layer (React SPA)</p>
                  <p className="text-white/80">Pages → Components → UI Library (shadcn) → Tailwind CSS</p>
                </div>
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <p className="font-bold mb-2">Backend as a Service (Base44)</p>
                  <p className="text-white/80">Entity Database → Authentication → Integrations (LLM, Email, Files)</p>
                </div>
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <p className="font-bold mb-2">Business Logic Layer</p>
                  <p className="text-white/80">Recommendation Engine → Affiliate Tracking → Escrow System → Notification Service</p>
                </div>
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <p className="font-bold mb-2">Data Flow</p>
                  <p className="text-white/80">User Action → Activity Tracking → Entity Updates → Real-time UI Updates → Notifications</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}