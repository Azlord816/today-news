import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Shield, AlertTriangle, Bot, MapPin, Activity, TrendingUp,
  Eye, Ban, CheckCircle, XCircle, Clock, Users
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

export default function AffiliateFraudDetection() {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [clicks, setClicks] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [affiliates, setAffiliates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [actionNotes, setActionNotes] = useState("");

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
          description: "Admin access required",
          variant: "destructive"
        });
        return;
      }

      const [allClicks, allReferrals, allAffiliates] = await Promise.all([
        base44.entities.AffiliateClick.list(),
        base44.entities.AffiliateReferral.list(),
        base44.entities.AffiliateAccount.list()
      ]);

      setClicks(allClicks);
      setReferrals(allReferrals);
      setAffiliates(allAffiliates);

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load fraud detection data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  // Enhanced Fraud Detection Logic with more comprehensive checks
  const detectFraud = () => {
    const suspiciousAffiliates = [];
    
    affiliates.forEach(affiliate => {
      let fraudScore = 0;
      let flags = [];
      
      const affClicks = clicks.filter(c => c.affiliate_account_id === affiliate.id);
      const affReferrals = referrals.filter(r => r.affiliate_account_id === affiliate.id);
      
      // Flag 1: Bot Traffic Detection
      const botClicks = affClicks.filter(c => c.is_bot).length;
      if (botClicks > 10) {
        fraudScore += 30;
        flags.push(`${botClicks} bot clicks detected`);
      }
      
      // Flag 2: Suspicious Conversion Rate (too high is suspect)
      if (affClicks.length > 50) {
        const conversionRate = (affReferrals.length / affClicks.length) * 100;
        if (conversionRate > 15) {
          fraudScore += 25;
          flags.push(`Abnormally high conversion rate: ${conversionRate.toFixed(1)}%`);
        }
      }
      
      // Flag 3: Same IP addresses (click farms)
      const ipAddresses = affClicks.map(c => c.ip_address).filter(Boolean);
      const uniqueIps = new Set(ipAddresses);
      if (ipAddresses.length > 20 && uniqueIps.size < ipAddresses.length * 0.5) {
        fraudScore += 20;
        flags.push(`Limited IP diversity: ${uniqueIps.size} unique IPs from ${ipAddresses.length} clicks`);
      }
      
      // Flag 4: Rapid-fire clicks (automated clicking)
      const clickTimestamps = affClicks.map(c => new Date(c.created_date).getTime()).sort();
      let rapidClicks = 0;
      for (let i = 1; i < clickTimestamps.length; i++) {
        if (clickTimestamps[i] - clickTimestamps[i-1] < 1000) {
          rapidClicks++;
        }
      }
      if (rapidClicks > 10) {
        fraudScore += 15;
        flags.push(`${rapidClicks} rapid-fire clicks (< 1 second apart)`);
      }
      
      // Flag 5: Self-referrals (same device/browser pattern)
      const userAgents = affClicks.map(c => c.user_agent).filter(Boolean);
      const commonUserAgent = userAgents.find((ua, _, arr) => 
        arr.filter(x => x === ua).length > arr.length * 0.7
      );
      if (commonUserAgent && affClicks.length > 20) {
        fraudScore += 20;
        flags.push(`Majority of clicks from same user agent`);
      }
      
      // Flag 6: Geographic anomalies - all traffic from one unexpected country
      const countries = affClicks.map(c => c.country).filter(Boolean);
      if (countries.length > 10 && new Set(countries).size === 1 && affReferrals.length > 20) {
        fraudScore += 10;
        flags.push(`All traffic from single country: ${countries[0]}`);
      }
      
      // Flag 7: High void/refund rate
      const voidedReferrals = affReferrals.filter(r => r.status === "voided").length;
      if (affReferrals.length > 10 && voidedReferrals / affReferrals.length > 0.3) {
        fraudScore += 35;
        flags.push(`High void rate: ${((voidedReferrals / affReferrals.length) * 100).toFixed(1)}%`);
      }

      // Flag 8: Unusual time patterns (all clicks in narrow time window)
      if (affClicks.length > 30) {
        const hours = affClicks.map(c => new Date(c.created_date).getHours());
        const hourCounts = {};
        hours.forEach(h => hourCounts[h] = (hourCounts[h] || 0) + 1);
        const maxHourClicks = Math.max(...Object.values(hourCounts));
        if (maxHourClicks > affClicks.length * 0.5) {
          fraudScore += 15;
          flags.push(`50%+ clicks concentrated in single hour`);
        }
      }

      // Flag 9: Cookie stuffing detection - conversions without prior click session
      const clickSessions = new Set(affClicks.map(c => c.session_id).filter(Boolean));
      const conversionsWithoutClick = affReferrals.filter(r => {
        const relatedClick = affClicks.find(c => 
          c.session_id && r.click_timestamp && 
          new Date(c.created_date).getTime() <= new Date(r.click_timestamp).getTime()
        );
        return !relatedClick;
      }).length;
      if (affReferrals.length > 5 && conversionsWithoutClick / affReferrals.length > 0.4) {
        fraudScore += 25;
        flags.push(`${conversionsWithoutClick} conversions without matching click sessions`);
      }

      // Flag 10: Abnormal average order value compared to platform average
      if (affReferrals.length > 10) {
        const avgOrderValue = affReferrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / affReferrals.length;
        const platformAvg = referrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / (referrals.length || 1);
        if (avgOrderValue < platformAvg * 0.3) {
          fraudScore += 15;
          flags.push(`Unusually low avg order value: ${(avgOrderValue/100).toFixed(2)} vs platform ${(platformAvg/100).toFixed(2)}`);
        }
      }

      // Flag 11: New account with sudden high activity
      const accountAgeDays = (Date.now() - new Date(affiliate.created_date).getTime()) / (1000 * 60 * 60 * 24);
      if (accountAgeDays < 7 && affReferrals.length > 20) {
        fraudScore += 20;
        flags.push(`New account (${Math.round(accountAgeDays)} days) with ${affReferrals.length} conversions`);
      }
      
      if (fraudScore >= 40) {
        suspiciousAffiliates.push({
          ...affiliate,
          fraudScore: Math.min(fraudScore, 100), // Cap at 100
          flags,
          totalClicks: affClicks.length,
          totalConversions: affReferrals.length,
          botClicks,
          voidedConversions: affReferrals.filter(r => r.status === "voided").length
        });
      }
    });
    
    return suspiciousAffiliates.sort((a, b) => b.fraudScore - a.fraudScore);
  };

  const handleSuspendAffiliate = async (affiliate) => {
    if (!confirm(`Suspend ${affiliate.display_name || affiliate.user_name} for suspicious activity?`)) return;

    try {
      await base44.entities.AffiliateAccount.update(affiliate.id, {
        status: "suspended",
        admin_notes: `Suspended for fraud detection. Score: ${affiliate.fraudScore}. Flags: ${affiliate.flags.join("; ")}`
      });

      toast({
        title: "Affiliate Suspended",
        description: "Account has been suspended for review"
      });

      await loadData();

    } catch (error) {
      console.error("Error suspending affiliate:", error);
      toast({
        title: "Error",
        description: "Failed to suspend affiliate",
        variant: "destructive"
      });
    }
  };

  const handleMarkSafe = async (affiliate) => {
    if (!actionNotes.trim()) {
      toast({
        title: "Required",
        description: "Please provide a reason for marking as safe",
        variant: "destructive"
      });
      return;
    }

    try {
      await base44.entities.AffiliateAccount.update(affiliate.id, {
        admin_notes: `Reviewed and marked safe: ${actionNotes}`
      });

      toast({
        title: "Marked as Safe",
        description: "Affiliate has been reviewed and cleared"
      });

      setShowDetailsModal(false);
      setSelectedItem(null);
      setActionNotes("");
      await loadData();

    } catch (error) {
      console.error("Error marking safe:", error);
      toast({
        title: "Error",
        description: "Failed to update affiliate",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-orange-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Analyzing for fraud...</p>
        </div>
      </div>
    );
  }

  const suspiciousAffiliates = detectFraud();
  
  // Bot Traffic Stats
  const totalBotClicks = clicks.filter(c => c.is_bot).length;
  const botClicksPercentage = clicks.length > 0 ? ((totalBotClicks / clicks.length) * 100).toFixed(1) : 0;
  
  // Device Distribution
  const deviceDistribution = [
    { name: "Desktop", value: clicks.filter(c => c.device_type === "desktop").length, fill: "#3b82f6" },
    { name: "Mobile", value: clicks.filter(c => c.device_type === "mobile").length, fill: "#10b981" },
    { name: "Tablet", value: clicks.filter(c => c.device_type === "tablet").length, fill: "#f59e0b" },
    { name: "Unknown", value: clicks.filter(c => c.device_type === "unknown").length, fill: "#6b7280" }
  ];

  // Geographic Distribution
  const geoData = {};
  clicks.forEach(c => {
    if (c.country) {
      geoData[c.country] = (geoData[c.country] || 0) + 1;
    }
  });
  const topCountries = Object.entries(geoData)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([country, count]) => ({ country, clicks: count }));

  const stats = {
    suspiciousAffiliates: suspiciousAffiliates.length,
    botClicks: totalBotClicks,
    highRiskTransactions: referrals.filter(r => r.status === "voided").length,
    blockedIps: new Set(clicks.filter(c => c.is_bot).map(c => c.ip_address)).size
  };

  const getFraudLevel = (score) => {
    if (score >= 80) return { label: "Critical", color: "bg-red-600 text-white" };
    if (score >= 60) return { label: "High", color: "bg-orange-500 text-white" };
    if (score >= 40) return { label: "Medium", color: "bg-amber-500 text-white" };
    return { label: "Low", color: "bg-yellow-500 text-white" };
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
            <div className="w-14 h-14 bg-gradient-to-br from-red-600 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Fraud Detection
              </h1>
              <p className="text-slate-600 mt-1">AI-powered fraud detection and prevention</p>
            </div>
          </div>
        </motion.div>

        {/* Alert Banner */}
        {suspiciousAffiliates.length > 0 && (
          <Card className="border-2 border-red-300 bg-red-50 mb-8">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <AlertTriangle className="w-8 h-8 text-red-600 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-red-900 text-lg mb-1">
                    ⚠️ {suspiciousAffiliates.length} Suspicious Affiliates Detected
                  </h3>
                  <p className="text-red-700 text-sm">
                    Review the suspicious activity below and take appropriate action
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Suspicious Affiliates", value: stats.suspiciousAffiliates, icon: AlertTriangle, color: "from-red-500 to-rose-600" },
            { label: "Bot Clicks Detected", value: stats.botClicks, icon: Bot, color: "from-orange-500 to-amber-600" },
            { label: "Voided Transactions", value: stats.highRiskTransactions, icon: XCircle, color: "from-purple-500 to-pink-600" },
            { label: "Blocked IPs", value: stats.blockedIps, icon: Ban, color: "from-slate-500 to-slate-600" }
          ].map((stat, idx) => (
            <Card key={idx} className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-xs text-slate-600">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="suspicious" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="suspicious">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Suspicious Activity ({suspiciousAffiliates.length})
            </TabsTrigger>
            <TabsTrigger value="patterns">
              <Activity className="w-4 h-4 mr-2" />
              Traffic Patterns
            </TabsTrigger>
            <TabsTrigger value="geography">
              <MapPin className="w-4 h-4 mr-2" />
              Geography
            </TabsTrigger>
          </TabsList>

          {/* Suspicious Activity Tab */}
          <TabsContent value="suspicious">
            {suspiciousAffiliates.length === 0 ? (
              <Card className="border-0 shadow-lg">
                <CardContent className="p-12 text-center">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-slate-900 mb-2">No Suspicious Activity</h3>
                  <p className="text-slate-600">All affiliate traffic appears normal</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {suspiciousAffiliates.map((affiliate, idx) => {
                  const fraudLevel = getFraudLevel(affiliate.fraudScore);
                  
                  return (
                    <motion.div
                      key={affiliate.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card className="border-2 border-red-200 bg-red-50/30 hover:shadow-xl transition-all">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between gap-6">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-600 rounded-xl flex items-center justify-center">
                                  <AlertTriangle className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <h3 className="font-bold text-lg text-slate-900">
                                      {affiliate.display_name || affiliate.user_name}
                                    </h3>
                                    <Badge className={fraudLevel.color}>
                                      {fraudLevel.label} Risk
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-slate-600">{affiliate.user_email}</p>
                                </div>
                              </div>

                              {/* Fraud Score */}
                              <div className="mb-4">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm font-semibold text-slate-700">Fraud Score</span>
                                  <span className="text-sm font-bold text-red-600">{affiliate.fraudScore}/100</span>
                                </div>
                                <Progress value={affiliate.fraudScore} className="h-3" />
                              </div>

                              {/* Flags */}
                              <div className="space-y-2 mb-4">
                                {affiliate.flags.map((flag, i) => (
                                  <div key={i} className="flex items-start gap-2 p-3 bg-white border border-red-200 rounded-lg">
                                    <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                                    <p className="text-sm text-slate-700">{flag}</p>
                                  </div>
                                ))}
                              </div>

                              {/* Stats */}
                              <div className="grid grid-cols-4 gap-3">
                                <div className="p-3 bg-white rounded-lg">
                                  <p className="text-xs text-slate-600">Total Clicks</p>
                                  <p className="font-bold text-slate-900">{affiliate.totalClicks}</p>
                                </div>
                                <div className="p-3 bg-white rounded-lg">
                                  <p className="text-xs text-slate-600">Conversions</p>
                                  <p className="font-bold text-slate-900">{affiliate.totalConversions}</p>
                                </div>
                                <div className="p-3 bg-orange-50 rounded-lg">
                                  <p className="text-xs text-orange-600">Bot Clicks</p>
                                  <p className="font-bold text-orange-900">{affiliate.botClicks}</p>
                                </div>
                                <div className="p-3 bg-red-50 rounded-lg">
                                  <p className="text-xs text-red-600">Voided</p>
                                  <p className="font-bold text-red-900">{affiliate.voidedConversions}</p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <Button
                                onClick={() => {
                                  setSelectedItem(affiliate);
                                  setShowDetailsModal(true);
                                }}
                                size="sm"
                                variant="outline"
                                className="whitespace-nowrap"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                Review
                              </Button>
                              <Button
                                onClick={() => handleSuspendAffiliate(affiliate)}
                                size="sm"
                                variant="destructive"
                                className="whitespace-nowrap"
                              >
                                <Ban className="w-4 h-4 mr-2" />
                                Suspend
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Traffic Patterns Tab */}
          <TabsContent value="patterns">
            <div className="grid gap-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Device Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={deviceDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {deviceDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Bot Traffic Detection</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-6 bg-orange-50 border-2 border-orange-200 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <Bot className="w-8 h-8 text-orange-600" />
                          <div>
                            <h4 className="font-bold text-lg text-orange-900">Bot Traffic Detected</h4>
                            <p className="text-sm text-orange-700">Automated/suspicious clicks identified</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-3xl font-bold text-orange-600">{botClicksPercentage}%</p>
                          <p className="text-xs text-orange-700">of total clicks</p>
                        </div>
                      </div>
                      <Progress value={parseFloat(botClicksPercentage)} className="h-2" />
                      <p className="text-sm text-orange-800 mt-3">
                        {totalBotClicks} bot clicks out of {clicks.length} total clicks
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Geography Tab */}
          <TabsContent value="geography">
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Top Traffic Sources by Country</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={topCountries} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="country" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="clicks" fill="#3b82f6" name="Clicks" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Review Modal */}
      {selectedItem && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-red-600" />
                Review Suspicious Activity
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                <h4 className="font-bold text-red-900 mb-2">
                  {selectedItem.display_name || selectedItem.user_name}
                </h4>
                <p className="text-sm text-red-700">{selectedItem.user_email}</p>
                <div className="mt-3">
                  <Badge className={getFraudLevel(selectedItem.fraudScore).color}>
                    Fraud Score: {selectedItem.fraudScore}/100
                  </Badge>
                </div>
              </div>

              <div>
                <h5 className="font-semibold text-slate-900 mb-2">Detected Issues:</h5>
                <ul className="space-y-2">
                  {selectedItem.flags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
                      <span className="text-sm text-slate-700">{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Label>Action Notes</Label>
                <Textarea
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="Explain your decision..."
                  className="mt-2 min-h-24"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedItem(null);
                  setActionNotes("");
                }}
              >
                Close
              </Button>
              <Button
                onClick={() => handleMarkSafe(selectedItem)}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Mark as Safe
              </Button>
              <Button
                onClick={() => handleSuspendAffiliate(selectedItem)}
                variant="destructive"
              >
                <Ban className="w-4 h-4 mr-2" />
                Suspend Account
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}