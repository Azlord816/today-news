import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Briefcase, DollarSign, Clock, CheckCircle, 
  TrendingUp, Package, AlertCircle
} from "lucide-react";
import FreelancerMilestoneManager from "../components/jobs/FreelancerMilestoneManager";

export default function FreelancerJobsDashboard() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      // Get all orders where user is the seller (freelancer)
      const allOrders = await base44.entities.Order.list();
      const myOrders = allOrders.filter(o => 
        o.seller_email === user.email && 
        o.item_type === 'job' &&
        o.milestones && 
        o.milestones.length > 0
      );

      // Sort by creation date, newest first
      myOrders.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));

      setOrders(myOrders);
      
      // Auto-select first active order
      if (myOrders.length > 0) {
        setSelectedOrder(myOrders[0]);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      // Redirect to login if not authenticated
      await base44.auth.redirectToLogin(window.location.href);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-32 w-full mb-6" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Briefcase className="w-10 h-10 text-indigo-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              No Active Jobs
            </h2>
            <p className="text-slate-600 mb-6">
              You don't have any hired jobs yet. Browse available jobs and apply!
            </p>
            <Button 
              onClick={() => navigate(createPageUrl("JobsHub"))} 
              size="lg"
              className="bg-gradient-to-r from-indigo-600 to-purple-600"
            >
              Browse Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats = {
    totalEarnings: orders.reduce((sum, order) => {
      const completedMilestones = (order.milestones || []).filter(m => m.status === 'released');
      return sum + completedMilestones.reduce((ms, m) => ms + ((m.amount_cents || 0) * 0.95), 0);
    }, 0) / 100,
    pendingEarnings: orders.reduce((sum, order) => {
      const pendingMilestones = (order.milestones || []).filter(m => 
        m.status === 'approved' || m.status === 'submitted'
      );
      return sum + pendingMilestones.reduce((ms, m) => ms + ((m.amount_cents || 0) * 0.95), 0);
    }, 0) / 100,
    activeJobs: orders.filter(o => o.status === 'paid' || o.escrow_status === 'held').length,
    completedMilestones: orders.reduce((sum, order) => {
      return sum + (order.milestones || []).filter(m => m.status === 'released').length;
    }, 0)
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Briefcase className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                My Jobs
              </h1>
              <p className="text-slate-600 mt-1">Manage your milestones and deliverables</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
              <CardContent className="p-4">
                <DollarSign className="w-8 h-8 mb-2" />
                <p className="text-2xl font-bold">${stats.totalEarnings.toFixed(2)}</p>
                <p className="text-xs opacity-90">Total Earned</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardContent className="p-4">
                <Clock className="w-8 h-8 mb-2" />
                <p className="text-2xl font-bold">${stats.pendingEarnings.toFixed(2)}</p>
                <p className="text-xs opacity-90">Pending</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
              <CardContent className="p-4">
                <Briefcase className="w-8 h-8 mb-2" />
                <p className="text-2xl font-bold">{stats.activeJobs}</p>
                <p className="text-xs opacity-90">Active Jobs</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-500 to-pink-600 text-white">
              <CardContent className="p-4">
                <CheckCircle className="w-8 h-8 mb-2" />
                <p className="text-2xl font-bold">{stats.completedMilestones}</p>
                <p className="text-xs opacity-90">Completed</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Jobs List */}
          <div className="lg:col-span-1 space-y-3">
            <h3 className="font-bold text-slate-900 text-lg mb-3">Your Jobs</h3>
            {orders.map((order, idx) => {
              const isSelected = selectedOrder?.id === order.id;
              const pendingMilestones = (order.milestones || []).filter(m => 
                m.status === 'pending' || m.status === 'in_progress' || m.status === 'rejected'
              ).length;
              
              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card
                    className={`cursor-pointer transition-all ${
                      isSelected 
                        ? 'border-2 border-indigo-600 bg-indigo-50' 
                        : 'border-2 border-transparent hover:border-slate-200'
                    }`}
                    onClick={() => setSelectedOrder(order)}
                  >
                    <CardContent className="p-4">
                      <h4 className="font-bold text-slate-900 mb-2 line-clamp-2">
                        {order.item_name}
                      </h4>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-slate-600">Client:</span>
                        <span className="text-sm font-semibold text-slate-900">
                          {order.buyer_name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-slate-600">Total:</span>
                        <span className="text-lg font-bold text-green-600">
                          ${((order.total_amount_cents || 0) / 100).toFixed(2)}
                        </span>
                      </div>
                      {pendingMilestones > 0 && (
                        <Badge className="bg-amber-100 text-amber-700 text-xs">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {pendingMilestones} pending
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Milestone Manager */}
          <div className="lg:col-span-2">
            {selectedOrder ? (
              <Card className="border-0 shadow-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-6 h-6 text-indigo-600" />
                    {selectedOrder.item_name}
                  </CardTitle>
                  <p className="text-sm text-slate-600">
                    Client: {selectedOrder.buyer_name}
                  </p>
                </CardHeader>
                <CardContent className="p-6">
                  <FreelancerMilestoneManager 
                    order={selectedOrder}
                    onUpdate={loadData}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card className="border-0 shadow-2xl">
                <CardContent className="p-12 text-center">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">Select a job to manage milestones</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}