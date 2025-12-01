import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Shield, Users, Package, GraduationCap, Briefcase, CheckCircle, XCircle, Clock, UserPlus, Trash2, BarChart3, TrendingUp, Eye, Edit, MessageSquare, FileText, Search, Filter, Store, CreditCard, DollarSign, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import format from "date-fns/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

import UserAnalyticsModal from "../components/admin/UserAnalyticsModal";
import ContentModerationModal from "../components/admin/ContentModerationModal";
import CommentsModerationPanel from "../components/admin/CommentsModerationPanel";
import AffiliateManagementPanel from "../components/admin/AffiliateManagementPanel";
import AffiliateAccountModerationPanel from "../components/admin/AffiliateAccountModerationPanel";
import PaymentGatewaySettings from "../components/admin/PaymentGatewaySettings";
import EscrowReleaseManager from "../components/admin/EscrowReleaseManager";
import PlatformSettingsManager from "../components/admin/PlatformSettingsManager";
import RefundApprovalPanel from "../components/admin/RefundApprovalPanel";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [pendingSellers, setPendingSellers] = useState([]);
  const [pendingAuthors, setPendingAuthors] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUserForAnalytics, setSelectedUserForAnalytics] = useState(null);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [selectedContentForModeration, setSelectedContentForModeration] = useState(null);
  const [showModerationModal, setShowModerationModal] = useState(false);

  // Search & Filter States
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState({ type: "all", role: "all" });
  const [sellerSearch, setSellerSearch] = useState("");
  const [authorSearch, setAuthorSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productFilter, setProductFilter] = useState({ status: "all", category: "all", approval: "all" });
  const [courseSearch, setCourseSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState({ status: "all", category: "all", approval: "all" });
  const [jobSearch, setJobSearch] = useState("");
  const [jobFilter, setJobFilter] = useState({ status: "all", type: "all", approval: "all" });
  const [articleSearch, setArticleSearch] = useState("");
  const [articleFilter, setArticleFilter] = useState({ category: "all", approval: "all" });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Admin access required.",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const users = await base44.entities.User.list();
      setAllUsers(users);
      setPendingSellers(users.filter(u => u.user_type === 'seller' && !u.seller_approved));
      setPendingAuthors(users.filter(u => u.user_type === 'author' && !u.author_approved));

      const [productsList, coursesList, jobsList, articlesList] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Article.list()
      ]);

      setProducts(productsList);
      setCourses(coursesList);
      setJobs(jobsList);
      setArticles(articlesList);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load data. Please try again.",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  // Filter Functions
  const filteredUsers = allUsers.filter(user => {
    const matchesSearch = !userSearch || 
      user.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
      user.email?.toLowerCase().includes(userSearch.toLowerCase());
    const matchesType = userFilter.type === "all" || user.user_type === userFilter.type;
    const matchesRole = userFilter.role === "all" || user.role === userFilter.role;
    return matchesSearch && matchesType && matchesRole;
  });

  const filteredSellers = pendingSellers.filter(seller => 
    !sellerSearch || 
    seller.full_name?.toLowerCase().includes(sellerSearch.toLowerCase()) ||
    seller.email?.toLowerCase().includes(sellerSearch.toLowerCase())
  );

  const filteredAuthors = pendingAuthors.filter(author =>
    !authorSearch ||
    author.full_name?.toLowerCase().includes(authorSearch.toLowerCase()) ||
    author.email?.toLowerCase().includes(authorSearch.toLowerCase())
  );

  const filteredProducts = products.filter(product => {
    const matchesSearch = !productSearch || 
      product.name?.toLowerCase().includes(productSearch.toLowerCase()) ||
      product.description?.toLowerCase().includes(productSearch.toLowerCase());
    const matchesStatus = productFilter.status === "all" || product.status === productFilter.status;
    const matchesCategory = productFilter.category === "all" || product.category === productFilter.category;
    const matchesApproval = productFilter.approval === "all" || 
      (productFilter.approval === "approved" && product.admin_approved) ||
      (productFilter.approval === "pending" && !product.admin_approved);
    return matchesSearch && matchesStatus && matchesCategory && matchesApproval;
  });

  const filteredCourses = courses.filter(course => {
    const matchesSearch = !courseSearch || 
      course.title?.toLowerCase().includes(courseSearch.toLowerCase()) ||
      course.description?.toLowerCase().includes(courseSearch.toLowerCase()) ||
      course.instructor?.toLowerCase().includes(courseSearch.toLowerCase());
    const matchesStatus = courseFilter.status === "all" || course.status === courseFilter.status;
    const matchesCategory = courseFilter.category === "all" || course.category === courseFilter.category;
    const matchesApproval = courseFilter.approval === "all" || 
      (courseFilter.approval === "approved" && course.admin_approved) ||
      (courseFilter.approval === "pending" && !course.admin_approved);
    return matchesSearch && matchesStatus && matchesCategory && matchesApproval;
  });

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = !jobSearch || 
      job.title?.toLowerCase().includes(jobSearch.toLowerCase()) ||
      job.company?.toLowerCase().includes(jobSearch.toLowerCase()) ||
      job.description?.toLowerCase().includes(jobSearch.toLowerCase());
    const matchesStatus = jobFilter.status === "all" || job.status === jobFilter.status;
    const matchesType = jobFilter.type === "all" || job.job_type === jobFilter.type;
    const matchesApproval = jobFilter.approval === "all" || 
      (jobFilter.approval === "approved" && job.admin_approved) ||
      (jobFilter.approval === "pending" && !job.admin_approved);
    return matchesSearch && matchesStatus && matchesType && matchesApproval;
  });

  const filteredArticles = articles.filter(article => {
    const matchesSearch = !articleSearch || 
      article.title?.toLowerCase().includes(articleSearch.toLowerCase()) ||
      article.summary?.toLowerCase().includes(articleSearch.toLowerCase()) ||
      article.author?.toLowerCase().includes(articleSearch.toLowerCase());
    const matchesCategory = articleFilter.category === "all" || article.category === articleFilter.category;
    const matchesApproval = articleFilter.approval === "all" || 
      (articleFilter.approval === "approved" && article.admin_approved) ||
      (articleFilter.approval === "pending" && !article.admin_approved);
    return matchesSearch && matchesCategory && matchesApproval;
  });

  const handleApproveSeller = async (userId) => {
    try {
      await base44.entities.User.update(userId, { seller_approved: true });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, seller_approved: true, user_type: u.user_type === 'user' ? 'seller' : u.user_type } : u
      ));
      setPendingSellers(pendingSellers.filter(s => s.id !== userId));
      
      toast({
        title: "Success",
        description: "Seller approved successfully."
      });
    } catch (error) {
      console.error("Approve error:", error);
      toast({
        title: "Error",
        description: "Failed to approve seller.",
        variant: "destructive"
      });
    }
  };

  const handleRejectSeller = async (userId) => {
    try {
      await base44.entities.User.update(userId, { user_type: "user", seller_approved: false });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, user_type: "user", seller_approved: false } : u
      ));
      setPendingSellers(pendingSellers.filter(s => s.id !== userId));
      
      toast({
        title: "Success",
        description: "Seller application rejected."
      });
    } catch (error) {
      console.error("Reject error:", error);
      toast({
        title: "Error",
        description: "Failed to reject seller.",
        variant: "destructive"
      });
    }
  };

  const handleApproveAuthor = async (userId) => {
    try {
      await base44.entities.User.update(userId, { author_approved: true });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, author_approved: true, user_type: u.user_type === 'user' ? 'author' : u.user_type } : u
      ));
      setPendingAuthors(pendingAuthors.filter(a => a.id !== userId));
      
      toast({
        title: "Success",
        description: "Author approved successfully."
      });
    } catch (error) {
      console.error("Approve error:", error);
      toast({
        title: "Error",
        description: "Failed to approve author.",
        variant: "destructive"
      });
    }
  };

  const handleRejectAuthor = async (userId) => {
    try {
      await base44.entities.User.update(userId, { user_type: "user", author_approved: false });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, user_type: "user", author_approved: false } : u
      ));
      setPendingAuthors(pendingAuthors.filter(a => a.id !== userId));
      
      toast({
        title: "Success",
        description: "Author application rejected."
      });
    } catch (error) {
      console.error("Reject error:", error);
      toast({
        title: "Error",
        description: "Failed to reject author.",
        variant: "destructive"
      });
    }
  };

  const handleAssignAuthor = async (userId) => {
    if (!confirm("Assign this user as an Author? They will be able to write and publish articles.")) return;
    
    try {
      await base44.entities.User.update(userId, { 
        user_type: "author", 
        author_approved: true,
        author_application_date: new Date().toISOString()
      });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, user_type: "author", author_approved: true } : u
      ));
      
      toast({
        title: "Success",
        description: "User assigned as Author."
      });
    } catch (error) {
      console.error("Assign error:", error);
      toast({
        title: "Error",
        description: "Failed to assign author.",
        variant: "destructive"
      });
    }
  };

  const handleUpgradeToSeller = async (userId) => {
    try {
      await base44.entities.User.update(userId, { 
        user_type: "seller", 
        seller_approved: true,
        seller_application_date: new Date().toISOString()
      });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, user_type: "seller", seller_approved: true } : u
      ));
      
      toast({
        title: "Success",
        description: "User upgraded to seller."
      });
    } catch (error) {
      console.error("Upgrade error:", error);
      toast({
        title: "Error",
        description: "Failed to upgrade user.",
        variant: "destructive"
      });
    }
  };

  const handleDowngradeToUser = async (userId) => {
    if (!confirm("Are you sure you want to revoke this user's seller/author privileges?")) return;
    
    try {
      await base44.entities.User.update(userId, { 
        user_type: "user", 
        seller_approved: false,
        author_approved: false
      });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, user_type: "user", seller_approved: false, author_approved: false } : u
      ));
      
      toast({
        title: "Success",
        description: "User privileges revoked."
      });
    } catch (error) {
      console.error("Downgrade error:", error);
      toast({
        title: "Error",
        description: "Failed to revoke privileges.",
        variant: "destructive"
      });
    }
  };

  const handleMakeAdmin = async (userId) => {
    if (!confirm("Are you sure you want to make this user an Admin? They will have full platform access.")) return;
    
    try {
      await base44.entities.User.update(userId, { role: "admin" });
      
      setAllUsers(allUsers.map(u => 
        u.id === userId ? { ...u, role: "admin" } : u
      ));
      
      toast({
        title: "Success",
        description: "User promoted to Admin."
      });
    } catch (error) {
      console.error("Make admin error:", error);
      toast({
        title: "Error",
        description: "Failed to promote user to admin.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteContent = async (type, id) => {
    if (!confirm("Are you sure you want to delete this content?")) return;

    try {
      if (type === 'product') {
        await base44.entities.Product.delete(id);
        setProducts(products.filter(p => p.id !== id));
      } else if (type === 'course') {
        await base44.entities.Course.delete(id);
        setCourses(courses.filter(c => c.id !== id));
      } else if (type === 'job') {
        await base44.entities.Job.delete(id);
        setJobs(jobs.filter(j => j.id !== id));
      } else if (type === 'article') {
        await base44.entities.Article.delete(id);
        setArticles(articles.filter(a => a.id !== id));
      }
      toast({
        title: "Success",
        description: "Content deleted successfully."
      });
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Error",
        description: "Failed to delete content.",
        variant: "destructive"
      });
    }
  };

  const handleViewAnalytics = (user) => {
    setSelectedUserForAnalytics(user);
    setShowAnalyticsModal(true);
  };

  const handleModerateContent = (content, type) => {
    setSelectedContentForModeration({ ...content, contentType: type });
    setShowModerationModal(true);
  };

  const handleApproveContent = async (type, id) => {
    try {
      let updateData = { admin_approved: true };
      
      if (type === 'product') {
        updateData.status = 'active';
        await base44.entities.Product.update(id, updateData);
        setProducts(products.map(p => 
          p.id === id ? { ...p, ...updateData } : p
        ));
      } else if (type === 'course') {
        updateData.status = 'published';
        await base44.entities.Course.update(id, updateData);
        setCourses(courses.map(c => 
          c.id === id ? { ...c, ...updateData } : c
        ));
      } else if (type === 'job') {
        updateData.status = 'active';
        await base44.entities.Job.update(id, updateData);
        setJobs(jobs.map(j => 
          j.id === id ? { ...j, ...updateData } : j
        ));
      } else if (type === 'article') {
        await base44.entities.Article.update(id, updateData);
        setArticles(articles.map(a => 
          a.id === id ? { ...a, ...updateData } : a
        ));
      }
      toast({
        title: "Success",
        description: "Content approved successfully!"
      });
    } catch (error) {
      console.error("Approve error:", error);
      toast({
        title: "Error",
        description: "Failed to approve content.",
        variant: "destructive"
      });
    }
  };

  const handleModerationSave = async () => {
    // Reload data after moderation changes to ensure all lists are consistent
    await loadData();
    setShowModerationModal(false);
    setSelectedContentForModeration(null);
  };

  const getRoleBadgeColor = (role) => {
    return role === 'admin' ? "bg-red-100 text-red-700 border-red-200" : "bg-blue-100 text-blue-700 border-blue-200";
  };

  const getUserTypeBadgeColor = (userType) => {
    const colors = {
      user: "bg-blue-100 text-blue-700 border-blue-200",
      seller: "bg-purple-100 text-purple-700 border-purple-200",
      author: "bg-indigo-100 text-indigo-700 border-indigo-200",
      admin: "bg-red-100 text-red-700 border-red-200"
    };
    return colors[userType] || colors.user;
  };

  const getStatusBadgeColor = (status) => {
    const colors = {
      draft: "bg-slate-100 text-slate-700",
      active: "bg-green-100 text-green-700",
      published: "bg-green-100 text-green-700",
      pending: "bg-yellow-100 text-yellow-700",
      archived: "bg-slate-100 text-slate-700",
      closed: "bg-red-100 text-red-700",
      open: "bg-green-100 text-green-700"
    };
    return colors[status] || colors.draft;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-orange-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const stats = {
    totalUsers: allUsers.length,
    sellers: allUsers.filter(u => u.user_type === 'seller' && u.seller_approved).length,
    authors: allUsers.filter(u => u.user_type === 'author' && u.author_approved).length,
    pendingSellers: pendingSellers.length,
    pendingAuthors: pendingAuthors.length,
    products: products.length,
    courses: courses.length,
    jobs: jobs.length,
    articles: articles.length,
    pendingProducts: products.filter(p => !p.admin_approved).length,
    pendingCourses: courses.filter(c => !c.admin_approved).length,
    pendingJobs: jobs.filter(j => !j.admin_approved).length,
    pendingArticles: articles.filter(a => !a.admin_approved).length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-orange-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Admin Dashboard
              </h1>
              <p className="text-slate-600 mt-1">Manage users, content, and comments with advanced search & filters</p>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
          {[
            { label: "Users", value: stats.totalUsers, icon: Users, color: "from-blue-500 to-indigo-600" },
            { label: "Authors", value: stats.authors, icon: FileText, color: "from-indigo-500 to-purple-600" },
            { label: "Sellers", value: stats.sellers, icon: Store, color: "from-purple-500 to-fuchsia-600" },
            { label: "Pending", value: stats.pendingSellers + stats.pendingAuthors, icon: Clock, color: "from-amber-500 to-orange-600" },
            { label: "Products", value: stats.products, icon: Package, color: "from-pink-500 to-rose-600" },
            { label: "Courses", value: stats.courses, icon: GraduationCap, color: "from-cyan-500 to-blue-600" },
            { label: "Jobs", value: stats.jobs, icon: Briefcase, color: "from-green-500 to-emerald-600" },
            { label: "Articles", value: stats.articles, icon: FileText, color: "from-violet-500 to-purple-600" }
          ].map((stat, idx) => (
            <Card key={stat.label} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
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

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-indigo-600" />
              Admin Management with Search & Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="content" className="w-full">
              <TabsList className="grid w-full grid-cols-7 mb-6">
                <TabsTrigger value="content" className="text-sm">Content Moderation</TabsTrigger>
                <TabsTrigger value="users" className="text-sm">User Management</TabsTrigger>
                <TabsTrigger value="affiliates" className="text-sm">Affiliate Program</TabsTrigger>
                <TabsTrigger value="affiliate-accounts" className="text-sm">Affiliate Accounts</TabsTrigger>
                <TabsTrigger value="payment-gateways" className="text-sm flex items-center gap-1">
                  <CreditCard className="w-4 h-4" />
                  Payment Gateways
                </TabsTrigger>
                <TabsTrigger value="escrow" className="text-sm flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  Escrow
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-sm flex items-center gap-1">
                  <Settings className="w-4 h-4" />
                  Settings
                </TabsTrigger>
              </TabsList>

              {/* CONTENT MODERATION TAB (NESTED TABS FOR PRODUCTS, COURSES, JOBS, ARTICLES) */}
              <TabsContent value="content">
                <Card className="border-0 shadow-none bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-0">
                    <Tabs defaultValue="products">
                      <TabsList className="grid w-full grid-cols-5 mb-6">
                        <TabsTrigger value="products">Products ({filteredProducts.length})</TabsTrigger>
                        <TabsTrigger value="courses">Courses ({filteredCourses.length})</TabsTrigger>
                        <TabsTrigger value="jobs">Jobs ({filteredJobs.length})</TabsTrigger>
                        <TabsTrigger value="articles">Articles ({filteredArticles.length})</TabsTrigger>
                        <TabsTrigger value="comments">Comments</TabsTrigger>
                      </TabsList>

                      {/* PRODUCTS TAB */}
                      <TabsContent value="products">
                        {/* Search & Filters */}
                        <div className="mb-6 space-y-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <Input
                              type="search"
                              placeholder="Search products by name or description..."
                              value={productSearch}
                              onChange={(e) => setProductSearch(e.target.value)}
                              className="pl-10 h-12 rounded-xl border-2"
                            />
                          </div>
                          <div className="flex gap-3 flex-wrap">
                            <Select value={productFilter.status} onValueChange={(value) => setProductFilter({...productFilter, status: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                                <SelectItem value="discontinued">Discontinued</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={productFilter.category} onValueChange={(value) => setProductFilter({...productFilter, category: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Category" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                <SelectItem value="electronics">Electronics</SelectItem>
                                <SelectItem value="clothing">Clothing</SelectItem>
                                <SelectItem value="books">Books</SelectItem>
                                <SelectItem value="home">Home</SelectItem>
                                <SelectItem value="sports">Sports</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={productFilter.approval} onValueChange={(value) => setProductFilter({...productFilter, approval: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Approval" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="pending">Pending Review</SelectItem>
                              </SelectContent>
                            </Select>
                            {(productSearch || productFilter.status !== "all" || productFilter.category !== "all" || productFilter.approval !== "all") && (
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setProductSearch("");
                                  setProductFilter({ status: "all", category: "all", approval: "all" });
                                }}
                                className="border-2"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {filteredProducts.length === 0 ? (
                            <p className="text-center py-12 text-slate-600">No products found</p>
                          ) : (
                            filteredProducts.map(product => (
                              <Card key={product.id} className="border-2 hover:shadow-lg transition-shadow">
                                <CardContent className="p-6">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-3 mb-2">
                                        <h4 className="font-bold text-lg text-slate-900">{product.name}</h4>
                                        <Badge className={getStatusBadgeColor(product.status)}>
                                          {product.status}
                                        </Badge>
                                        {!product.admin_approved && (
                                          <Badge className="bg-amber-100 text-amber-700">
                                            Pending Review
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-sm text-slate-600 mb-2">By: {product.created_by}</p>
                                      <div 
                                        className="text-sm text-slate-700 line-clamp-2 break-words"
                                        dangerouslySetInnerHTML={{ __html: product.description || '' }}
                                      />
                                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                                        <span>Price: ${product.price}</span>
                                        <span>Stock: {product.stock_quantity}</span>
                                        <span><Eye className="inline-block w-3 h-3 mr-1" />{product.views_count || 0}</span>
                                        <span><MessageSquare className="inline-block w-3 h-3 mr-1" />{product.comments_count || 0}</span>
                                        <span>Created: {format(new Date(product.created_date), 'MMM d, yyyy')}</span>
                                      </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {!product.admin_approved && (
                                        <Button
                                          onClick={() => handleApproveContent('product', product.id)}
                                          size="sm"
                                          className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                                        >
                                          <CheckCircle className="w-4 h-4 mr-1" />
                                          Approve
                                        </Button>
                                      )}
                                      <Button
                                        onClick={() => handleModerateContent(product, 'product')}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Edit className="w-4 h-4 mr-1" />
                                        Moderate
                                      </Button>
                                      <Button
                                        onClick={() => navigate(createPageUrl("ProductDetail") + "?id=" + product.id)}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Eye className="w-4 h-4 mr-1" />
                                        View
                                      </Button>
                                      <Button
                                        onClick={() => handleDeleteContent('product', product.id)}
                                        size="sm"
                                        variant="destructive"
                                        className="whitespace-nowrap"
                                      >
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))
                          )}
                        </div>
                      </TabsContent>

                      {/* COURSES TAB */}
                      <TabsContent value="courses">
                        {/* Search & Filters */}
                        <div className="mb-6 space-y-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <Input
                              type="search"
                              placeholder="Search courses by title, instructor, or description..."
                              value={courseSearch}
                              onChange={(e) => setCourseSearch(e.target.value)}
                              className="pl-10 h-12 rounded-xl border-2"
                            />
                          </div>
                          <div className="flex gap-3 flex-wrap">
                            <Select value={courseFilter.status} onValueChange={(value) => setCourseFilter({...courseFilter, status: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="published">Published</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={courseFilter.category} onValueChange={(value) => setCourseFilter({...courseFilter, category: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Category" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                <SelectItem value="programming">Programming</SelectItem>
                                <SelectItem value="business">Business</SelectItem>
                                <SelectItem value="design">Design</SelectItem>
                                <SelectItem value="marketing">Marketing</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={courseFilter.approval} onValueChange={(value) => setCourseFilter({...courseFilter, approval: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Approval" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="pending">Pending Review</SelectItem>
                              </SelectContent>
                            </Select>
                            {(courseSearch || courseFilter.status !== "all" || courseFilter.category !== "all" || courseFilter.approval !== "all") && (
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setCourseSearch("");
                                  setCourseFilter({ status: "all", category: "all", approval: "all" });
                                }}
                                className="border-2"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {filteredCourses.length === 0 ? (
                            <p className="text-center py-12 text-slate-600">No courses found</p>
                          ) : (
                            filteredCourses.map(course => (
                              <Card key={course.id} className="border-2 hover:shadow-lg transition-shadow">
                                <CardContent className="p-6">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-3 mb-2">
                                        <h4 className="font-bold text-lg text-slate-900">{course.title}</h4>
                                        <Badge className={getStatusBadgeColor(course.status)}>
                                          {course.status}
                                        </Badge>
                                        {!course.admin_approved && (
                                          <Badge className="bg-amber-100 text-amber-700">
                                            Pending Review
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-sm text-slate-600 mb-2">By: {course.instructor} | {course.created_by}</p>
                                      <div 
                                        className="text-sm text-slate-700 line-clamp-2 break-words"
                                        dangerouslySetInnerHTML={{ __html: course.description || '' }}
                                      />
                                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                                        <span>Price: ${course.price || 'Free'}</span>
                                        <span><Users className="inline-block w-3 h-3 mr-1" />{course.enrollments_count || 0}</span>
                                        <span><Eye className="inline-block w-3 h-3 mr-1" />{course.views_count || 0}</span>
                                        <span><MessageSquare className="inline-block w-3 h-3 mr-1" />{course.comments_count || 0}</span>
                                        <span>Created: {format(new Date(course.created_date), 'MMM d, yyyy')}</span>
                                      </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {!course.admin_approved && (
                                        <Button
                                          onClick={() => handleApproveContent('course', course.id)}
                                          size="sm"
                                          className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                                        >
                                          <CheckCircle className="w-4 h-4 mr-1" />
                                          Approve
                                        </Button>
                                      )}
                                      <Button
                                        onClick={() => handleModerateContent(course, 'course')}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Edit className="w-4 h-4 mr-1" />
                                        Moderate
                                      </Button>
                                      <Button
                                        onClick={() => navigate(createPageUrl("CourseDetail") + "?id=" + course.id)}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Eye className="w-4 h-4 mr-1" />
                                        View
                                      </Button>
                                      <Button
                                        onClick={() => handleDeleteContent('course', course.id)}
                                        size="sm"
                                        variant="destructive"
                                        className="whitespace-nowrap"
                                      >
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))
                          )}
                        </div>
                      </TabsContent>

                      {/* JOBS TAB */}
                      <TabsContent value="jobs">
                        {/* Search & Filters */}
                        <div className="mb-6 space-y-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <Input
                              type="search"
                              placeholder="Search jobs by title, company, or description..."
                              value={jobSearch}
                              onChange={(e) => setJobSearch(e.target.value)}
                              className="pl-10 h-12 rounded-xl border-2"
                            />
                          </div>
                          <div className="flex gap-3 flex-wrap">
                            <Select value={jobFilter.status} onValueChange={(value) => setJobFilter({...jobFilter, status: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={jobFilter.type} onValueChange={(value) => setJobFilter({...jobFilter, type: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Job Type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="full_time">Full Time</SelectItem>
                                <SelectItem value="part_time">Part Time</SelectItem>
                                <SelectItem value="contract">Contract</SelectItem>
                                <SelectItem value="internship">Internship</SelectItem>
                                <SelectItem value="remote">Remote</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={jobFilter.approval} onValueChange={(value) => setJobFilter({...jobFilter, approval: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Approval" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="pending">Pending Review</SelectItem>
                              </SelectContent>
                            </Select>
                            {(jobSearch || jobFilter.status !== "all" || jobFilter.type !== "all" || jobFilter.approval !== "all") && (
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setJobSearch("");
                                  setJobFilter({ status: "all", type: "all", approval: "all" });
                                }}
                                className="border-2"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {filteredJobs.length === 0 ? (
                            <p className="text-center py-12 text-slate-600">No jobs found</p>
                          ) : (
                            filteredJobs.map(job => (
                              <Card key={job.id} className="border-2 hover:shadow-lg transition-shadow">
                                <CardContent className="p-6">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-3 mb-2">
                                        <h4 className="font-bold text-lg text-slate-900">{job.title}</h4>
                                        <Badge className={getStatusBadgeColor(job.status)}>
                                          {job.status}
                                        </Badge>
                                        {!job.admin_approved && (
                                          <Badge className="bg-amber-100 text-amber-700">
                                            Pending Review
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-sm text-slate-600 mb-2">Company: {job.company} | Posted by: {job.created_by}</p>
                                      <div 
                                        className="text-sm text-slate-700 line-clamp-2 break-words"
                                        dangerouslySetInnerHTML={{ __html: job.description || '' }}
                                      />
                                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                                        <span>Location: {job.location}</span>
                                        <span>Type: {job.job_type}</span>
                                        <span><Briefcase className="inline-block w-3 h-3 mr-1" />{job.applications_count || 0}</span>
                                        <span><Eye className="inline-block w-3 h-3 mr-1" />{job.views_count || 0}</span>
                                      </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {!job.admin_approved && (
                                        <Button
                                          onClick={() => handleApproveContent('job', job.id)}
                                          size="sm"
                                          className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                                        >
                                          <CheckCircle className="w-4 h-4 mr-1" />
                                          Approve
                                        </Button>
                                      )}
                                      <Button
                                        onClick={() => handleModerateContent(job, 'job')}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Edit className="w-4 h-4 mr-1" />
                                        Moderate
                                      </Button>
                                      <Button
                                        onClick={() => navigate(createPageUrl("JobDetail") + "?id=" + job.id)}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Eye className="w-4 h-4 mr-1" />
                                        View
                                      </Button>
                                      <Button
                                        onClick={() => handleDeleteContent('job', job.id)}
                                        size="sm"
                                        variant="destructive"
                                        className="whitespace-nowrap"
                                      >
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))
                          )}
                        </div>
                      </TabsContent>

                      {/* ARTICLES TAB */}
                      <TabsContent value="articles">
                        {/* Search & Filters */}
                        <div className="mb-6 space-y-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <Input
                              type="search"
                              placeholder="Search articles by title, author, or summary..."
                              value={articleSearch}
                              onChange={(e) => setArticleSearch(e.target.value)}
                              className="pl-10 h-12 rounded-xl border-2"
                            />
                          </div>
                          <div className="flex gap-3 flex-wrap">
                            <Select value={articleFilter.category} onValueChange={(value) => setArticleFilter({...articleFilter, category: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Category" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                <SelectItem value="technology">Technology</SelectItem>
                                <SelectItem value="business">Business</SelectItem>
                                <SelectItem value="politics">Politics</SelectItem>
                                <SelectItem value="science">Science</SelectItem>
                                <SelectItem value="health">Health</SelectItem>
                              </SelectContent>
                            </Select>
                            <Select value={articleFilter.approval} onValueChange={(value) => setArticleFilter({...articleFilter, approval: value})}>
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Approval" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="pending">Pending Review</SelectItem>
                              </SelectContent>
                            </Select>
                            {(articleSearch || articleFilter.category !== "all" || articleFilter.approval !== "all") && (
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setArticleSearch("");
                                  setArticleFilter({ category: "all", approval: "all" });
                                }}
                                className="border-2"
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Clear
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {filteredArticles.length === 0 ? (
                            <p className="text-center py-12 text-slate-600">No articles found</p>
                          ) : (
                            filteredArticles.map(article => (
                              <Card key={article.id} className="border-2 hover:shadow-lg transition-shadow">
                                <CardContent className="p-6">
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-3 mb-2">
                                        <h4 className="font-bold text-lg text-slate-900">{article.title}</h4>
                                        {article.category && (
                                          <Badge variant="outline">{article.category}</Badge>
                                        )}
                                        {article.admin_approved ? (
                                          <Badge className="bg-green-100 text-green-700">
                                            Published
                                          </Badge>
                                        ) : (
                                          <Badge className="bg-amber-100 text-amber-700">
                                            Pending Review
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="text-sm text-slate-600 mb-2">By: {article.author} | Created by: {article.created_by}</p>
                                      <p className="text-sm text-slate-700">{article.summary?.substring(0, 150)}...</p>
                                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                                        <span>Source: {article.source || 'N/A'}</span>
                                        <span><Eye className="inline-block w-3 h-3 mr-1" />{article.views_count || 0}</span>
                                        <span><MessageSquare className="inline-block w-3 h-3 mr-1" />{article.comments_count || 0}</span>
                                        <span>Created: {format(new Date(article.created_date), 'MMM d, yyyy')}</span>
                                        {article.reading_time && <span>{article.reading_time}m read</span>}
                                      </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {!article.admin_approved && (
                                        <Button
                                          onClick={() => handleApproveContent('article', article.id)}
                                          size="sm"
                                          className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                                        >
                                          <CheckCircle className="w-4 h-4 mr-1" />
                                          Approve
                                        </Button>
                                      )}
                                      <Button
                                        onClick={() => handleModerateContent(article, 'article')}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Edit className="w-4 h-4 mr-1" />
                                        Moderate
                                      </Button>
                                      <Button
                                        onClick={() => navigate(createPageUrl("ArticleView") + "?id=" + article.id)}
                                        size="sm"
                                        variant="outline"
                                        className="whitespace-nowrap"
                                      >
                                        <Eye className="w-4 h-4 mr-1" />
                                        View
                                      </Button>
                                      <Button
                                        onClick={() => handleDeleteContent('article', article.id)}
                                        size="sm"
                                        variant="destructive"
                                        className="whitespace-nowrap"
                                      >
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))
                          )}
                        </div>
                      </TabsContent>

                      <TabsContent value="comments">
                        <CommentsModerationPanel
                          products={products}
                          courses={courses}
                          jobs={jobs}
                          articles={articles}
                          onReload={loadData}
                        />
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* USER MANAGEMENT TAB */}
              <TabsContent value="users">
                {/* Search & Filters */}
                <div className="mb-6 space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <Input
                      type="search"
                      placeholder="Search users by name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-10 h-12 rounded-xl border-2"
                    />
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    <Select value={userFilter.type} onValueChange={(value) => setUserFilter({...userFilter, type: value})}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="User Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="user">Regular Users</SelectItem>
                        <SelectItem value="seller">Sellers</SelectItem>
                        <SelectItem value="author">Authors</SelectItem>
                        <SelectItem value="admin">Admins</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={userFilter.role} onValueChange={(value) => setUserFilter({...userFilter, role: value})}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Platform Role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    {(userSearch || userFilter.type !== "all" || userFilter.role !== "all") && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setUserSearch("");
                          setUserFilter({ type: "all", role: "all" });
                        }}
                        className="border-2"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Clear Filters
                      </Button>
                    )}
                  </div>
                </div>

                {/* Pending Author Applications */}
                <h3 className="text-xl font-semibold text-slate-800 mb-4 mt-6 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  Pending Author Applications ({filteredAuthors.length})
                </h3>
                {filteredAuthors.length === 0 ? (
                  <div className="text-center py-6 border-2 border-dashed rounded-lg bg-slate-50 mb-8">
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <p className="text-slate-600">No pending author applications found</p>
                  </div>
                ) : (
                  <div className="space-y-4 mb-8">
                    {filteredAuthors.map(author => (
                      <Card key={author.id} className="border-2">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                                  <span className="text-white font-bold text-xl">
                                    {author.full_name ? author.full_name.charAt(0) : 'A'}
                                  </span>
                                </div>
                                <div>
                                  <h3 className="font-bold text-lg text-slate-900">{author.full_name}</h3>
                                  <p className="text-sm text-slate-600">{author.email}</p>
                                </div>
                              </div>
                              
                              {author.bio && (
                                <p className="text-sm text-slate-700 mb-3 p-4 bg-slate-50 rounded-lg">{author.bio}</p>
                              )}
                              
                              <div className="text-xs text-slate-500">
                                Applied: {format(new Date(author.author_application_date || author.created_date), 'MMM d, yyyy')}
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button
                                onClick={() => handleApproveAuthor(author.id)}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white whitespace-nowrap"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => handleRejectAuthor(author.id)}
                                size="sm"
                                variant="destructive"
                                className="whitespace-nowrap"
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Pending Seller Applications */}
                <h3 className="text-xl font-semibold text-slate-800 mb-4 mt-6 flex items-center gap-2">
                  <Store className="w-5 h-5 text-purple-600" />
                  Pending Seller Applications ({filteredSellers.length})
                </h3>
                {filteredSellers.length === 0 ? (
                  <div className="text-center py-6 border-2 border-dashed rounded-lg bg-slate-50 mb-8">
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <p className="text-slate-600">No pending seller applications found</p>
                  </div>
                ) : (
                  <div className="space-y-4 mb-8">
                    {filteredSellers.map(seller => (
                      <Card key={seller.id} className="border-2">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
                                  <span className="text-white font-bold text-xl">
                                    {seller.full_name ? seller.full_name.charAt(0) : 'S'}
                                  </span>
                                </div>
                                <div>
                                  <h3 className="font-bold text-lg text-slate-900">{seller.full_name}</h3>
                                  <p className="text-sm text-slate-600">{seller.email}</p>
                                </div>
                              </div>
                              
                              <div className="grid md:grid-cols-2 gap-4 mt-4 p-4 bg-slate-50 rounded-xl">
                                <div>
                                  <p className="text-xs text-slate-500 mb-1">Contact</p>
                                  <p className="text-sm font-semibold text-slate-900">{seller.mobile_number || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-slate-500 mb-1">Address</p>
                                  <p className="text-sm font-semibold text-slate-900">{seller.address || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-slate-500 mb-1">Bank Account</p>
                                  <p className="text-sm font-semibold text-slate-900">
                                    {seller.bank_name || 'N/A'} - {seller.bank_account_number || 'N/A'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-slate-500 mb-1">Account Holder</p>
                                  <p className="text-sm font-semibold text-slate-900">{seller.bank_account_name || 'N/A'}</p>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button
                                onClick={() => handleApproveSeller(seller.id)}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white whitespace-nowrap"
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => handleRejectSeller(seller.id)}
                                size="sm"
                                variant="destructive"
                                className="whitespace-nowrap"
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
                
                {/* All Users Table */}
                <h3 className="text-xl font-semibold text-slate-800 mb-4 mt-6 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  All Platform Users ({filteredUsers.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b-2 border-slate-200 bg-slate-50">
                        <th className="text-left py-3 px-4 font-semibold text-slate-700 min-w-[200px]">User</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700 min-w-[200px]">Email</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700">Platform Role</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700">User Type</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700">Activity</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700">Registered</th>
                        <th className="text-left py-3 px-4 font-semibold text-slate-700 min-w-[400px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="text-center py-12 text-slate-600">No users found</td>
                        </tr>
                      ) : (
                        filteredUsers.map(user => {
                          const activityCount = (user.activities || []).length;
                          return (
                            <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                    {user.profile_image_url ? (
                                      <img src={user.profile_image_url} alt={user.full_name} className="w-full h-full rounded-lg object-cover" />
                                    ) : (
                                      <span className="text-white font-bold text-sm">
                                        {user.full_name ? user.full_name.charAt(0) : 'U'}
                                      </span>
                                    )}
                                  </div>
                                  <span className="font-semibold text-slate-900">{user.full_name}</span>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-slate-600">{user.email}</td>
                              <td className="py-4 px-4">
                                <Badge className={`${getRoleBadgeColor(user.role || 'user')} border`}>
                                  {(user.role || 'user').toUpperCase()}
                                </Badge>
                              </td>
                              <td className="py-4 px-4">
                                <Badge className={`${getUserTypeBadgeColor(user.user_type || 'user')} border`}>
                                  {(user.user_type || 'user').toUpperCase()}
                                </Badge>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <TrendingUp className={`w-4 h-4 ${activityCount > 10 ? 'text-green-500' : activityCount > 5 ? 'text-amber-500' : 'text-slate-400'}`} />
                                  <span className="text-sm font-semibold text-slate-700">{activityCount}</span>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-slate-600 text-sm">
                                {format(new Date(user.created_date), 'MMM d, yyyy')}
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex gap-2 justify-end flex-wrap">
                                  <Button
                                    size="sm"
                                    onClick={() => handleViewAnalytics(user)}
                                    variant="outline"
                                    className="border-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50 whitespace-nowrap"
                                  >
                                    <BarChart3 className="w-4 h-4 mr-1" />
                                    Analytics
                                  </Button>
                                  
                                  {user.role !== 'admin' && (
                                    <Button
                                      size="sm"
                                      onClick={() => handleMakeAdmin(user.id)}
                                      className="bg-red-600 hover:bg-red-700 text-white whitespace-nowrap"
                                    >
                                      <Shield className="w-4 h-4 mr-1" />
                                      Make Admin
                                    </Button>
                                  )}
                                  
                                  {((!user.user_type || user.user_type === 'user') && !user.author_approved) && (
                                    <Button
                                        size="sm"
                                        onClick={() => handleAssignAuthor(user.id)}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
                                      >
                                        <FileText className="w-4 h-4 mr-1" />
                                        Make Author
                                      </Button>
                                  )}

                                  {((!user.user_type || user.user_type === 'user') && !user.seller_approved) && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleUpgradeToSeller(user.id)}
                                        className="bg-purple-600 hover:bg-purple-700 text-white whitespace-nowrap"
                                      >
                                        <UserPlus className="w-4 h-4 mr-1" />
                                        Make Seller
                                      </Button>
                                  )}
                                  
                                  {(user.user_type === 'seller' && user.seller_approved) || (user.user_type === 'author' && user.author_approved) ? (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDowngradeToUser(user.id)}
                                      className="whitespace-nowrap"
                                    >
                                      <XCircle className="w-4 h-4 mr-1" />
                                      Revoke
                                    </Button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              {/* ROLES TAB */}
              <TabsContent value="roles">
                <div className="text-center py-12">
                  <Shield className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                  <p className="text-slate-600">Role management features coming soon!</p>
                </div>
              </TabsContent>

              {/* AFFILIATE PROGRAM TAB */}
              <TabsContent value="affiliates">
                <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <TrendingUp className="w-6 h-6 text-emerald-600" />
                      Affiliate Program Management
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <AffiliateManagementPanel />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Affiliate Accounts Tab */}
              <TabsContent value="affiliate-accounts">
                <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <Users className="w-6 h-6 text-emerald-600" />
                      Affiliate Account Moderation
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <AffiliateAccountModerationPanel />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* NEW: Payment Gateways Tab */}
              <TabsContent value="payment-gateways">
                <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <CreditCard className="w-6 h-6 text-indigo-600" />
                      Payment Gateway Configuration
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PaymentGatewaySettings onRefresh={loadData} />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="escrow">
                <EscrowReleaseManager />
                
                {/* Refund Approval Section */}
                <div className="mt-8">
                  <RefundApprovalPanel />
                </div>
              </TabsContent>

              <TabsContent value="settings">
                <PlatformSettingsManager />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {showAnalyticsModal && selectedUserForAnalytics && (
        <UserAnalyticsModal
          user={selectedUserForAnalytics}
          isOpen={showAnalyticsModal}
          onClose={() => {
            setShowAnalyticsModal(false);
            setSelectedUserForAnalytics(null);
          }}
        />
      )}

      {showModerationModal && selectedContentForModeration && (
        <ContentModerationModal
          content={selectedContentForModeration}
          isOpen={showModerationModal}
          onClose={() => {
            setShowModerationModal(false);
            setSelectedContentForModeration(null);
          }}
          onSave={handleModerationSave}
        />
      )}
    </div>
  );
}