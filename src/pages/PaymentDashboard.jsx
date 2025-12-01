import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { DollarSign, TrendingUp, CreditCard, Download, Eye, Calendar, Filter, ArrowUpRight, ArrowDownRight, Package, GraduationCap, Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

import BankAccountManagement from "../components/payments/BankAccountManagement";

export default function PaymentDashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [affiliateEarnings, setAffiliateEarnings] = useState([]);
  const [period, setPeriod] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (!user.user_type === 'seller' && user.role !== 'admin') {
        alert("Access denied");
        navigate(createPageUrl("Dashboard"));
        return;
      }

      // Load all data
      const [products, courses, jobs, affiliates] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Affiliate.list()
      ]);

      // Compile transactions from orders
      const allTransactions = [];

      products.forEach(product => {
        if (product.created_by === user.email && product.orders) {
          product.orders.forEach(order => {
            if (order.status === 'completed') {
              allTransactions.push({
                id: order.order_id,
                type: 'sale',
                item_type: 'product',
                item_title: product.name,
                amount: order.total_amount,
                currency: product.currency || 'USD',
                buyer: order.buyer_email,
                date: order.created_date,
                status: 'completed',
                referred_by: order.referred_by
              });
            }
          });
        }
      });

      courses.forEach(course => {
        if (course.created_by === user.email && course.enrolled_students) {
          course.enrolled_students.forEach(student => {
            if (student.payment_status === 'completed') {
              allTransactions.push({
                id: `ENR-${student.user_email}-${course.id}`,
                type: 'enrollment',
                item_type: 'course',
                item_title: course.title,
                amount: course.price || 0,
                currency: course.currency || 'USD',
                buyer: student.user_email,
                date: student.enrolled_date,
                status: 'completed',
                referred_by: student.referred_by
              });
            }
          });
        }
      });

      // Sort by date
      allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
      setTransactions(allTransactions);

      // Load affiliate earnings
      const myAffiliatePrograms = affiliates.filter(a => 
        a.affiliate_email === user.email && a.status === 'approved'
      );
      setAffiliateEarnings(myAffiliatePrograms);

    } catch (error) {
      console.error("Error loading data:", error);
    }
    setIsLoading(false);
  };

  const filterTransactionsByPeriod = (trans) => {
    if (period === "all") return trans;
    
    const now = new Date();
    const transDate = new Date(trans.date);
    
    switch (period) {
      case "today":
        return transDate.toDateString() === now.toDateString();
      case "week":
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return transDate >= weekAgo;
      case "month":
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return transDate >= monthAgo;
      default:
        return true;
    }
  };

  const filteredTransactions = transactions.filter(filterTransactionsByPeriod);

  const totalRevenue = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalAffiliateEarnings = affiliateEarnings.reduce((sum, a) => sum + (a.total_earned || 0), 0);
  const totalConversions = affiliateEarnings.reduce((sum, a) => sum + (a.conversions || 0), 0);
  const pendingPayouts = 0; // Would be calculated from payout requests

  const isSeller = currentUser && (currentUser.user_type === 'seller' || currentUser.role === 'admin');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading payment data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
                <DollarSign className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Payment Dashboard
                </h1>
                <p className="text-slate-600 mt-1">Manage your earnings and transactions</p>
              </div>
            </div>

            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-40">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-green-50 to-emerald-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <DollarSign className="w-8 h-8 text-green-600" />
                  <ArrowUpRight className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-sm font-medium text-slate-600 mb-1">Total Revenue</p>
                <p className="text-3xl font-bold text-green-600">
                  ${totalRevenue.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 to-cyan-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <TrendingUp className="w-8 h-8 text-blue-600" />
                </div>
                <p className="text-sm font-medium text-slate-600 mb-1">Affiliate Earnings</p>
                <p className="text-3xl font-bold text-blue-600">
                  ${totalAffiliateEarnings.toFixed(2)}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-50 to-pink-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <CreditCard className="w-8 h-8 text-purple-600" />
                </div>
                <p className="text-sm font-medium text-slate-600 mb-1">Transactions</p>
                <p className="text-3xl font-bold text-purple-600">
                  {filteredTransactions.length}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-amber-50 to-orange-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <ArrowDownRight className="w-8 h-8 text-amber-600" />
                </div>
                <p className="text-sm font-medium text-slate-600 mb-1">Pending Payouts</p>
                <p className="text-3xl font-bold text-amber-600">
                  ${pendingPayouts.toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        <Tabs defaultValue="transactions" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="affiliate">Affiliate Earnings</TabsTrigger>
            <TabsTrigger value="bank">Bank Account</TabsTrigger>
          </TabsList>

          <TabsContent value="transactions">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center justify-between">
                  <span>Transaction History</span>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {filteredTransactions.length === 0 ? (
                  <div className="text-center py-12">
                    <DollarSign className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600">No transactions yet</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {filteredTransactions.map((trans, index) => (
                      <motion.div
                        key={trans.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="p-6 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                              trans.item_type === 'product' ? 'bg-pink-100' :
                              trans.item_type === 'course' ? 'bg-indigo-100' : 'bg-orange-100'
                            }`}>
                              {trans.item_type === 'product' && <Package className="w-6 h-6 text-pink-600" />}
                              {trans.item_type === 'course' && <GraduationCap className="w-6 h-6 text-indigo-600" />}
                              {trans.item_type === 'job' && <Briefcase className="w-6 h-6 text-orange-600" />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{trans.item_title}</p>
                              <p className="text-sm text-slate-600">{trans.buyer}</p>
                              {trans.referred_by && (
                                <Badge className="mt-1 bg-emerald-100 text-emerald-700 text-xs">
                                  <TrendingUp className="w-3 h-3 mr-1" />
                                  Affiliate Sale
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-green-600">
                              +${trans.amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-slate-500">
                              {format(new Date(trans.date), 'MMM d, yyyy')}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="affiliate">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader className="border-b">
                <CardTitle>Affiliate Programs Performance</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {affiliateEarnings.length === 0 ? (
                  <div className="text-center py-12">
                    <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600">No active affiliate programs</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6">
                    {affiliateEarnings.map((affiliate, index) => (
                      <motion.div
                        key={affiliate.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Card className="border-2">
                          <CardContent className="p-6">
                            <h3 className="font-bold text-lg text-slate-900 mb-4">
                              {affiliate.item_title}
                            </h3>
                            <div className="space-y-3">
                              <div className="flex justify-between">
                                <span className="text-slate-600">Clicks</span>
                                <span className="font-bold">{affiliate.clicks || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-600">Conversions</span>
                                <span className="font-bold">{affiliate.conversions || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-600">Commission Rate</span>
                                <span className="font-bold text-emerald-600">{affiliate.commission_rate}%</span>
                              </div>
                              <div className="flex justify-between pt-3 border-t">
                                <span className="text-slate-600 font-semibold">Total Earned</span>
                                <span className="font-bold text-green-600 text-lg">
                                  ${(affiliate.total_earned || 0).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bank">
            <BankAccountManagement currentUser={currentUser} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}