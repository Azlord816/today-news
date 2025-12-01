
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  TrendingUp, DollarSign, Users, MousePointer, ShoppingCart,
  Calendar, BarChart3, PieChart, Activity
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, FunnelChart, Funnel, LabelList
} from "recharts";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";

export default function AffiliateAnalyticsDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState(30);
  const [referrals, setReferrals] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [affiliates, setAffiliates] = useState([]);

  useEffect(() => {
    loadData();
  }, [dateRange]); // Added dateRange to dependencies to reload data when it changes

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [allReferrals, allClicks, allPrograms, allAffiliates] = await Promise.all([
        base44.entities.AffiliateReferral.list(),
        base44.entities.AffiliateClick.list(),
        base44.entities.AffiliateProgram.list(),
        base44.entities.AffiliateAccount.list()
      ]);

      setReferrals(allReferrals);
      setClicks(allClicks);
      setPrograms(allPrograms);
      setAffiliates(allAffiliates);

    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  // Calculate daily data
  const dailyData = Array.from({ length: dateRange }, (_, i) => {
    const date = subDays(new Date(), dateRange - 1 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    const dayClicks = clicks.filter(c => 
      c.created_date && format(new Date(c.created_date), 'yyyy-MM-dd') === dateStr
    );
    
    const dayReferrals = referrals.filter(r => 
      r.created_date && format(new Date(r.created_date), 'yyyy-MM-dd') === dateStr
    );
    
    return {
      date: format(date, 'MMM d'),
      clicks: dayClicks.length,
      conversions: dayReferrals.length,
      revenue: dayReferrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / 100,
      commissions: dayReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100
    };
  });

  // Funnel Data
  const totalClicks = clicks.length;
  const totalConversions = referrals.length;
  const approvedConversions = referrals.filter(r => r.status === "approved").length;
  const paidConversions = referrals.filter(r => r.status === "paid").length;

  const funnelData = [
    { name: "Clicks", value: totalClicks, fill: "#3b82f6" },
    { name: "Conversions", value: totalConversions, fill: "#8b5cf6" },
    { name: "Approved", value: approvedConversions, fill: "#10b981" },
    { name: "Paid Out", value: paidConversions, fill: "#059669" }
  ];

  // Program Distribution - FIXED
  const programStats = programs.map(p => ({
    name: (p.name || 'Unnamed').substring(0, 20),
    conversions: referrals.filter(r => r.program_id === p.id).length,
    revenue: referrals
      .filter(r => r.program_id === p.id)
      .reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / 100
  })).sort((a, b) => b.conversions - a.conversions).slice(0, 5);

  // Top Affiliates - FIXED
  const affiliatePerformance = affiliates.map(a => {
    const affReferrals = referrals.filter(r => r.affiliate_email === a.user_email);
    const affClicks = clicks.filter(c => c.affiliate_account_id === a.id);
    
    const displayName = a.display_name || a.user_name || a.user_email || 'Unknown';
    
    return {
      name: displayName.substring(0, 20),
      conversions: affReferrals.length,
      revenue: affReferrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / 100,
      commissions: affReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100,
      clicks: affClicks.length,
      conversionRate: affClicks.length > 0 ? (affReferrals.length / affClicks.length * 100).toFixed(1) : 0
    };
  }).sort((a, b) => b.revenue - a.revenue).slice(0, 10);

  // Commission Distribution by Status
  const statusDistribution = [
    { name: "Pending", value: referrals.filter(r => r.status === "pending").length, fill: "#f59e0b" },
    { name: "Approved", value: referrals.filter(r => r.status === "approved").length, fill: "#3b82f6" },
    { name: "Paid", value: referrals.filter(r => r.status === "paid").length, fill: "#10b981" },
    { name: "Voided", value: referrals.filter(r => r.status === "voided").length, fill: "#ef4444" }
  ];

  // Cohort Analysis - Affiliates by join month - FIXED
  const cohortData = {};
  affiliates.forEach(a => {
    if (!a.created_date) return;
    
    const month = format(new Date(a.created_date), 'MMM yyyy');
    if (!cohortData[month]) {
      cohortData[month] = { month, affiliates: 0, totalRevenue: 0, totalConversions: 0 };
    }
    cohortData[month].affiliates++;
    
    const affReferrals = referrals.filter(r => r.affiliate_email === a.user_email);
    cohortData[month].totalRevenue += affReferrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / 100;
    cohortData[month].totalConversions += affReferrals.length;
  });

  const cohortChartData = Object.values(cohortData).slice(-6);

  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'];

  const stats = {
    totalRevenue: referrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / 100,
    totalCommissions: referrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100,
    avgOrderValue: referrals.length > 0 
      ? (referrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0) / referrals.length / 100).toFixed(2) 
      : 0,
    conversionRate: totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : 0,
    epc: totalClicks > 0 
      ? ((referrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / totalClicks / 100).toFixed(2))
      : 0
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <BarChart3 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Advanced Analytics
                </h1>
                <p className="text-slate-600 mt-1">Comprehensive affiliate performance insights</p>
              </div>
            </div>

            <Select value={dateRange.toString()} onValueChange={(val) => setDateRange(parseInt(val))}>
              <SelectTrigger className="w-40">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total Revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "from-green-500 to-emerald-600" },
            { label: "Total Commissions", value: `$${stats.totalCommissions.toLocaleString()}`, icon: TrendingUp, color: "from-purple-500 to-pink-600" },
            { label: "Avg Order Value", value: `$${stats.avgOrderValue}`, icon: ShoppingCart, color: "from-blue-500 to-cyan-600" },
            { label: "Conversion Rate", value: `${stats.conversionRate}%`, icon: Activity, color: "from-amber-500 to-orange-600" },
            { label: "EPC", value: `$${stats.epc}`, icon: MousePointer, color: "from-indigo-500 to-purple-600" }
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

        <Tabs defaultValue="trends" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="trends">Performance Trends</TabsTrigger>
            <TabsTrigger value="funnel">Conversion Funnel</TabsTrigger>
            <TabsTrigger value="cohorts">Cohort Analysis</TabsTrigger>
            <TabsTrigger value="distribution">Distribution</TabsTrigger>
          </TabsList>

          {/* Performance Trends */}
          <TabsContent value="trends">
            <div className="grid gap-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Revenue & Commissions Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={dailyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Revenue ($)" />
                      <Area type="monotone" dataKey="commissions" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.4} name="Commissions ($)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Clicks vs Conversions</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dailyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="clicks" stroke="#3b82f6" strokeWidth={2} name="Clicks" />
                      <Line type="monotone" dataKey="conversions" stroke="#10b981" strokeWidth={2} name="Conversions" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Top Performing Affiliates</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={affiliatePerformance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={150} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="revenue" fill="#10b981" name="Revenue ($)" />
                      <Bar dataKey="commissions" fill="#8b5cf6" name="Commissions ($)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Conversion Funnel */}
          <TabsContent value="funnel">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Conversion Funnel</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {funnelData.map((stage, idx) => {
                      const percentage = idx === 0 ? 100 : ((stage.value / funnelData[0].value) * 100).toFixed(1);
                      return (
                        <div key={stage.name}>
                          <div className="flex justify-between mb-2">
                            <span className="font-semibold text-slate-700">{stage.name}</span>
                            <span className="text-slate-900 font-bold">
                              {stage.value.toLocaleString()} ({percentage}%)
                            </span>
                          </div>
                          <div className="h-12 bg-slate-100 rounded-lg overflow-hidden">
                            <div
                              className="h-full flex items-center justify-center text-white font-bold transition-all"
                              style={{ 
                                width: `${percentage}%`,
                                backgroundColor: stage.fill
                              }}
                            >
                              {percentage}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Drop-off Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {funnelData.slice(0, -1).map((stage, idx) => {
                      const nextStage = funnelData[idx + 1];
                      const dropoff = stage.value - nextStage.value;
                      const dropoffPercent = ((dropoff / stage.value) * 100).toFixed(1);
                      
                      return (
                        <div key={idx} className="p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-red-900">
                              {stage.name} → {nextStage.name}
                            </span>
                            <Badge className="bg-red-600 text-white">
                              -{dropoffPercent}%
                            </Badge>
                          </div>
                          <p className="text-2xl font-bold text-red-700">
                            {dropoff.toLocaleString()} lost
                          </p>
                          <p className="text-xs text-red-600 mt-1">
                            {nextStage.value.toLocaleString()} proceeded to next stage
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Cohort Analysis */}
          <TabsContent value="cohorts">
            <div className="grid gap-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Affiliate Cohorts by Join Month</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={cohortChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" orientation="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="affiliates" fill="#3b82f6" name="New Affiliates" />
                      <Bar yAxisId="right" dataKey="totalRevenue" fill="#10b981" name="Revenue ($)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-3 gap-4">
                {cohortChartData.map((cohort, idx) => (
                  <Card key={idx} className="border-0 shadow-lg">
                    <CardContent className="p-6">
                      <h4 className="font-bold text-lg text-slate-900 mb-4">{cohort.month}</h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-slate-600">New Affiliates</p>
                          <p className="text-2xl font-bold text-slate-900">{cohort.affiliates}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600">Total Revenue</p>
                          <p className="text-xl font-bold text-green-600">
                            ${cohort.totalRevenue.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600">Avg per Affiliate</p>
                          <p className="text-lg font-bold text-purple-600">
                            ${(cohort.totalRevenue / cohort.affiliates).toFixed(0)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Distribution */}
          <TabsContent value="distribution">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Commission Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={statusDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Top Programs by Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={programStats}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="revenue" fill="#10b981" name="Revenue ($)" />
                      <Bar dataKey="conversions" fill="#8b5cf6" name="Conversions" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
