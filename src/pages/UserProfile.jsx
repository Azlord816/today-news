import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  User, Settings, ShoppingBag, Package, GraduationCap, Briefcase, 
  FileText, TrendingUp, BarChart3, Edit, LogOut, Shield, Store,
  Heart, Bookmark, Eye, MessageSquare, Award, DollarSign, Users
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

import ProfileOverviewTab from "../components/profile/ProfileOverviewTab";
import MyContentTab from "../components/profile/MyContentTab";
import SettingsTab from "../components/profile/SettingsTab";
import MobileBottomNav from "../components/shared/MobileBottomNav";

export default function UserProfile() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [orders, setOrders] = useState([]);
  const [affiliateData, setAffiliateData] = useState(null);
  const [sellerAffiliateData, setSellerAffiliateData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const [allProducts, allCourses, allJobs, allArticles, allOrders, allAffiliates] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Article.list(),
        base44.entities.Order.list(),
        base44.entities.Affiliate.list()
      ]);

      const userProducts = allProducts.filter(p => p.created_by === user.email);
      const userCourses = allCourses.filter(c => c.created_by === user.email);
      const userJobs = allJobs.filter(j => j.created_by === user.email);

      setProducts(userProducts);
      setCourses(userCourses);
      setJobs(userJobs);
      setArticles(allArticles.filter(a => a.created_by === user.email));
      setOrders(allOrders.filter(o => o.buyer_email === user.email));

      if (user.affiliate_registered) {
        const myAffiliates = allAffiliates.filter(a => a.affiliate_email === user.email);
        const approvedAffiliates = myAffiliates.filter(a => a.status === 'approved');
        
        setAffiliateData({
          applications: myAffiliates,
          approved: approvedAffiliates,
          totalEarnings: approvedAffiliates.reduce((sum, a) => sum + (a.total_earned || 0), 0),
          totalClicks: approvedAffiliates.reduce((sum, a) => sum + (a.clicks || 0), 0),
          totalConversions: approvedAffiliates.reduce((sum, a) => sum + (a.conversions || 0), 0)
        });
      }

      if (user.user_type === 'seller' || user.role === 'admin') {
        const myItemIds = [
          ...userProducts.map(p => p.id),
          ...userCourses.map(c => c.id),
          ...userJobs.map(j => j.id) // Corrected from c.id to j.id
        ];

        const myItemAffiliates = allAffiliates.filter(a => myItemIds.includes(a.item_id));
        const pendingApplications = myItemAffiliates.filter(a => a.status === 'pending' && !a.seller_approved);
        const approvedAffiliates = myItemAffiliates.filter(a => a.seller_approved);

        const ordersWithAffiliates = allOrders.filter(o => 
          o.seller_email === user.email && o.affiliate_email
        );

        setSellerAffiliateData({
          applications: myItemAffiliates,
          pending: pendingApplications,
          approved: approvedAffiliates,
          orders: ordersWithAffiliates,
          totalCommissions: ordersWithAffiliates.reduce((sum, o) => sum + (o.commission_amount || 0), 0),
          totalSales: ordersWithAffiliates.filter(o => o.status === 'released').length
        });
      }

    } catch (error) {
      console.error("Error loading user data:", error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to logout?")) {
      await base44.auth.logout();
      navigate(createPageUrl("Dashboard"));
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 pb-20 lg:pb-0">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading profile...</p>
        </div>
        <MobileBottomNav currentPage="UserProfile" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 pb-20 lg:pb-0 flex items-center justify-center">
        <div className="max-w-7xl mx-auto">
          <Card className="max-w-md mx-auto border-0 shadow-2xl">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-indigo-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Authentication Required</h2>
              <p className="text-slate-600 mb-6">Please log in to view your profile</p>
              <Button 
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                Log In
              </Button>
            </CardContent>
          </Card>
        </div>
        <MobileBottomNav currentPage="UserProfile" />
      </div>
    );
  }

  const stats = {
    products: products.length,
    courses: courses.length,
    jobs: jobs.length,
    articles: articles.length,
    orders: orders.length,
    totalSpent: orders.reduce((sum, o) => sum + (o.total_amount || 0), 0),
    affiliateEarnings: affiliateData?.totalEarnings || 0,
    sellerCommissions: sellerAffiliateData?.totalCommissions || 0,
    activeAffiliates: sellerAffiliateData?.approved.length || 0
  };

  const isSeller = currentUser.user_type === 'seller' || currentUser.role === 'admin';
  const isAuthor = currentUser.user_type === 'author' || currentUser.role === 'admin';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 pb-20 lg:pb-0">
      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex flex-col md:flex-row items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  {currentUser.profile_image_url ? (
                    <img
                      src={currentUser.profile_image_url}
                      alt={currentUser.full_name}
                      className="w-20 h-20 rounded-2xl object-cover shadow-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <span className="text-white font-bold text-3xl">
                        {currentUser.full_name?.charAt(0) || 'U'}
                      </span>
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    {currentUser.full_name}
                  </h1>
                  <p className="text-slate-600 mt-1">{currentUser.email}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <Badge className={
                      currentUser.role === 'admin' ? "bg-red-100 text-red-700 border-red-200" :
                      "bg-blue-100 text-blue-700 border-blue-200"
                    }>
                      {currentUser.role?.toUpperCase()}
                    </Badge>
                    {currentUser.user_type && currentUser.user_type !== 'user' && (
                      <Badge className={
                        currentUser.user_type === 'seller' ? "bg-purple-100 text-purple-700 border-purple-200" :
                        currentUser.user_type === 'author' ? "bg-indigo-100 text-indigo-700 border-indigo-200" :
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }>
                        {currentUser.user_type?.toUpperCase()}
                      </Badge>
                    )}
                    {currentUser.affiliate_registered && (
                      <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        AFFILIATE
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => navigate(createPageUrl("EditProfile"))}
                  variant="outline"
                  className="border-2"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="border-2 border-red-200 text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
              {[
                { label: "Products", value: stats.products, icon: Package, color: "from-pink-500 to-rose-600", show: isSeller },
                { label: "Courses", value: stats.courses, icon: GraduationCap, color: "from-indigo-500 to-purple-600", show: isSeller },
                { label: "Jobs", value: stats.jobs, icon: Briefcase, color: "from-green-500 to-emerald-600", show: isSeller },
                { label: "Articles", value: stats.articles, icon: FileText, color: "from-blue-500 to-cyan-600", show: currentUser.user_type === 'author' || currentUser.role === 'admin' },
                { label: "Orders", value: stats.orders, icon: ShoppingBag, color: "from-amber-500 to-orange-600", show: true },
                { label: "Total Spent", value: `$${stats.totalSpent.toFixed(0)}`, icon: DollarSign, color: "from-purple-500 to-fuchsia-600", show: true }
              ].filter(stat => stat.show).map((stat) => (
                <Card key={stat.label} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-3 md:p-4 text-center">
                    <div className={`w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                      <stat.icon className="w-4 h-4 md:w-5 md:h-5 text-white" />
                    </div>
                    <p className="text-xl md:text-2xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-[10px] md:text-xs text-slate-600">{stat.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>

          {/* Quick Links Section */}
          <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50 mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-600" />
                Quick Links
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Button
                  onClick={() => navigate(createPageUrl("OrderManagement"))}
                  className="h-auto py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white justify-start"
                >
                  <ShoppingBag className="w-5 h-5 mr-3 flex-shrink-0" />
                  <div className="text-left">
                    <div className="font-bold">My Orders</div>
                    <div className="text-xs opacity-90">{stats.orders} total orders</div>
                  </div>
                </Button>

                {currentUser.affiliate_registered && (
                  <Button
                    onClick={() => navigate(createPageUrl("AffiliateHub"))}
                    className="h-auto py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white justify-start"
                  >
                    <TrendingUp className="w-5 h-5 mr-3 flex-shrink-0" />
                    <div className="text-left">
                      <div className="font-bold">Affiliate Hub</div>
                      <div className="text-xs opacity-90">Manage your affiliates</div>
                    </div>
                  </Button>
                )}

                {isSeller && (
                  <Button
                    onClick={() => navigate(createPageUrl("SellerAffiliateManagement"))}
                    className="h-auto py-4 bg-gradient-to-r from-purple-600 to-fuchsia-700 text-white justify-start"
                  >
                    <Users className="w-5 h-5 mr-3 flex-shrink-0" />
                    <div className="text-left">
                      <div className="font-bold">Manage Affiliates</div>
                      <div className="text-xs opacity-90">{stats.activeAffiliates} active affiliates</div>
                    </div>
                  </Button>
                )}

                <Button
                  onClick={() => navigate(createPageUrl("AnalyticsDashboard"))}
                  className="h-auto py-4 bg-gradient-to-r from-amber-600 to-orange-700 text-white justify-start"
                >
                  <BarChart3 className="w-5 h-5 mr-3 flex-shrink-0" />
                  <div className="text-left">
                    <div className="font-bold">Analytics</div>
                    <div className="text-xs opacity-90">View your metrics</div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full h-auto" style={{ gridTemplateColumns: `repeat(${
                  2 + ((isSeller || isAuthor) ? 1 : 0) + (currentUser.role === 'admin' ? 1 : 0)
                }, minmax(0, 1fr))` }}>
                  <TabsTrigger value="overview" className="text-sm py-3">
                    <User className="w-4 h-4 mr-2" />
                    Overview
                  </TabsTrigger>
                  
                  {(isSeller || isAuthor) && (
                    <TabsTrigger value="content" className="text-sm py-3">
                      <Package className="w-4 h-4 mr-2" />
                      My Content
                    </TabsTrigger>
                  )}

                  <TabsTrigger value="settings" className="text-sm py-3">
                    <Settings className="w-4 h-4 mr-2" />
                    Settings
                  </TabsTrigger>

                  {currentUser.role === 'admin' && (
                    <TabsTrigger value="admin" className="text-sm py-3">
                      <Shield className="w-4 h-4 mr-2" />
                      Admin
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="overview" className="mt-6">
                  <ProfileOverviewTab 
                    user={currentUser} 
                    stats={stats}
                    onRefresh={loadUserData}
                  />
                </TabsContent>

                {(isSeller || isAuthor) && (
                  <TabsContent value="content" className="mt-6">
                    <MyContentTab
                      products={products}
                      courses={courses}
                      jobs={jobs}
                      articles={articles}
                      userType={currentUser.user_type}
                      onRefresh={loadUserData}
                    />
                  </TabsContent>
                )}

                <TabsContent value="settings" className="mt-6">
                  <SettingsTab
                    user={currentUser}
                    onRefresh={loadUserData}
                  />
                </TabsContent>

                {currentUser.role === 'admin' && (
                  <TabsContent value="admin" className="mt-6">
                    <Card className="border-2 border-red-200 bg-red-50/30">
                      <CardContent className="p-6">
                        <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                          <Shield className="w-6 h-6 text-red-600" />
                          Admin Quick Access
                        </h3>
                        <div className="grid md:grid-cols-2 gap-4">
                          <Button
                            onClick={() => navigate(createPageUrl("AdminDashboard"))}
                            className="bg-gradient-to-r from-red-600 to-rose-700 text-white h-auto py-4 justify-start"
                          >
                            <Shield className="w-5 h-5 mr-3 flex-shrink-0" />
                            <div className="text-left">
                              <div className="font-bold">Admin Dashboard</div>
                              <div className="text-xs opacity-90">Manage users, content & affiliates</div>
                            </div>
                          </Button>
                          <Button
                            onClick={() => navigate(createPageUrl("SellerAffiliateManagement"))}
                            className="bg-gradient-to-r from-purple-600 to-fuchsia-700 text-white h-auto py-4 justify-start"
                          >
                            <Store className="w-5 h-5 mr-3 flex-shrink-0" />
                            <div className="text-left">
                              <div className="font-bold">Seller Management</div>
                              <div className="text-xs opacity-90">Manage affiliate programs</div>
                            </div>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                )}
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>

      <MobileBottomNav currentPage="UserProfile" />
    </div>
  );
}