import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  DollarSign, ShoppingCart, Package, TrendingUp, Clock, 
  CheckCircle, XCircle, Eye, Filter, Download, Search,
  AlertCircle, Wallet, ArrowUpRight, ArrowDownRight, Users 
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import format from "date-fns/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import EscrowMonitor from "../components/sales/EscrowMonitor";
import OrderFlowManager from "../components/sales/OrderFlowManager";
import SalesAnalytics from "../components/sales/SalesAnalytics";
import CommissionApprovalPanel from "../components/admin/CommissionApprovalPanel";
import CommissionReportsExporter from "../components/reports/CommissionReportsExporter";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";

export default function SalesManagementDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [itemTypeFilter, setItemTypeFilter] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [sellerFilter, setSellerFilter] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const isAdmin = user.role === 'admin';
      const isSeller = user.user_type === 'seller' || isAdmin;

      if (!isSeller) {
        toast({
          title: "Access Denied",
          description: "Seller or admin access required",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      // Load orders
      const allOrders = await base44.entities.Order.list();
      
      // Filter orders based on role
      const relevantOrders = isAdmin 
        ? allOrders 
        : allOrders.filter(o => o.seller_email === user.email);
      
      setOrders(relevantOrders);

      // Load ledger entries
      try {
        const allLedger = await base44.entities.LedgerEntry.list();
        const relevantLedger = isAdmin
          ? allLedger
          : allLedger.filter(l => l.account_owner_email === user.email);
        setLedgerEntries(relevantLedger);
      } catch (error) {
        console.log("Ledger entries not available yet");
      }

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load sales data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const isAdmin = currentUser && currentUser.role === 'admin';

  // Get unique sellers for filter dropdown
  const uniqueSellers = isAdmin 
    ? Array.from(new Set(orders.map(o => o.seller_email))).filter(Boolean)
    : [];

  // Filter orders by seller if admin has selected one for display purposes
  const displayOrders = isAdmin && sellerFilter !== "all"
    ? orders.filter(o => o.seller_email === sellerFilter)
    : orders;

  // Determine primary currency from orders
  const currencyCounts = {};
  displayOrders.forEach(o => {
    const curr = o.currency || 'USD';
    currencyCounts[curr] = (currencyCounts[curr] || 0) + 1;
  });
  const primaryCurrency = Object.entries(currencyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'USD';

  // Calculate stats based on filtered orders (displayOrders) - only for primary currency
  const ordersInPrimaryCurrency = displayOrders.filter(o => (o.currency || 'USD') === primaryCurrency);
  const totalRevenue = ordersInPrimaryCurrency.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0);
  const escrowedAmount = ordersInPrimaryCurrency
    .filter(o => o.escrow_status === 'held' || o.escrow_status === 'release_pending')
    .reduce((sum, o) => sum + (o.escrow_amount_cents || 0), 0);
  const releasedAmount = ordersInPrimaryCurrency
    .filter(o => o.escrow_status === 'released')
    .reduce((sum, o) => sum + (o.seller_payout_cents || 0), 0);
  const platformFees = ordersInPrimaryCurrency.reduce((sum, o) => sum + (o.platform_fee_cents || 0), 0);
  const affiliateCommissions = ordersInPrimaryCurrency.reduce((sum, o) => sum + (o.affiliate_commission_cents || 0), 0);

  const pendingReleases = displayOrders.filter(o => o.escrow_status === 'release_pending').length;
  const activeOrders = displayOrders.filter(o => ['paid', 'preparing', 'shipped'].includes(o.status)).length;

  // Breakdown by item type (using displayOrders)
  const productSales = displayOrders.filter(o => o.item_type === 'product');
  const courseSales = displayOrders.filter(o => o.item_type === 'course');
  const jobSales = displayOrders.filter(o => o.item_type === 'job');

  // Filter orders for display in lists (using displayOrders)
  const filteredOrders = displayOrders.filter(order => {
    const matchesSearch = !searchTerm || 
      order.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.buyer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.item_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const matchesType = itemTypeFilter === "all" || order.item_type === itemTypeFilter;
    
    let matchesDate = true;
    if (dateRange !== "all" && order.created_date) {
      const orderDate = new Date(order.created_date);
      const now = new Date();
      const daysAgo = parseInt(dateRange);
      const cutoffDate = new Date(now.setDate(now.getDate() - daysAgo));
      matchesDate = orderDate >= cutoffDate;
    }
    
    return matchesSearch && matchesStatus && matchesType && matchesDate;
  });

  // Per-seller analytics for admin
  const sellerAnalytics = isAdmin ? uniqueSellers.map(sellerEmail => {
    const sellerOrders = orders.filter(o => o.seller_email === sellerEmail);
    // Find a seller name from any of their orders, fallback to email if none found
    const sellerName = sellerOrders[0]?.seller_name || sellerEmail.split('@')[0];
    // Filter by primary currency for consistent stats
    const sellerOrdersInPrimaryCurrency = sellerOrders.filter(o => (o.currency || 'USD') === primaryCurrency);
    
    return {
      email: sellerEmail,
      name: sellerName,
      totalOrders: sellerOrders.length,
      revenue: sellerOrdersInPrimaryCurrency.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0),
      escrowed: sellerOrdersInPrimaryCurrency.filter(o => ['held', 'release_pending'].includes(o.escrow_status))
        .reduce((sum, o) => sum + (o.escrow_amount_cents || 0), 0),
      released: sellerOrdersInPrimaryCurrency.filter(o => o.escrow_status === 'released')
        .reduce((sum, o) => sum + (o.seller_payout_cents || 0), 0),
      platformFees: sellerOrdersInPrimaryCurrency.reduce((sum, o) => sum + (o.platform_fee_cents || 0), 0),
      pendingReleases: sellerOrders.filter(o => o.escrow_status === 'release_pending').length,
      currency: primaryCurrency
    };
  }).sort((a, b) => b.revenue - a.revenue) : [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading sales dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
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
                  Sales Management
                </h1>
                <p className="text-slate-600 mt-1">
                  {isAdmin 
                    ? sellerFilter === "all" 
                      ? 'Platform Overview' 
                      : `${sellerAnalytics.find(s => s.email === sellerFilter)?.name || 'Seller'}'s Performance`
                    : 'Manage your sales and escrow'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Export Reports Button */}
              <CommissionReportsExporter />
              
              {/* Admin Seller Filter */}
              {isAdmin && uniqueSellers.length > 0 && (
                <Select value={sellerFilter} onValueChange={setSellerFilter}>
                  <SelectTrigger className="w-64">
                    <Users className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Filter by seller" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sellers</SelectItem>
                    {uniqueSellers.map(email => {
                      const seller = sellerAnalytics.find(s => s.email === email);
                      return (
                        <SelectItem key={email} value={email}>
                          {seller?.name || email}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
          {[
            { 
              label: "Total Revenue", 
              value: formatPriceCents(totalRevenue, { currency: primaryCurrency }), 
              icon: DollarSign, 
              color: "from-green-500 to-emerald-600",
              change: "+12.5%"
            },
            { 
              label: "In Escrow", 
              value: formatPriceCents(escrowedAmount, { currency: primaryCurrency }), 
              icon: Wallet, 
              color: "from-amber-500 to-orange-600",
              badge: pendingReleases > 0 ? `${pendingReleases} pending` : null
            },
            { 
              label: "Released", 
              value: formatPriceCents(releasedAmount, { currency: primaryCurrency }), 
              icon: CheckCircle, 
              color: "from-blue-500 to-cyan-600" 
            },
            { 
              label: "Total Orders", 
              value: displayOrders.length, 
              icon: ShoppingCart, 
              color: "from-purple-500 to-pink-600" 
            },
            { 
              label: "Active Orders", 
              value: activeOrders, 
              icon: Package, 
              color: "from-indigo-500 to-purple-600" 
            },
            { 
              label: isAdmin ? "Platform Fees" : "Commissions Paid", 
              value: isAdmin ? formatPriceCents(platformFees, { currency: primaryCurrency }) : formatPriceCents(affiliateCommissions, { currency: primaryCurrency }), 
              icon: TrendingUp, 
              color: "from-rose-500 to-red-600" 
            }
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-0 shadow-xl">
                <CardContent className="p-4">
                  <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                    <stat.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                  {stat.change && (
                    <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                      <ArrowUpRight className="w-3 h-3" />
                      {stat.change}
                    </p>
                  )}
                  {stat.badge && (
                    <Badge className="mt-1 text-xs bg-amber-100 text-amber-700">{stat.badge}</Badge>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Sales Breakdown by Type */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {[
            { label: "Products", orders: productSales, icon: Package, color: "from-pink-500 to-rose-600" },
            { label: "Courses", orders: courseSales, icon: CheckCircle, color: "from-cyan-500 to-blue-600" },
            { label: "Jobs", orders: jobSales, icon: TrendingUp, color: "from-purple-500 to-pink-600" }
          ].map((type, idx) => {
            const typeOrdersInPrimaryCurrency = type.orders.filter(o => (o.currency || 'USD') === primaryCurrency);
            const revenue = typeOrdersInPrimaryCurrency.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0);
            const escrowed = type.orders.filter(o => o.escrow_status === 'held').length;
            
            return (
              <motion.div
                key={type.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
              >
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 bg-gradient-to-br ${type.color} rounded-xl flex items-center justify-center`}>
                        <type.icon className="w-6 h-6 text-white" />
                      </div>
                      <Badge variant="outline">{type.orders.length} orders</Badge>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">{type.label}</h3>
                    <p className="text-2xl font-bold text-green-600 mb-1">
                      {formatPriceCents(revenue, { currency: primaryCurrency })}
                    </p>
                    {escrowed > 0 && (
                      <p className="text-xs text-amber-600">{escrowed} in escrow</p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Per-Seller Analytics (Admin Only) */}
        {isAdmin && sellerFilter === "all" && (
          <Card className="border-0 shadow-xl mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Performance by Seller
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sellerAnalytics.slice(0, 10).map((seller, idx) => (
                  <motion.div
                    key={seller.email}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                    onClick={() => setSellerFilter(seller.email)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shrink-0">
                          <span className="text-white font-bold">{idx + 1}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{seller.name}</p>
                          <p className="text-xs text-slate-600 truncate">{seller.email}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-5 gap-4 flex-1">
                        <div className="text-center">
                          <p className="text-xs text-slate-600">Orders</p>
                          <p className="font-bold text-slate-900">{seller.totalOrders}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-600">Revenue</p>
                          <p className="font-bold text-green-600">
                            {formatPriceCents(seller.revenue, { currency: seller.currency })}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-600">In Escrow</p>
                          <p className="font-bold text-amber-600">
                            {formatPriceCents(seller.escrowed, { currency: seller.currency })}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-600">Released</p>
                          <p className="font-bold text-blue-600">
                            {formatPriceCents(seller.released, { currency: seller.currency })}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-slate-600">Platform Fees</p>
                          <p className="font-bold text-purple-600">
                            {formatPriceCents(seller.platformFees, { currency: seller.currency })}
                          </p>
                        </div>
                      </div>
                      
                      {seller.pendingReleases > 0 && (
                        <Badge className="bg-amber-100 text-amber-700 ml-4 shrink-0">
                          {seller.pendingReleases} pending
                        </Badge>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Commission Approval Panel - Admin Only */}
        {isAdmin && (
          <div className="mb-8">
            <CommissionApprovalPanel onRefresh={loadData} />
          </div>
        )}

        {/* Escrow Monitor - Shows pending releases */}
        <EscrowMonitor orders={displayOrders} onRefresh={loadData} />

        {/* Main Content Tabs */}
        <Tabs defaultValue="orders" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="orders">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="ledger">
              <DollarSign className="w-4 h-4 mr-2" />
              Financial Ledger
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <TrendingUp className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* ORDERS TAB */}
          <TabsContent value="orders">
            {/* Filters */}
            <Card className="border-0 shadow-xl mb-6">
              <CardContent className="p-6">
                <div className="grid md:grid-cols-5 gap-4">
                  <div className="md:col-span-2">
                    <Input
                      placeholder="Search orders..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="h-12"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="preparing">Preparing</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="refunded">Refunded</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={itemTypeFilter} onValueChange={setItemTypeFilter}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="product">Products</SelectItem>
                      <SelectItem value="course">Courses</SelectItem>
                      <SelectItem value="job">Jobs</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Date Range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="7">Last 7 days</SelectItem>
                      <SelectItem value="30">Last 30 days</SelectItem>
                      <SelectItem value="90">Last 90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Orders List */}
            <OrderFlowManager 
              orders={filteredOrders} 
              currentUser={currentUser}
              isAdmin={isAdmin}
              onRefresh={loadData}
            />
          </TabsContent>

          {/* LEDGER TAB */}
          <TabsContent value="ledger">
            <Card className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle>Financial Ledger</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {ledgerEntries.length === 0 ? (
                    <div className="text-center py-12">
                      <DollarSign className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-600">No ledger entries yet</p>
                    </div>
                  ) : (
                    ledgerEntries.map(entry => (
                      <div key={entry.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{entry.description}</p>
                          <p className="text-sm text-slate-600">
                            {entry.entry_type} • {format(new Date(entry.created_date), 'MMM d, yyyy HH:mm')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-xl font-bold ${entry.amount_cents >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {entry.amount_cents >= 0 ? '+' : ''}{formatPriceCents(Math.abs(entry.amount_cents), { currency: entry.currency || primaryCurrency })}
                          </p>
                          <Badge variant="outline" className="text-xs">{entry.account_type}</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ANALYTICS TAB */}
          <TabsContent value="analytics">
            <SalesAnalytics orders={displayOrders} ledgerEntries={ledgerEntries} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}