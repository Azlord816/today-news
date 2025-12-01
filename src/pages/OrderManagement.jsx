import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Package, ShoppingBag, Clock, CheckCircle, Truck, Filter, Search, RefreshCw, AlertTriangle, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import OrderTrackingCard from "../components/shared/OrderTrackingCard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import ClientMilestoneReview from "../components/jobs/ClientMilestoneReview";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import DeliveryCodeVerifier from "../components/shared/DeliveryCodeVerifier";
import { usePagination } from "@/components/shared/PaginatedList";

export default function OrderManagement() {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Filter orders based on search and status
  const allFilteredOrders = React.useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = !searchTerm || 
        o.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.seller_name?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "all" || o.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  // Pagination - must be called unconditionally before any returns
  const {
    currentPage,
    totalPages,
    paginatedItems: filteredOrders,
    goToPage,
    hasNextPage,
    hasPrevPage
  } = usePagination(allFilteredOrders, 10);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const allOrders = await base44.entities.Order.list();
      
      // Show all orders for admin, only buyer's orders for regular users
      const userOrders = user.role === 'admin' 
        ? allOrders 
        : allOrders.filter(o => o.buyer_email === user.email);
      
      userOrders.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      
      setOrders(userOrders);
    } catch (error) {
      console.error("Error loading orders:", error);
    }
    setIsLoading(false);
  };

  const handleDeliverySuccess = async () => {
    setShowDeliveryModal(false);
    setSelectedOrder(null);
    await loadData();
  };

  const handleRequestRefund = async () => {
    if (!refundReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a refund reason",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await base44.entities.Refund.create({
        order_id: selectedOrder.id,
        amount_cents: selectedOrder.total_amount_cents,
        currency: selectedOrder.currency || 'USD',
        reason: 'requested_by_customer',
        reason_details: refundReason,
        status: 'requested',
        requested_by: currentUser.email,
        buyer_email: selectedOrder.buyer_email,
        buyer_name: selectedOrder.buyer_name,
        seller_email: selectedOrder.seller_email,
        seller_name: selectedOrder.seller_name,
        item_name: selectedOrder.item_name
      });

      await base44.entities.Order.update(selectedOrder.id, {
        refund_requested: true,
        refund_reason: refundReason,
        refund_status: 'requested'
      });

      // Send notification to seller about refund request
      try {
        const users = await base44.entities.User.filter({ email: selectedOrder.seller_email });
        if (users && users.length > 0) {
          const seller = users[0];
          const notifications = seller.notifications || [];
          notifications.unshift({
            id: `refund-${Date.now()}`,
            type: "refund_request",
            title: "New Refund Request",
            message: `${selectedOrder.buyer_name} requested a refund for "${selectedOrder.item_name}"`,
            link: "/SellerOrderManagement",
            created_at: new Date().toISOString(),
            read: false,
            metadata: { order_id: selectedOrder.id }
          });
          await base44.entities.User.update(seller.id, { notifications: notifications.slice(0, 50) });
        }
      } catch (notifyError) {
        console.log("Could not notify seller:", notifyError);
      }

      toast({
        title: "Refund Requested",
        description: "Your refund request has been submitted. The seller will review it.",
      });

      setShowRefundModal(false);
      setRefundReason("");
      await loadData();
    } catch (error) {
      console.error("Error requesting refund:", error);
      toast({
        title: "Error",
        description: "Failed to request refund",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  const stats = {
    total: orders.length,
    paid: orders.filter(o => o.status === 'paid').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      created: { color: "bg-slate-100 text-slate-700", label: "Created" },
      paid: { color: "bg-blue-100 text-blue-700", label: "Paid" },
      preparing: { color: "bg-amber-100 text-amber-700", label: "Preparing" },
      shipped: { color: "bg-purple-100 text-purple-700", label: "Shipped" },
      delivered: { color: "bg-green-100 text-green-700", label: "Delivered" },
      released: { color: "bg-emerald-100 text-emerald-700", label: "Released" },
      refunded: { color: "bg-red-100 text-red-700", label: "Refunded" },
      cancelled: { color: "bg-red-100 text-red-700", label: "Cancelled" }
    };
    return <Badge className={statusConfig[status]?.color}>{statusConfig[status]?.label || status}</Badge>;
  };

  const getEscrowBadge = (escrowStatus) => {
    const configs = {
      none: null,
      held: { color: "bg-amber-100 text-amber-700", label: "Payment Held" },
      release_pending: { color: "bg-blue-100 text-blue-700", label: "Release Pending" },
      released: { color: "bg-green-100 text-green-700", label: "Payment Released" },
      refunded: { color: "bg-red-100 text-red-700", label: "Refunded" }
    };
    const config = configs[escrowStatus];
    return config ? <Badge className={config.color}>{config.label}</Badge> : null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <ShoppingBag className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  My Orders
                </h1>
                <p className="text-slate-600 mt-1">Track and manage your purchases</p>
              </div>
            </div>

            <Button onClick={loadData} variant="outline" className="border-2">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {[
              { label: "Total Orders", value: stats.total, color: "from-slate-500 to-slate-600", icon: ShoppingBag },
              { label: "Paid", value: stats.paid, color: "from-blue-500 to-cyan-600", icon: Clock },
              { label: "Preparing", value: stats.preparing, color: "from-amber-500 to-orange-600", icon: Package },
              { label: "Shipped", value: stats.shipped, color: "from-purple-500 to-pink-600", icon: Truck },
              { label: "Delivered", value: stats.delivered, color: "from-green-500 to-emerald-600", icon: CheckCircle },
              { label: "Cancelled", value: stats.cancelled, color: "from-red-500 to-rose-600", icon: ShoppingBag }
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center`}>
                        <stat.icon className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-xs text-slate-600">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <Card className="border-0 shadow-xl">
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search orders..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 font-medium mb-2">No orders found</p>
                <p className="text-sm text-slate-500">
                  {searchTerm || statusFilter !== 'all' 
                    ? 'Try adjusting your filters' 
                    : 'Your orders will appear here once you make a purchase'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const escrowBadge = getEscrowBadge(order.escrow_status);
                  const canConfirmDelivery = order.status === 'shipped' && 
                    order.delivery_code && 
                    !order.delivery_confirmed_at;
                  const canRequestRefund = !order.refund_requested && 
                    ['paid', 'preparing'].includes(order.status) &&
                    !order.delivery_confirmed_at;
                  
                  // Check if this is a job order with milestones
                  const isJobOrder = order.item_type === 'job' && order.milestones && order.milestones.length > 0;

                  return (
                    <Card key={order.id} className="border-2 hover:border-blue-200 transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <h3 className="font-bold text-lg text-slate-900">
                                Order #{order.order_number || order.id.substring(0, 12)}
                              </h3>
                              {getStatusBadge(order.status)}
                              {escrowBadge}
                              {order.refund_status === 'requested' && (
                                <Badge className="bg-amber-100 text-amber-700">
                                  Refund Pending Seller Review
                                </Badge>
                              )}
                              {order.refund_status === 'seller_approved' && (
                                <Badge className="bg-blue-100 text-blue-700">
                                  Refund Pending Admin Approval
                                </Badge>
                              )}
                              {order.refund_status === 'seller_rejected' && (
                                <Badge className="bg-red-100 text-red-700">
                                  Refund Rejected by Seller
                                </Badge>
                              )}
                              {order.refund_status === 'rejected' && (
                                <Badge className="bg-red-100 text-red-700">
                                  Refund Rejected
                                </Badge>
                              )}
                              {isJobOrder && (
                                <Badge className="bg-indigo-100 text-indigo-700">
                                  Milestone-Based
                                </Badge>
                              )}
                            </div>
                            <p className="font-semibold text-slate-900 mb-1">{order.item_name}</p>
                            <p className="text-sm text-slate-600">
                              {isJobOrder 
                                ? `Freelancer: ${order.seller_name || order.seller_email}`
                                : `Seller: ${order.seller_name || order.seller_email}`}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              Ordered: {format(new Date(order.created_date), 'PPP')}
                            </p>
                            
                            {/* Delivery Code Alert */}
                            {canConfirmDelivery && (
                              <div className="mt-3 p-3 bg-amber-50 rounded-lg border-2 border-amber-200">
                                <div className="flex items-start gap-2">
                                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                                  <div className="flex-1">
                                    <p className="text-sm font-semibold text-amber-900 mb-1">
                                      Action Required: Confirm Delivery
                                    </p>
                                    <p className="text-xs text-amber-700">
                                      Your order has been delivered. Please confirm receipt to release payment to the seller.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Tracking Info */}
                            {order.tracking_number && (
                              <div className="mt-3 p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-slate-600 mb-1">Tracking Number</p>
                                <p className="font-mono font-semibold text-purple-700">{order.tracking_number}</p>
                                {order.shipping_carrier && (
                                  <p className="text-xs text-slate-600 mt-1">Carrier: {order.shipping_carrier}</p>
                                )}
                                {order.estimated_delivery_date && (
                                  <p className="text-xs text-slate-600 mt-1">
                                    Est. Delivery: {format(new Date(order.estimated_delivery_date), 'PPP')}
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Escrow Info */}
                            {order.escrow_status === 'held' && !isJobOrder && (
                              <div className="mt-3 p-2 bg-blue-50 rounded-lg">
                                <p className="text-xs text-blue-700">
                                  💰 Payment secured in escrow - will be released to seller after delivery confirmation
                                </p>
                              </div>
                            )}

                            {/* Job Milestone Management */}
                            {isJobOrder && (
                              <div className="mt-4">
                                <ClientMilestoneReview 
                                  order={order}
                                  onUpdate={loadData}
                                />
                              </div>
                            )}
                          </div>
                          <div className="text-right ml-4">
                            <p className="text-2xl font-bold text-blue-600">
                              {formatPriceCents(order.total_amount_cents || 0, order)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              Qty: {order.quantity || 1}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        {!isJobOrder && (
                          <div className="flex gap-2 flex-wrap">
                            <Button
                              onClick={() => {
                                setSelectedOrder(order);
                                setShowDetailsModal(true);
                              }}
                              size="sm"
                              variant="outline"
                            >
                              <Package className="w-4 h-4 mr-2" />
                              View Details
                            </Button>

                            {canConfirmDelivery && (
                              <Button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setShowDeliveryModal(true);
                                }}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Confirm Delivery
                              </Button>
                            )}

                            {canRequestRefund && (
                              <Button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setShowRefundModal(true);
                                }}
                                size="sm"
                                variant="destructive"
                              >
                                Request Refund
                              </Button>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  Showing {((currentPage - 1) * 10) + 1} - {Math.min(currentPage * 10, allFilteredOrders.length)} of {allFilteredOrders.length} orders
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={!hasPrevPage}
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" /> Previous
                  </Button>
                  <span className="px-3 text-sm text-slate-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={!hasNextPage}
                  >
                    Next <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Order Details</DialogTitle>
              <DialogDescription>Order #{selectedOrder.order_number}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <h4 className="font-bold text-slate-900 mb-2">{selectedOrder.item_name}</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-slate-600">Seller</p>
                    <p className="font-semibold">{selectedOrder.seller_name}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Status</p>
                    {getStatusBadge(selectedOrder.status)}
                  </div>
                  <div>
                    <p className="text-slate-600">Order Date</p>
                    <p className="font-semibold">
                      {format(new Date(selectedOrder.created_date), 'PPP')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-600">Total</p>
                    <p className="font-bold text-blue-600">
                      {formatPriceCents(selectedOrder.total_amount_cents || 0, selectedOrder)}
                    </p>
                  </div>
                </div>
              </div>

              {selectedOrder.shipping_address && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm font-semibold text-blue-900 mb-1">Shipping Address</p>
                  <p className="text-sm text-blue-700">{selectedOrder.shipping_address}</p>
                </div>
              )}

              {selectedOrder.refund_status === 'requested' && (
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-sm font-semibold text-amber-900 mb-1">Refund Requested</p>
                  <p className="text-sm text-amber-700">{selectedOrder.refund_reason}</p>
                  <p className="text-xs text-amber-600 mt-2">Status: Under Review</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Secure Delivery Confirmation Modal */}
      {selectedOrder && showDeliveryModal && (
        <DeliveryCodeVerifier
          order={selectedOrder}
          isOpen={showDeliveryModal}
          onClose={() => {
            setShowDeliveryModal(false);
            setSelectedOrder(null);
          }}
          onSuccess={handleDeliverySuccess}
          currentUser={currentUser}
        />
      )}

      {/* Refund Request Modal */}
      {selectedOrder && (
        <Dialog open={showRefundModal} onOpenChange={setShowRefundModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Refund</DialogTitle>
              <DialogDescription>
                Please explain why you want a refund for this order
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="p-4 bg-slate-50 rounded-lg mb-4">
                <p className="text-sm text-slate-900 mb-1">
                  <strong>Order:</strong> {selectedOrder.item_name}
                </p>
                <p className="text-sm text-slate-600">
                  Amount: {formatPriceCents(selectedOrder.total_amount_cents || 0, selectedOrder)}
                </p>
              </div>
              <Label htmlFor="refund-reason-textarea">Refund Reason *</Label>
              <Textarea
                id="refund-reason-textarea"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Explain why you need a refund..."
                rows={4}
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowRefundModal(false);
                  setRefundReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRequestRefund}
                disabled={isProcessing}
                variant="destructive"
              >
                {isProcessing ? "Submitting..." : "Request Refund"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}