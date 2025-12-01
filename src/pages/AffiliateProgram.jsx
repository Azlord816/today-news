import React, { useState, useEffect } from "react";
import { Affiliate } from "@/api/entities";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { User } from "@/api/entities";
import { motion } from "framer-motion";
import { TrendingUp, DollarSign, Share2, BarChart3, Users, Target, Award, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AffiliateProgram() {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [myAffiliates, setMyAffiliates] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const [selectedItemType, setSelectedItemType] = useState("product");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      const affiliates = await Affiliate.list();
      const userAffiliates = affiliates.filter(a => a.affiliate_email === user.email);
      setMyAffiliates(userAffiliates);

      // Load all items with affiliate enabled
      const [products, courses, jobs] = await Promise.all([
        Product.list(),
        Course.list(),
        Job.list()
      ]);

      const items = [
        ...products.filter(p => p.affiliate_enabled && p.affiliate_approved && p.status === 'active').map(p => ({
          ...p,
          type: 'product',
          seller_email: p.created_by
        })),
        ...courses.filter(c => c.affiliate_enabled && c.affiliate_approved && c.status === 'published').map(c => ({
          ...c,
          type: 'course',
          seller_email: c.created_by,
          title: c.title,
          commission_rate: c.affiliate_commission_rate
        })),
        ...jobs.filter(j => j.affiliate_enabled && j.affiliate_approved && j.status === 'open').map(j => ({
          ...j,
          type: 'job',
          seller_email: j.created_by,
          commission_rate: j.affiliate_commission_rate
        }))
      ];

      setAvailableItems(items);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  const handleApplyAffiliate = async (item) => {
    if (!currentUser) {
      toast({
        title: "Please log in",
        variant: "destructive"
      });
      return;
    }

    // Check if already applied
    const existingAffiliate = myAffiliates.find(a => 
      a.item_id === item.id && a.item_type === item.type
    );

    if (existingAffiliate) {
      toast({
        title: "Already Applied",
        description: `Status: ${existingAffiliate.status}`,
        variant: "destructive"
      });
      return;
    }

    try {
      const referralCode = `${currentUser.email.split('@')[0]}-${item.type}-${item.id}`.substring(0, 30);
      
      await Affiliate.create({
        affiliate_email: currentUser.email,
        affiliate_name: currentUser.full_name || currentUser.email,
        item_type: item.type,
        item_id: item.id,
        item_title: item.title || item.name,
        seller_email: item.seller_email,
        commission_rate: item.commission_rate || item.affiliate_commission_rate,
        status: "pending",
        admin_approved: false,
        referral_code: referralCode,
        application_date: new Date().toISOString(),
        clicks: 0,
        conversions: 0,
        total_earned: 0,
        clicks_history: [],
        conversions_history: []
      });

      toast({
        title: "Application Submitted!",
        description: "Your affiliate application is pending admin approval"
      });

      loadData();
    } catch (error) {
      console.error("Apply error:", error);
      toast({
        title: "Failed to apply",
        variant: "destructive"
      });
    }
  };

  const getAffiliateStats = () => {
    const approved = myAffiliates.filter(a => a.admin_approved).length;
    const pending = myAffiliates.filter(a => a.status === 'pending').length;
    const totalClicks = myAffiliates.reduce((sum, a) => sum + (a.clicks || 0), 0);
    const totalConversions = myAffiliates.reduce((sum, a) => sum + (a.conversions || 0), 0);
    const totalEarned = myAffiliates.reduce((sum, a) => sum + (a.total_earned || 0), 0);
    const avgConversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : 0;

    return { approved, pending, totalClicks, totalConversions, totalEarned, avgConversionRate };
  };

  const stats = getAffiliateStats();

  const filteredItems = availableItems.filter(item => {
    const matchesType = selectedItemType === 'all' || item.type === selectedItemType;
    const matchesSearch = !searchQuery || 
      (item.title || item.name).toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-emerald-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Affiliate Program
              </h1>
              <p className="text-slate-600 mt-1">Earn commissions by promoting products, courses, and jobs</p>
            </div>
          </div>

          {/* Info Banner */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Award className="w-10 h-10 flex-shrink-0" />
                <div>
                  <h3 className="text-xl font-bold mb-2">How It Works</h3>
                  <ul className="space-y-2 text-white/90">
                    <li>✓ Browse items with affiliate programs enabled</li>
                    <li>✓ Apply to become an affiliate (requires admin approval)</li>
                    <li>✓ Share your unique referral link</li>
                    <li>✓ Earn commissions on successful referrals</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          {[
            { label: "Active", value: stats.approved, icon: CheckCircle, color: "from-green-500 to-emerald-600" },
            { label: "Pending", value: stats.pending, icon: Clock, color: "from-amber-500 to-orange-600" },
            { label: "Clicks", value: stats.totalClicks, icon: Target, color: "from-blue-500 to-indigo-600" },
            { label: "Conversions", value: stats.totalConversions, icon: Users, color: "from-purple-500 to-fuchsia-600" },
            { label: "Total Earned", value: `$${stats.totalEarned.toFixed(2)}`, icon: DollarSign, color: "from-pink-500 to-rose-600" },
            { label: "Conversion Rate", value: `${stats.avgConversionRate}%`, icon: BarChart3, color: "from-cyan-500 to-blue-600" }
          ].map((stat) => (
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

        {/* Main Content */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Affiliate Dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="browse">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="browse">Browse Programs</TabsTrigger>
                <TabsTrigger value="my-affiliates">
                  My Affiliates ({myAffiliates.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="browse">
                {/* Search & Filters */}
                <div className="flex gap-4 mb-6">
                  <div className="flex-1">
                    <Input
                      type="search"
                      placeholder="Search items..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-12"
                    />
                  </div>
                  <Select value={selectedItemType} onValueChange={setSelectedItemType}>
                    <SelectTrigger className="w-40 h-12">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="product">Products</SelectItem>
                      <SelectItem value="course">Courses</SelectItem>
                      <SelectItem value="job">Jobs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Available Items */}
                {filteredItems.length === 0 ? (
                  <div className="text-center py-12">
                    <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600">No affiliate programs available yet</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {filteredItems.map(item => {
                      const alreadyApplied = myAffiliates.some(a => a.item_id === item.id && a.item_type === item.type);
                      const application = myAffiliates.find(a => a.item_id === item.id && a.item_type === item.type);

                      return (
                        <Card key={`${item.type}-${item.id}`} className="border-2">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline" className="capitalize">{item.type}</Badge>
                                  <Badge className="bg-emerald-100 text-emerald-700">
                                    {item.commission_rate || item.affiliate_commission_rate}% Commission
                                  </Badge>
                                </div>
                                <h4 className="font-bold text-lg text-slate-900 mb-2">{item.title || item.name}</h4>
                                <p className="text-sm text-slate-600 line-clamp-2 mb-3">{item.description}</p>
                                {item.price && (
                                  <p className="text-lg font-bold text-emerald-600">${item.price}</p>
                                )}
                              </div>
                              <div className="flex flex-col gap-2">
                                {!alreadyApplied ? (
                                  <Button
                                    onClick={() => handleApplyAffiliate(item)}
                                    size="sm"
                                    className="bg-emerald-600 hover:bg-emerald-700 whitespace-nowrap"
                                  >
                                    Apply Now
                                  </Button>
                                ) : (
                                  <Badge className={
                                    application.admin_approved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                                  }>
                                    {application.admin_approved ? "Approved" : application.status}
                                  </Badge>
                                )}
                                <Link to={createPageUrl(
                                  item.type === 'product' ? 'ProductDetail' :
                                  item.type === 'course' ? 'CourseDetail' :
                                  'JobDetail'
                                ) + `?id=${item.id}`}>
                                  <Button size="sm" variant="outline" className="w-full">
                                    View
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="my-affiliates">
                {myAffiliates.length === 0 ? (
                  <div className="text-center py-12">
                    <Share2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 mb-4">You haven't applied to any affiliate programs yet</p>
                    <Button onClick={() => document.querySelector('[value="browse"]').click()}>
                      Browse Programs
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myAffiliates.map(affiliate => (
                      <Card key={affiliate.id} className="border-2">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant="outline" className="capitalize">{affiliate.item_type}</Badge>
                                <Badge className="bg-emerald-100 text-emerald-700">
                                  {affiliate.commission_rate}% Commission
                                </Badge>
                                {affiliate.admin_approved ? (
                                  <Badge className="bg-green-100 text-green-700">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Approved
                                  </Badge>
                                ) : affiliate.status === 'rejected' ? (
                                  <Badge className="bg-red-100 text-red-700">
                                    <XCircle className="w-3 h-3 mr-1" />
                                    Rejected
                                  </Badge>
                                ) : (
                                  <Badge className="bg-amber-100 text-amber-700">
                                    <Clock className="w-3 h-3 mr-1" />
                                    Pending
                                  </Badge>
                                )}
                              </div>
                              <h4 className="font-bold text-lg text-slate-900 mb-3">{affiliate.item_title}</h4>
                              
                              {affiliate.admin_approved && (
                                <>
                                  <div className="bg-slate-50 p-4 rounded-lg mb-3">
                                    <p className="text-xs text-slate-600 mb-1">Your Referral Code</p>
                                    <div className="flex items-center gap-2">
                                      <code className="font-mono text-sm font-bold text-slate-900">{affiliate.referral_code}</code>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          navigator.clipboard.writeText(affiliate.referral_code);
                                          toast({ title: "Copied!" });
                                        }}
                                      >
                                        Copy
                                      </Button>
                                    </div>
                                  </div>
                                  
                                  <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-blue-50 p-3 rounded-lg text-center">
                                      <p className="text-2xl font-bold text-blue-600">{affiliate.clicks || 0}</p>
                                      <p className="text-xs text-slate-600">Clicks</p>
                                    </div>
                                    <div className="bg-green-50 p-3 rounded-lg text-center">
                                      <p className="text-2xl font-bold text-green-600">{affiliate.conversions || 0}</p>
                                      <p className="text-xs text-slate-600">Conversions</p>
                                    </div>
                                    <div className="bg-purple-50 p-3 rounded-lg text-center">
                                      <p className="text-2xl font-bold text-purple-600">${(affiliate.total_earned || 0).toFixed(2)}</p>
                                      <p className="text-xs text-slate-600">Earned</p>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}