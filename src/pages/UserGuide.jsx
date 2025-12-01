import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BookOpen, ShoppingCart, GraduationCap, Briefcase, TrendingUp, 
  MessageSquare, Package, Star, DollarSign, Shield, Users, 
  Zap, CheckCircle, ArrowRight, Newspaper, Store, UserPlus,
  CreditCard, Eye, Share2, Heart
} from "lucide-react";
import { createPageUrl } from "@/utils";

export default function UserGuide() {
  const [activeSection, setActiveSection] = useState("getting-started");

  const sections = [
    {
      id: "getting-started",
      title: "Getting Started",
      icon: Zap,
      color: "from-blue-500 to-indigo-600"
    },
    {
      id: "marketplace",
      title: "Marketplace",
      icon: ShoppingCart,
      color: "from-pink-500 to-purple-600"
    },
    {
      id: "courses",
      title: "Courses",
      icon: GraduationCap,
      color: "from-cyan-500 to-blue-600"
    },
    {
      id: "jobs",
      title: "Jobs",
      icon: Briefcase,
      color: "from-green-500 to-emerald-600"
    },
    {
      id: "affiliates",
      title: "Affiliate Program",
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-600"
    },
    {
      id: "sellers",
      title: "Become a Seller",
      icon: Store,
      color: "from-purple-500 to-fuchsia-600"
    },
    {
      id: "payments",
      title: "Payments & Orders",
      icon: CreditCard,
      color: "from-amber-500 to-orange-600"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            TodayNews User Guide
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Everything you need to know about using our all-in-one platform for news, e-commerce, courses, jobs, and affiliate marketing.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Quick Navigation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {sections.map((section) => (
                    <Button
                      key={section.id}
                      onClick={() => setActiveSection(section.id)}
                      variant={activeSection === section.id ? "default" : "ghost"}
                      className={`w-full justify-start ${activeSection === section.id ? 'bg-gradient-to-r ' + section.color + ' text-white' : ''}`}
                    >
                      <section.icon className="w-4 h-4 mr-2" />
                      {section.title}
                    </Button>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            {/* Getting Started */}
            {activeSection === "getting-started" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                        <Zap className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Getting Started</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        Welcome to TodayNews
                      </h3>
                      <p className="text-slate-700 leading-relaxed mb-4">
                        TodayNews is your all-in-one platform for staying informed, shopping, learning, finding work, and earning passive income through our affiliate program.
                      </p>
                    </div>

                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl border-2 border-indigo-200">
                      <h4 className="font-bold text-lg text-indigo-900 mb-4">Platform Features</h4>
                      <div className="grid md:grid-cols-2 gap-4">
                        {[
                          { icon: Newspaper, text: "Stay updated with curated news articles" },
                          { icon: ShoppingCart, text: "Buy and sell products in our marketplace" },
                          { icon: GraduationCap, text: "Learn new skills through online courses" },
                          { icon: Briefcase, text: "Find freelance & full-time jobs" },
                          { icon: TrendingUp, text: "Earn commissions as an affiliate" },
                          { icon: MessageSquare, text: "Chat with sellers, instructors & clients" }
                        ].map((feature, idx) => (
                          <div key={idx} className="flex items-start gap-3 p-3 bg-white rounded-lg">
                            <feature.icon className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-slate-700">{feature.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-bold text-lg text-slate-900 mb-3">Account Setup</h4>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="font-bold text-indigo-600">1</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">Log In</p>
                            <p className="text-sm text-slate-600">Click the "Log In" button and create your account or sign in</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="font-bold text-indigo-600">2</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">Complete Your Profile</p>
                            <p className="text-sm text-slate-600">Go to User Profile to add your photo, bio, and interests</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="font-bold text-indigo-600">3</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">Explore the Platform</p>
                            <p className="text-sm text-slate-600">Browse news, products, courses, or jobs from the sidebar menu</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Marketplace */}
            {activeSection === "marketplace" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl flex items-center justify-center">
                        <ShoppingCart className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">E-commerce Marketplace</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <Eye className="w-5 h-5 text-pink-600" />
                        Browsing & Shopping
                      </h3>
                      <ul className="space-y-3">
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-pink-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Browse Products:</strong> Visit "E-commerce" to see all available products with filters by category, price, and location</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-pink-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>View Details:</strong> Click any product to see full description, images, reviews, and seller information</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-pink-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Make Purchase:</strong> Select quantity, click "Buy Now", choose payment method, and complete checkout</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-pink-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Track Order:</strong> Visit "My Orders" to track delivery status, view delivery code, and contact seller</span>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-gradient-to-br from-pink-50 to-purple-50 p-6 rounded-xl border-2 border-pink-200">
                      <h4 className="font-bold text-lg text-pink-900 mb-3">💡 Pro Tips</h4>
                      <ul className="space-y-2 text-sm text-pink-800">
                        <li>• Like products to save them for later</li>
                        <li>• Check seller ratings and reviews before purchasing</li>
                        <li>• Use the delivery code to verify your order when it arrives</li>
                        <li>• Leave reviews to help other buyers and sellers</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Courses */}
            {activeSection === "courses" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center">
                        <GraduationCap className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Online Courses</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Learning Journey</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-cyan-50 rounded-xl border-2 border-cyan-200">
                          <p className="font-semibold text-cyan-900 mb-2">1. Browse Courses</p>
                          <p className="text-sm text-cyan-800">Filter by category, level, and price. Preview intro videos before enrolling.</p>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                          <p className="font-semibold text-blue-900 mb-2">2. Enroll in Courses</p>
                          <p className="text-sm text-blue-800">Click "Enroll Now", complete payment, and get instant access to all course materials.</p>
                        </div>
                        <div className="p-4 bg-indigo-50 rounded-xl border-2 border-indigo-200">
                          <p className="font-semibold text-indigo-900 mb-2">3. Access Content</p>
                          <p className="text-sm text-indigo-800">Watch videos, attend live sessions, download slides, and take quizzes.</p>
                        </div>
                        <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                          <p className="font-semibold text-purple-900 mb-2">4. Engage & Learn</p>
                          <p className="text-sm text-purple-800">Ask questions in live chat, submit quiz answers, and interact with the instructor.</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-cyan-50 to-blue-50 p-6 rounded-xl border-2 border-cyan-200">
                      <h4 className="font-bold text-lg text-cyan-900 mb-3">🎓 Student Benefits</h4>
                      <ul className="space-y-2 text-sm text-cyan-800">
                        <li>• Lifetime access to enrolled courses</li>
                        <li>• Live sessions with instructors</li>
                        <li>• Quiz system to test your knowledge</li>
                        <li>• Direct messaging with instructors</li>
                        <li>• Course completion tracking</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Jobs */}
            {activeSection === "jobs" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                        <Briefcase className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Jobs Board</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <Tabs defaultValue="job-seeker" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="job-seeker">For Job Seekers</TabsTrigger>
                        <TabsTrigger value="employers">For Employers</TabsTrigger>
                      </TabsList>

                      <TabsContent value="job-seeker" className="space-y-4">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900 mb-3">Finding & Applying for Jobs</h3>
                          <ul className="space-y-3">
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Browse Jobs:</strong> Filter by type (freelance/full-time), category, and location</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Apply:</strong> Click "Apply Now", upload resume, and answer AI-generated interview questions</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Track Status:</strong> Monitor your application in "My Jobs" dashboard</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Get Hired:</strong> For freelance jobs, payment is held in escrow until milestones are completed</span>
                            </li>
                          </ul>
                        </div>
                      </TabsContent>

                      <TabsContent value="employers" className="space-y-4">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900 mb-3">Posting Jobs</h3>
                          <ul className="space-y-3">
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Create Listing:</strong> Choose between freelance or full-time positions</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Review Applications:</strong> AI analyzes resumes and provides candidate matching scores</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ArrowRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                              <span className="text-slate-700"><strong>Hire Freelancers:</strong> Set milestones, make secure escrow payments, and release funds as work is completed</span>
                            </li>
                          </ul>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Affiliate Program */}
            {activeSection === "affiliates" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Affiliate Program</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-xl border-2 border-emerald-200">
                      <h3 className="text-xl font-bold text-emerald-900 mb-3">💰 Earn Passive Income</h3>
                      <p className="text-emerald-800 mb-4">
                        Promote products, courses, and jobs to earn commission on every sale you refer. It's free to join and start earning!
                      </p>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-4">How It Works</h3>
                      <div className="space-y-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <UserPlus className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 mb-1">1. Register as Affiliate</p>
                            <p className="text-sm text-slate-600">Go to "Affiliate Registration", fill out your details including payment info</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Star className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 mb-1">2. Apply to Programs</p>
                            <p className="text-sm text-slate-600">Browse affiliate-enabled items, click "Become Affiliate" and submit your application</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Share2 className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 mb-1">3. Get Your Links</p>
                            <p className="text-sm text-slate-600">Once approved, you'll see "Share & Earn" buttons with your unique affiliate links</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <DollarSign className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 mb-1">4. Share & Earn</p>
                            <p className="text-sm text-slate-600">Share your links on social media, blogs, or with friends. Earn commission on every successful sale!</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Commission Rates</h3>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="p-4 bg-pink-50 rounded-xl border border-pink-200 text-center">
                          <ShoppingCart className="w-8 h-8 text-pink-600 mx-auto mb-2" />
                          <p className="font-bold text-2xl text-pink-600">5-20%</p>
                          <p className="text-sm text-slate-600">Products</p>
                        </div>
                        <div className="p-4 bg-cyan-50 rounded-xl border border-cyan-200 text-center">
                          <GraduationCap className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
                          <p className="font-bold text-2xl text-cyan-600">10-30%</p>
                          <p className="text-sm text-slate-600">Courses</p>
                        </div>
                        <div className="p-4 bg-green-50 rounded-xl border border-green-200 text-center">
                          <Briefcase className="w-8 h-8 text-green-600 mx-auto mb-2" />
                          <p className="font-bold text-2xl text-green-600">8-15%</p>
                          <p className="text-sm text-slate-600">Job Referrals</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Dashboard & Tracking</h3>
                      <p className="text-slate-700 mb-3">Visit "Affiliate Hub" to monitor your performance:</p>
                      <ul className="space-y-2">
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700">Track clicks, conversions, and earnings in real-time</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700">View pending and paid commissions</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700">Manage your affiliate links and applications</span>
                        </li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Sellers */}
            {activeSection === "sellers" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
                        <Store className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Become a Seller</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Start Selling</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
                          <p className="font-semibold text-purple-900 mb-2">Step 1: Register</p>
                          <p className="text-sm text-purple-800">Visit "Become Seller", provide your business info and bank details for payouts</p>
                        </div>
                        <div className="p-4 bg-fuchsia-50 rounded-xl border-2 border-fuchsia-200">
                          <p className="font-semibold text-fuchsia-900 mb-2">Step 2: Wait for Approval</p>
                          <p className="text-sm text-fuchsia-800">Admin will review your application (usually within 24-48 hours)</p>
                        </div>
                        <div className="p-4 bg-pink-50 rounded-xl border-2 border-pink-200">
                          <p className="font-semibold text-pink-900 mb-2">Step 3: Add Products/Courses</p>
                          <p className="text-sm text-pink-800">Once approved, add your items with AI assistance for descriptions and features</p>
                        </div>
                        <div className="p-4 bg-rose-50 rounded-xl border-2 border-rose-200">
                          <p className="font-semibold text-rose-900 mb-2">Step 4: Manage Sales</p>
                          <p className="text-sm text-rose-800">Process orders, communicate with buyers, and receive payouts automatically</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Seller Tools</h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white rounded-xl border-2 border-slate-200">
                          <Package className="w-6 h-6 text-purple-600 mb-2" />
                          <p className="font-semibold text-slate-900 mb-1">Order Management</p>
                          <p className="text-sm text-slate-600">Track orders, update shipping, confirm deliveries</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border-2 border-slate-200">
                          <TrendingUp className="w-6 h-6 text-purple-600 mb-2" />
                          <p className="font-semibold text-slate-900 mb-1">Affiliate Programs</p>
                          <p className="text-sm text-slate-600">Create programs, recruit affiliates, manage commissions</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border-2 border-slate-200">
                          <DollarSign className="w-6 h-6 text-purple-600 mb-2" />
                          <p className="font-semibold text-slate-900 mb-1">Sales Analytics</p>
                          <p className="text-sm text-slate-600">View revenue, conversion rates, and performance metrics</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border-2 border-slate-200">
                          <MessageSquare className="w-6 h-6 text-purple-600 mb-2" />
                          <p className="font-semibold text-slate-900 mb-1">Customer Chat</p>
                          <p className="text-sm text-slate-600">Respond to buyer questions in real-time</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-purple-50 to-fuchsia-50 p-6 rounded-xl border-2 border-purple-200">
                      <h4 className="font-bold text-lg text-purple-900 mb-3">💼 Platform Fees</h4>
                      <p className="text-sm text-purple-800 mb-2">• <strong>5% platform fee</strong> on all transactions</p>
                      <p className="text-sm text-purple-800 mb-2">• Automatic payout deductions for affiliate commissions (if applicable)</p>
                      <p className="text-sm text-purple-800">• Secure escrow system protects both buyers and sellers</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Payments */}
            {activeSection === "payments" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center">
                        <CreditCard className="w-6 h-6 text-white" />
                      </div>
                      <CardTitle className="text-3xl">Payments & Orders</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Payment Methods</h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        {[
                          { name: "Stripe", desc: "Credit/debit cards, international payments" },
                          { name: "PayPal", desc: "Fast checkout with PayPal account" },
                          { name: "VNPay", desc: "Popular Vietnamese payment gateway" },
                          { name: "MoMo", desc: "Mobile wallet payments" }
                        ].map((method, idx) => (
                          <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                            <p className="font-semibold text-slate-900">{method.name}</p>
                            <p className="text-sm text-slate-600">{method.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Escrow System</h3>
                      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border-2 border-blue-200">
                        <Shield className="w-8 h-8 text-blue-600 mb-3" />
                        <p className="text-slate-700 mb-4">
                          All payments are held securely in escrow until the transaction is complete, protecting both buyers and sellers.
                        </p>
                        <ul className="space-y-2 text-sm text-slate-700">
                          <li>• <strong>Products:</strong> Funds released when buyer confirms delivery</li>
                          <li>• <strong>Courses:</strong> Instant access, auto-release after 7 days</li>
                          <li>• <strong>Jobs:</strong> Released by milestone completion</li>
                        </ul>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">Managing Your Orders</h3>
                      <ul className="space-y-3">
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>View Orders:</strong> Go to "My Orders" to see all purchases and enrollments</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Track Delivery:</strong> See order status and get delivery verification codes</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Contact Seller:</strong> Message sellers directly from your orders page</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ArrowRight className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-700"><strong>Leave Reviews:</strong> Rate and review products/courses after purchase</span>
                        </li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </div>

        {/* Quick Action Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-r from-indigo-600 to-purple-600">
            <CardContent className="p-8 text-center">
              <h2 className="text-3xl font-bold text-white mb-3">Ready to Get Started?</h2>
              <p className="text-white/90 text-lg mb-6">
                Join thousands of users buying, selling, learning, and earning on TodayNews
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Button 
                  size="lg" 
                  className="bg-white text-indigo-600 hover:bg-slate-50 h-14 px-8 text-lg font-semibold shadow-xl border-0"
                  onClick={() => window.location.href = createPageUrl("EcommerceHub")}
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Start Shopping
                </Button>
                <Button 
                  size="lg" 
                  className="bg-white text-purple-600 hover:bg-slate-50 h-14 px-8 text-lg font-semibold shadow-xl border-0"
                  onClick={() => window.location.href = createPageUrl("AffiliateRegistration")}
                >
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Join Affiliate Program
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}