import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  TrendingUp, DollarSign, MousePointer, ShoppingCart, Link as LinkIcon,
  Award, Calendar, BarChart3, Copy, ExternalLink, Plus, Eye
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";
import { useNavigate } from "react-router-dom";
import { format, subDays } from "date-fns";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { formatPrice } from "@/components/shared/CurrencyFormatter";

export default function AffiliateDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [account, setAccount] = useState(null);
  const [stats, setStats] = useState(null);
  const [links, setLinks] = useState([]);
  const [applications, setApplications] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [allClicks, setAllClicks] = useState([]);
  const [allReferrals, setAllReferrals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    loadData();
  }, [dateRange]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const affiliateAccounts = await base44.entities.AffiliateAccount.filter({ user_email: user.email });
      
      if (affiliateAccounts.length === 0) {
        toast({
          title: "Not Registered",
          description: "Please register as an affiliate first",
          variant: "destructive"
        });
        navigate(createPageUrl("AffiliateRegistration"));
        return;
      }

      const affiliateAccount = affiliateAccounts[0];
      setAccount(affiliateAccount);

      const fromDate = subDays(new Date(), dateRange);
      const toDate = new Date();

      const allClicksData = await base44.entities.AffiliateClick.filter({ affiliate_account_id: affiliateAccount.id });
      const allReferralsData = await base44.entities.AffiliateReferral.filter({ affiliate_email: user.email });
      
      setAllClicks(allClicksData);
      setAllReferrals(allReferralsData);

      const filteredReferrals = allReferralsData.filter(r => 
        r.created_date && new Date(r.created_date) >= fromDate && new Date(r.created_date) <= toDate
      );
      
      const filteredClicks = allClicksData.filter(c => 
        c.created_date && new Date(c.created_date) >= fromDate && new Date(c.created_date) <= toDate
      );
      
      const affiliateStats = {
        clicks: filteredClicks.length,
        conversions: filteredReferrals.length,
        conversion_rate: filteredClicks.length > 0 
          ? ((filteredReferrals.length / filteredClicks.length) * 100).toFixed(2) 
          : 0,
        epc: filteredClicks.length > 0
          ? ((filteredReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / filteredClicks.length / 100).toFixed(2))
          : 0,
        avg_commission_cents: filteredReferrals.length > 0
          ? Math.round(filteredReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / filteredReferrals.length)
          : 0
      };
      
      setStats(affiliateStats);

      // FIXED: Load links with item details
      const affiliateLinks = await base44.entities.AffiliateLink.filter({ affiliate_account_id: affiliateAccount.id });
      
      // Load all items to get names
      const [allProducts, allCourses, allJobs] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      // Enrich links with item information
      const enrichedLinks = affiliateLinks.map(link => {
        let itemName = 'Unknown Item';
        let itemPrice = null;
        
        if (link.item_type === 'product') {
          const product = allProducts.find(p => p.id === link.item_id);
          if (product) {
            itemName = product.name;
            itemPrice = product.price;
          }
        } else if (link.item_type === 'course') {
          const course = allCourses.find(c => c.id === link.item_id);
          if (course) {
            itemName = course.title;
            itemPrice = course.price;
          }
        } else if (link.item_type === 'job') {
          const job = allJobs.find(j => j.id === link.item_id);
          if (job) {
            itemName = job.title;
            itemPrice = job.budget;
          }
        }
        
        return {
          ...link,
          item_name: itemName,
          item_price: itemPrice
        };
      });

      setLinks(enrichedLinks);

      // Load applications and programs to show status
      const apps = await base44.entities.AffiliateApplication.filter({ affiliate_email: user.email });
      
      // Load programs to show their status
      const allPrograms = await base44.entities.AffiliateProgram.list();
      
      // Enrich applications with program status
      const enrichedApps = apps.map(app => {
        const program = allPrograms.find(p => p.id === app.program_id);
        return {
          ...app,
          program_status: program?.status || 'unknown'
        };
      });
      
      setApplications(enrichedApps);

      setReferrals(allReferralsData);

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Link copied to clipboard"
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl font-bold mb-4">Affiliate Account Not Found</h1>
          <Button onClick={() => navigate(createPageUrl("AffiliateRegistration"))}>
            Register Now
          </Button>
        </div>
      </div>
    );
  }

  // Calculate daily data for charts
  const dailyData = Array.from({ length: dateRange }, (_, i) => {
    const date = subDays(new Date(), dateRange - 1 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    const dayReferrals = allReferrals.filter(r => 
      r.created_date && format(new Date(r.created_date), 'yyyy-MM-dd') === dateStr
    );
    const dayClicks = allClicks.filter(c =>
      c.created_date && format(new Date(c.created_date), 'yyyy-MM-dd') === dateStr
    );
    
    return {
      date: format(date, 'MMM d'),
      clicks: dayClicks.length, 
      conversions: dayReferrals.length,
      earnings: dayReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100
    };
  });

  // Tier progress
  const tierLevels = [
    { name: "Bronze", min: 0, color: "from-amber-600 to-orange-600" },
    { name: "Silver", min: 10, color: "from-slate-400 to-slate-600" },
    { name: "Gold", min: 50, color: "from-yellow-500 to-amber-600" }
  ];

  const currentTier = tierLevels.reverse().find(t => (account.total_conversions || 0) >= t.min);
  const nextTier = tierLevels.find(t => (account.total_conversions || 0) < t.min);
  const tierProgress = nextTier 
    ? ((account.total_conversions || 0) / nextTier.min) * 100 
    : 100;

  const getStatusBadge = (status) => {
    const config = {
      pending: { color: "bg-amber-100 text-amber-700", label: "Pending" },
      pending_seller: { color: "bg-blue-100 text-blue-700", label: "Pending Seller" },
      seller_approved: { color: "bg-purple-100 text-purple-700", label: "Seller Approved" },
      approved: { color: "bg-green-100 text-green-700", label: "Approved" },
      rejected: { color: "bg-red-100 text-red-700", label: "Rejected" },
      active: { color: "bg-green-100 text-green-700", label: "Active" }
    };
    return <Badge className={config[status]?.color}>{config[status]?.label || status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-14 h-14 bg-gradient-to-br ${currentTier.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                <Award className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Affiliate Dashboard
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className={`bg-gradient-to-r ${currentTier.color} text-white`}>
                    {currentTier.name} Tier
                  </Badge>
                  {getStatusBadge(account.status)}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={() => navigate(createPageUrl("AffiliateProgramBrowser"))}>
                <Plus className="w-4 h-4 mr-2" />
                Browse Programs
              </Button>
              <Button onClick={() => navigate(createPageUrl("AffiliateLinkManager"))}>
                <LinkIcon className="w-4 h-4 mr-2" />
                Manage Links
              </Button>
            </div>
          </div>

          {/* Account Status Alert */}
          {account.status === "pending" && (
            <Card className="border-2 border-amber-200 bg-amber-50 mb-6">
              <CardContent className="p-4">
                <p className="text-amber-800">
                  <strong>⏳ Pending Approval:</strong> Your affiliate account is under review. You'll be notified once approved.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Tier Progress */}
          {nextTier && (
            <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50 mb-6">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-lg text-slate-900">
                    Progress to {nextTier.name} Tier
                  </h3>
                  <Badge className="bg-indigo-100 text-indigo-700">
                    {account.total_conversions || 0} / {nextTier.min} conversions
                  </Badge>
                </div>
                <Progress value={tierProgress} className="h-3" />
                <p className="text-sm text-slate-600 mt-2">
                  {nextTier.min - (account.total_conversions || 0)} more conversions to unlock higher commission rates!
                </p>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { 
              label: "Total Earnings", 
              value: formatPrice((account.total_earnings_cents || 0) / 100, "USD"), 
              icon: DollarSign, 
              color: "from-green-500 to-emerald-600",
              change: "+12.5%"
            },
            { 
              label: "Clicks", 
              value: stats?.clicks || 0, 
              icon: MousePointer, 
              color: "from-blue-500 to-cyan-600",
              change: "+8.3%"
            },
            { 
              label: "Conversions", 
              value: stats?.conversions || 0, 
              icon: ShoppingCart, 
              color: "from-purple-500 to-pink-600",
              change: "+15.2%"
            },
            { 
              label: "Conv. Rate", 
              value: `${stats?.conversion_rate || 0}%`, 
              icon: TrendingUp, 
              color: "from-amber-500 to-orange-600",
              change: "+3.1%"
            },
            { 
              label: "Active Links", 
              value: links.filter(l => l.active).length, 
              icon: LinkIcon, 
              color: "from-indigo-500 to-purple-600",
              change: ""
            }
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm hover:shadow-2xl transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center`}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                    {stat.change && (
                      <Badge className="bg-green-100 text-green-700 text-xs">
                        {stat.change}
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 mb-6">
            <TabsTrigger value="overview">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="links">
              <LinkIcon className="w-4 h-4 mr-2" />
              My Links ({links.length})
            </TabsTrigger>
            <TabsTrigger value="programs">
              <Award className="w-4 h-4 mr-2" />
              Programs ({applications.filter(a => a.status === 'approved').length})
            </TabsTrigger>
            <TabsTrigger value="earnings">
              <DollarSign className="w-4 h-4 mr-2" />
              Earnings
            </TabsTrigger>
            <TabsTrigger value="referrals">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Referrals ({referrals.length})
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid gap-6">
              {/* Charts */}
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Performance Overview (Last {dateRange} Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={dailyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="earnings" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Earnings ($)" />
                      <Area type="monotone" dataKey="conversions" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} name="Conversions" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Earnings Breakdown */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle>Earnings Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Pending</span>
                        <span className="font-bold text-amber-600">
                          {formatPrice((account.pending_earnings_cents || 0) / 100, "USD")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Approved</span>
                        <span className="font-bold text-blue-600">
                          {formatPrice(((account.total_earnings_cents || 0) - (account.paid_earnings_cents || 0)) / 100, "USD")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Paid Out</span>
                        <span className="font-bold text-green-600">
                          {formatPrice((account.paid_earnings_cents || 0) / 100, "USD")}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card className="border-0 shadow-xl">
                  <CardHeader>
                    <CardTitle>Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">EPC (Earnings per Click)</span>
                        <span className="font-bold">{formatPrice(stats?.epc || 0, "USD")}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Avg Commission</span>
                        <span className="font-bold">{formatPrice((stats?.avg_commission_cents || 0) / 100, "USD")}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Active Programs</span>
                        <span className="font-bold">{applications.filter(a => a.status === 'approved').length}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Links Tab */}
          <TabsContent value="links">
            {links.length === 0 ? (
              <Card className="border-0 shadow-lg">
                <CardContent className="p-12 text-center">
                  <LinkIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600 font-medium mb-2">No affiliate links yet</p>
                  <p className="text-sm text-slate-500 mb-4">
                    Links are automatically created when you get approved for a program
                  </p>
                  <Button onClick={() => navigate(createPageUrl("AffiliateProgramBrowser"))}>
                    <Plus className="w-4 h-4 mr-2" />
                    Browse Programs
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {links.map((link, idx) => (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className="border-0 shadow-lg hover:shadow-xl transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-bold text-lg text-slate-900">{link.item_name}</h4>
                              <Badge className="bg-indigo-100 text-indigo-700 text-xs">
                                {link.item_type}
                              </Badge>
                              {link.item_price && (
                                <Badge variant="outline" className="text-xs">
                                  ${link.item_price}
                                </Badge>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2 mb-3">
                              <code className="text-sm bg-slate-100 px-3 py-1.5 rounded-lg text-slate-700 font-mono">
                                {link.code}
                              </code>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(link.full_tracking_url)}
                              >
                                <Copy className="w-4 h-4 mr-1" />
                                Copy
                              </Button>
                              <Badge variant={link.active ? "default" : "secondary"}>
                                {link.active ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                            
                            <div className="mb-3 p-2 bg-slate-100 rounded-lg">
                              <p className="text-xs text-slate-500 font-mono break-all">{link.full_tracking_url}</p>
                            </div>
                            
                            <div className="grid grid-cols-4 gap-3">
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-blue-600 mb-1">Clicks</p>
                                <p className="text-xl font-bold text-blue-900">{link.clicks_count || 0}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-purple-600 mb-1">Sales</p>
                                <p className="text-xl font-bold text-purple-900">{link.conversions_count || 0}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-green-600 mb-1">Revenue</p>
                                <p className="text-xl font-bold text-green-900">{formatPrice((link.revenue_cents || 0) / 100, "USD")}</p>
                              </div>
                              <div className="p-3 bg-emerald-50 rounded-lg">
                                <p className="text-xs text-emerald-600 mb-1">Earned</p>
                                <p className="text-xl font-bold text-emerald-900">{formatPrice((link.commission_cents || 0) / 100, "USD")}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Programs Tab */}
          <TabsContent value="programs">
            <div className="space-y-4">
              {applications.map((app, idx) => (
                <Card key={app.id} className="border-0 shadow-lg">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-lg text-slate-900">{app.program_name}</h3>
                          {getStatusBadge(app.status)}
                          {app.program_status === 'paused' && (
                            <Badge className="bg-amber-100 text-amber-700">
                              Program Paused
                            </Badge>
                          )}
                          {app.program_status === 'ended' && (
                            <Badge className="bg-slate-100 text-slate-700">
                              Program Ended
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 mb-3">
                          Applied: {format(new Date(app.created_date), 'PPP')}
                        </p>
                        {app.program_status === 'paused' && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-2">
                            <p className="text-sm text-amber-800">⏸️ This program is temporarily paused. Your existing links are still active.</p>
                          </div>
                        )}
                        {app.rejection_reason && (
                          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-800">Reason: {app.rejection_reason}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Earnings Tab */}
          <TabsContent value="earnings">
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Earnings History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {referrals.length === 0 ? (
                    <div className="text-center py-12">
                      <DollarSign className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-600">No earnings yet</p>
                    </div>
                  ) : (
                    referrals.slice(0, 10).map((ref) => (
                      <div key={ref.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{ref.item_name}</p>
                          <p className="text-sm text-slate-600">
                            {format(new Date(ref.created_date), 'PPP')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-600">+{formatPrice((ref.commission_cents || 0) / 100, "USD")}</p>
                          <Badge className={
                            ref.status === 'paid' ? 'bg-green-100 text-green-700' :
                            ref.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                            'bg-amber-100 text-amber-700'
                          }>
                            {ref.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Referrals Tab */}
          <TabsContent value="referrals">
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Recent Referrals</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {referrals.length === 0 ? (
                    <div className="text-center py-12">
                      <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-600">No referrals yet</p>
                    </div>
                  ) : (
                    referrals.map((ref) => (
                      <div key={ref.id} className="p-4 bg-slate-50 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-semibold text-slate-900">{ref.item_name}</p>
                            <p className="text-sm text-slate-600">
                              Order: {formatPrice((ref.order_amount_cents || 0) / 100, "USD")}
                            </p>
                          </div>
                          <Badge className={
                            ref.status === 'paid' ? 'bg-green-100 text-green-700' :
                            ref.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                            'bg-amber-100 text-amber-700'
                          }>
                            {ref.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                          <div>Commission: <span className="font-bold text-emerald-600">{formatPrice((ref.commission_cents || 0) / 100, "USD")}</span></div>
                          <div>Date: {format(new Date(ref.created_date), 'MMM d, yyyy')}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}