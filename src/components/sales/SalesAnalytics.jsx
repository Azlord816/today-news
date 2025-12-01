import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, DollarSign, ShoppingCart, Users, 
  Package, Calendar, ArrowUp, ArrowDown 
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, subMonths } from "date-fns";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";

export default function SalesAnalytics({ orders, ledgerEntries }) {
  // Calculate analytics
  const analytics = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = subMonths(now, 1);
    const sixtyDaysAgo = subMonths(now, 2);

    const recentOrders = orders.filter(o => new Date(o.created_date) >= thirtyDaysAgo);
    const previousOrders = orders.filter(o => 
      new Date(o.created_date) >= sixtyDaysAgo && 
      new Date(o.created_date) < thirtyDaysAgo
    );

    const recentRevenue = recentOrders.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0);
    const previousRevenue = previousOrders.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0);
    const revenueChange = previousRevenue > 0 
      ? ((recentRevenue - previousRevenue) / previousRevenue) * 100 
      : 0;

    // Top products/items
    const itemCounts = {};
    orders.forEach(o => {
      const key = `${o.item_type}-${o.item_id}`;
      if (!itemCounts[key]) {
        itemCounts[key] = { 
          name: o.item_name, 
          type: o.item_type, 
          count: 0, 
          revenue: 0 
        };
      }
      itemCounts[key].count++;
      itemCounts[key].revenue += o.total_amount_cents || 0;
    });
    
    const topItems = Object.values(itemCounts)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Daily sales for last 30 days
    const dailySales = {};
    const days = eachDayOfInterval({ start: thirtyDaysAgo, end: now });
    days.forEach(day => {
      const dayKey = format(day, 'yyyy-MM-dd');
      dailySales[dayKey] = { orders: 0, revenue: 0 };
    });

    orders.forEach(o => {
      const orderDate = new Date(o.created_date);
      if (orderDate >= thirtyDaysAgo) {
        const dayKey = format(orderDate, 'yyyy-MM-dd');
        if (dailySales[dayKey]) {
          dailySales[dayKey].orders++;
          dailySales[dayKey].revenue += o.total_amount_cents || 0;
        }
      }
    });

    // Affiliate commission analytics
    const totalCommissionsPaid = orders.reduce((sum, o) => 
      sum + (o.affiliate_commission_cents || 0), 0
    );
    const ordersWithAffiliates = orders.filter(o => o.affiliate_email).length;
    const uniqueAffiliates = new Set(orders.filter(o => o.affiliate_email).map(o => o.affiliate_email)).size;

    // Top performing affiliates
    const affiliatePerformance = {};
    orders.forEach(order => {
      if (order.affiliate_email) {
        if (!affiliatePerformance[order.affiliate_email]) {
          affiliatePerformance[order.affiliate_email] = {
            email: order.affiliate_email,
            name: order.affiliate_name || order.affiliate_email.split('@')[0],
            orders: 0,
            revenue: 0,
            commission: 0
          };
        }
        affiliatePerformance[order.affiliate_email].orders += 1;
        affiliatePerformance[order.affiliate_email].revenue += (order.total_amount_cents || 0);
        affiliatePerformance[order.affiliate_email].commission += (order.affiliate_commission_cents || 0);
      }
    });

    const topAffiliates = Object.values(affiliatePerformance)
      .sort((a, b) => b.commission - a.commission)
      .slice(0, 10);

    // Determine primary currency
    const currencyCounts = {};
    orders.forEach(o => {
      const curr = o.currency || 'USD';
      currencyCounts[curr] = (currencyCounts[curr] || 0) + 1;
    });
    const primaryCurrency = Object.entries(currencyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'USD';

    return {
      recentRevenue,
      revenueChange,
      recentOrderCount: recentOrders.length,
      averageOrderValue: recentOrders.length > 0 ? recentRevenue / recentOrders.length : 0,
      topItems,
      dailySales,
      totalCommissionsPaid,
      ordersWithAffiliates,
      uniqueAffiliates,
      topAffiliates,
      primaryCurrency
    };
  }, [orders]);

  const formatCurrency = (cents) => formatPriceCents(cents, { currency: analytics.primaryCurrency });

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-4">
        {[
          {
            label: "30-Day Revenue",
            value: formatCurrency(analytics.recentRevenue),
            change: analytics.revenueChange,
            icon: DollarSign,
            color: "from-green-500 to-emerald-600"
          },
          {
            label: "Orders (30d)",
            value: analytics.recentOrderCount,
            icon: ShoppingCart,
            color: "from-blue-500 to-cyan-600"
          },
          {
            label: "Avg Order Value",
            value: formatCurrency(analytics.averageOrderValue),
            icon: TrendingUp,
            color: "from-purple-500 to-pink-600"
          },
          {
            label: "Total Orders",
            value: orders.length,
            icon: Package,
            color: "from-amber-500 to-orange-600"
          }
        ].map((metric, idx) => (
          <Card key={idx} className="border-0 shadow-xl">
            <CardContent className="p-6">
              <div className={`w-12 h-12 bg-gradient-to-br ${metric.color} rounded-xl flex items-center justify-center mb-3`}>
                <metric.icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{metric.value}</p>
              <p className="text-sm text-slate-600">{metric.label}</p>
              {metric.change !== undefined && (
                <div className="flex items-center gap-1 mt-2">
                  {metric.change >= 0 ? (
                    <>
                      <ArrowUp className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-green-600 font-semibold">
                        +{metric.change.toFixed(1)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-4 h-4 text-red-600" />
                      <span className="text-sm text-red-600 font-semibold">
                        {metric.change.toFixed(1)}%
                      </span>
                    </>
                  )}
                  <span className="text-xs text-slate-500 ml-1">vs prev 30d</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Affiliate Performance Card */}
      {analytics.ordersWithAffiliates > 0 && (
        <Card className="border-0 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              Affiliate Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <div className="p-4 bg-emerald-50 rounded-xl">
                <p className="text-sm text-emerald-700 mb-1">Total Commissions Paid</p>
                <p className="text-3xl font-bold text-emerald-600">
                  {formatCurrency(analytics.totalCommissionsPaid)}
                </p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl">
                <p className="text-sm text-blue-700 mb-1">Orders via Affiliates</p>
                <p className="text-3xl font-bold text-blue-600">
                  {analytics.ordersWithAffiliates}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {((analytics.ordersWithAffiliates / orders.length) * 100).toFixed(1)}% of all orders
                </p>
              </div>
              <div className="p-4 bg-purple-50 rounded-xl">
                <p className="text-sm text-purple-700 mb-1">Active Affiliates</p>
                <p className="text-3xl font-bold text-purple-600">
                  {analytics.uniqueAffiliates}
                </p>
              </div>
            </div>

            {analytics.topAffiliates.length > 0 && (
              <div>
                <h4 className="font-bold text-slate-900 mb-3">Top Performing Affiliates</h4>
                <div className="space-y-2">
                  {analytics.topAffiliates.map((affiliate, idx) => (
                    <div key={affiliate.email} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                      <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-sm">{idx + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{affiliate.name}</p>
                        <p className="text-xs text-slate-600 truncate">{affiliate.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-600">
                          {formatCurrency(affiliate.commission)}
                        </p>
                        <p className="text-xs text-slate-600">
                          {affiliate.orders} order{affiliate.orders !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Top Selling Items */}
      <Card className="border-0 shadow-xl">
        <CardHeader>
          <CardTitle>Top Selling Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {analytics.topItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">{idx + 1}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <Badge variant="outline" className="text-xs">{item.type}</Badge>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-600">{formatCurrency(item.revenue)}</p>
                  <p className="text-xs text-slate-600">{item.count} orders</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sales by Item Type */}
      <div className="grid md:grid-cols-3 gap-4">
        {['product', 'course', 'job'].map(type => {
          const typeOrders = orders.filter(o => o.item_type === type);
          const typeRevenue = typeOrders.reduce((sum, o) => sum + (o.total_amount_cents || 0), 0);
          
          return (
            <Card key={type} className="border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="capitalize">{type}s</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-slate-900 mb-2">
                  {formatCurrency(typeRevenue)}
                </p>
                <p className="text-sm text-slate-600">{typeOrders.length} orders</p>
                <div className="mt-4 pt-4 border-t">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">Avg Order:</span>
                    <span className="font-semibold">
                      {formatCurrency(typeOrders.length > 0 ? typeRevenue / typeOrders.length : 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Simple Daily Chart Data */}
      <Card className="border-0 shadow-xl">
        <CardHeader>
          <CardTitle>Recent Activity (Last 7 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(analytics.dailySales)
              .slice(-7)
              .map(([date, data]) => (
                <div key={date} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-slate-600" />
                    <span className="font-medium text-slate-900">
                      {format(new Date(date), 'MMM d')}
                    </span>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Orders</p>
                      <p className="font-bold text-slate-900">{data.orders}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Revenue</p>
                      <p className="font-bold text-green-600">{formatCurrency(data.revenue)}</p>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}