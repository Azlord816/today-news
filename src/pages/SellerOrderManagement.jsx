import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import {
  Package, ShoppingBag, Clock, CheckCircle, Truck, Filter, Search, RefreshCw,
  AlertTriangle, DollarSign, Eye, Edit, Upload, Copy, Check, Send, QrCode, Printer,
  ChevronLeft, ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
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
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import { usePagination } from "@/components/shared/PaginatedList";

export default function SellerOrderManagement() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [shippingData, setShippingData] = useState({
    tracking_number: "",
    shipping_carrier: "",
    estimated_delivery_date: "",
    delivery_notes: "",
    packing_photos: []
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  // Add QR modal state
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedOrderForQR, setSelectedOrderForQR] = useState(null);

  // Refund review modal state
  const [showRefundReviewModal, setShowRefundReviewModal] = useState(false);
  const [selectedRefundOrder, setSelectedRefundOrder] = useState(null);
  const [sellerRefundNote, setSellerRefundNote] = useState("");

  const allFilteredOrders = React.useMemo(() => {
    return orders.filter(o => {
      const matchesSearch = !searchTerm ||
        o.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.buyer_name?.toLowerCase().includes(searchTerm.toLowerCase());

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

      // Check if user is a seller
      if (user.user_type !== 'seller' && user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Only sellers can access order management",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const allOrders = await base44.entities.Order.list();

      // Filter orders where current user is the seller
      const sellerOrders = user.role === 'admin'
        ? allOrders
        : allOrders.filter(o => o.seller_email === user.email);

      sellerOrders.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));

      setOrders(sellerOrders);
    } catch (error) {
      console.error("Error loading orders:", error);
      toast({
        title: "Error",
        description: "Failed to load orders",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const generateDeliveryCode = () => {
    // Generate a random 6-character alphanumeric code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude similar looking chars
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleUpdateStatus = async (order, newStatus) => {
    setIsProcessing(true);
    try {
      const updateData = { status: newStatus };

      // If marking as preparing, auto-generate delivery code
      if (newStatus === 'preparing' && !order.delivery_code) {
        updateData.delivery_code = generateDeliveryCode();
        updateData.delivery_code_generated_at = new Date().toISOString();
      }

      await base44.entities.Order.update(order.id, updateData);

      // Send notification to buyer
      // Pass the updated order object to include any new fields like delivery_code
      await sendStatusUpdateNotification({ ...order, ...updateData }, newStatus);

      toast({
        title: "Status Updated",
        description: `Order marked as ${newStatus.replace('_', ' ')}`,
      });

      await loadData();
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update order status",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleMarkShipped = async () => {
    if (!shippingData.tracking_number || !shippingData.shipping_carrier) {
      toast({
        title: "Missing Information",
        description: "Please provide tracking number and carrier",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updateData = {
        status: 'shipped',
        tracking_number: shippingData.tracking_number,
        shipping_carrier: shippingData.shipping_carrier,
        shipped_at: new Date().toISOString(),
        delivery_notes: shippingData.delivery_notes || ""
      };

      if (shippingData.estimated_delivery_date) {
        updateData.estimated_delivery_date = shippingData.estimated_delivery_date;
      }

      if (shippingData.packing_photos.length > 0) {
        updateData.packing_photos = shippingData.packing_photos;
      }

      await base44.entities.Order.update(selectedOrder.id, updateData);

      // Send shipping notification to buyer
      // Pass the updated order object to include any new fields like delivery_code
      await sendShippingNotification({ ...selectedOrder, ...updateData }, updateData);

      toast({
        title: "Order Shipped! 📦",
        description: "Customer has been notified with tracking info",
      });

      setShowShippingModal(false);
      setShippingData({
        tracking_number: "",
        shipping_carrier: "",
        estimated_delivery_date: "",
        delivery_notes: "",
        packing_photos: []
      });
      await loadData();
    } catch (error) {
      console.error("Error marking shipped:", error);
      toast({
        title: "Error",
        description: "Failed to update shipping info",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleUploadPackingPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setShippingData({
        ...shippingData,
        packing_photos: [...shippingData.packing_photos, file_url]
      });
      toast({
        title: "Photo Uploaded",
        description: "Packing photo added successfully",
      });
    } catch (error) {
      console.error("Error uploading photo:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload photo",
        variant: "destructive"
      });
    }
  };

  const copyDeliveryCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast({
      title: "Copied!",
      description: "Delivery code copied to clipboard",
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sendStatusUpdateNotification = async (order, newStatus) => {
    try {
      // Check if buyer exists in the system
      const users = await base44.entities.User.list();
      const buyer = users.find(u => u.email === order.buyer_email);

      if (!buyer) {
        console.log("Buyer not found in system, skipping email notification and in-app notification.");
        return;
      }

      const subject = `Order Update - #${order.order_number || order.id.substring(0, 12)}`;
      const statusMessages = {
        paid: "Your payment has been confirmed",
        preparing: "Your order is being prepared",
        shipped: "Your order has been shipped",
        delivered: "Your order has been delivered",
      };

      const body = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #4f46e5;">Order Status Update</h2>
          <p>Hi ${order.buyer_name},</p>
          <p><strong>${statusMessages[newStatus]}</strong></p>
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Order Number:</strong> #${order.order_number || order.id.substring(0, 12)}</p>
            <p><strong>Item:</strong> ${order.item_name}</p>
            <p><strong>Status:</strong> ${newStatus.replace('_', ' ').toUpperCase()}</p>
          </div>
          ${newStatus === 'preparing' && order.delivery_code ? `
            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="font-weight: bold; color: #92400e;">Delivery Code:</p>
              <p style="font-size: 24px; font-weight: bold; color: #92400e; letter-spacing: 2px;">${order.delivery_code}</p>
              <p style="font-size: 12px; color: #78350f;">You'll need this code to confirm delivery</p>
            </div>
          ` : ''}
        </div>
      `;

      await base44.integrations.Core.SendEmail({
        from_name: "TodayNews Marketplace",
        to: order.buyer_email,
        subject: subject,
        body: body
      });

      // Also create in-app notification
      const notifications = buyer.notifications || [];
      notifications.unshift({
        id: Date.now().toString(),
        type: "order_update",
        title: "Order Status Update",
        message: `${statusMessages[newStatus]} - Order #${order.order_number || order.id.substring(0, 12)}`,
        link: "/OrderManagement",
        created_at: new Date().toISOString(),
        read: false,
        metadata: {
          order_id: order.id,
          status: newStatus,
          delivery_code: order.delivery_code
        }
      });

      await base44.entities.User.update(buyer.id, {
        notifications: notifications.slice(0, 50)
      });
    } catch (error) {
      console.error("Error sending notification:", error);
      // Don't throw error, just log it so order update can continue
    }
  };

  const handleSellerApproveRefund = async () => {
    if (!selectedRefundOrder) return;
    setIsProcessing(true);
    
    try {
      // Find the refund record
      const refunds = await base44.entities.Refund.list();
      const refund = refunds.find(r => r.order_id === selectedRefundOrder.id && r.status === 'requested');
      
      if (refund) {
        await base44.entities.Refund.update(refund.id, {
          status: 'seller_approved',
          seller_note: sellerRefundNote,
          seller_reviewed_at: new Date().toISOString()
        });
      }
      
      await base44.entities.Order.update(selectedRefundOrder.id, {
        refund_status: 'seller_approved'
      });

      // Notify buyer
      try {
        const users = await base44.entities.User.filter({ email: selectedRefundOrder.buyer_email });
        if (users && users.length > 0) {
          const buyer = users[0];
          const notifications = buyer.notifications || [];
          notifications.unshift({
            id: `refund-seller-approved-${Date.now()}`,
            type: "refund_update",
            title: "Refund Approved by Seller",
            message: `Your refund request for "${selectedRefundOrder.item_name}" has been approved by the seller and is now pending admin confirmation.`,
            link: "/OrderManagement",
            created_at: new Date().toISOString(),
            read: false,
            metadata: { order_id: selectedRefundOrder.id }
          });
          await base44.entities.User.update(buyer.id, { notifications: notifications.slice(0, 50) });
        }
      } catch (e) { console.log("Notify error:", e); }

      toast({
        title: "Refund Approved",
        description: "The refund is now pending admin confirmation"
      });

      setShowRefundReviewModal(false);
      setSelectedRefundOrder(null);
      setSellerRefundNote("");
      await loadData();
    } catch (error) {
      console.error("Error approving refund:", error);
      toast({ title: "Error", description: "Failed to approve refund", variant: "destructive" });
    }
    setIsProcessing(false);
  };

  const handleSellerRejectRefund = async () => {
    if (!selectedRefundOrder) return;
    if (!sellerRefundNote.trim()) {
      toast({ title: "Note Required", description: "Please provide a reason for rejection", variant: "destructive" });
      return;
    }
    setIsProcessing(true);
    
    try {
      const refunds = await base44.entities.Refund.list();
      const refund = refunds.find(r => r.order_id === selectedRefundOrder.id && r.status === 'requested');
      
      if (refund) {
        await base44.entities.Refund.update(refund.id, {
          status: 'seller_rejected',
          seller_note: sellerRefundNote,
          seller_reviewed_at: new Date().toISOString()
        });
      }
      
      await base44.entities.Order.update(selectedRefundOrder.id, {
        refund_status: 'seller_rejected'
      });

      // Notify buyer
      try {
        const users = await base44.entities.User.filter({ email: selectedRefundOrder.buyer_email });
        if (users && users.length > 0) {
          const buyer = users[0];
          const notifications = buyer.notifications || [];
          notifications.unshift({
            id: `refund-seller-rejected-${Date.now()}`,
            type: "refund_update",
            title: "Refund Request Declined",
            message: `Your refund request for "${selectedRefundOrder.item_name}" was declined by the seller. Reason: ${sellerRefundNote}`,
            link: "/OrderManagement",
            created_at: new Date().toISOString(),
            read: false,
            metadata: { order_id: selectedRefundOrder.id }
          });
          await base44.entities.User.update(buyer.id, { notifications: notifications.slice(0, 50) });
        }
      } catch (e) { console.log("Notify error:", e); }

      toast({
        title: "Refund Rejected",
        description: "The buyer has been notified"
      });

      setShowRefundReviewModal(false);
      setSelectedRefundOrder(null);
      setSellerRefundNote("");
      await loadData();
    } catch (error) {
      console.error("Error rejecting refund:", error);
      toast({ title: "Error", description: "Failed to reject refund", variant: "destructive" });
    }
    setIsProcessing(false);
  };

  const sendShippingNotification = async (order, shippingInfo) => {
    try {
      // Check if buyer exists in the system
      const users = await base44.entities.User.list();
      const buyer = users.find(u => u.email === order.buyer_email);

      if (!buyer) {
        console.log("Buyer not found in system, skipping email notification and in-app notification.");
        return;
      }

      const subject = `Your Order Has Shipped! 📦 - #${order.order_number || order.id.substring(0, 12)}`;

      const body = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0;">📦 Your Order is On Its Way!</h1>
          </div>

          <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <p>Hi ${order.buyer_name},</p>
            <p>Great news! Your order has been shipped and is on its way to you.</p>

            <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
              <h3 style="margin: 0 0 15px 0; color: #1e293b;">Tracking Information</h3>
              <p><strong>Tracking Number:</strong> <span style="font-family: monospace; font-size: 16px;">${shippingInfo.tracking_number}</span></p>
              <p><strong>Carrier:</strong> ${shippingInfo.shipping_carrier}</p>
              ${shippingInfo.estimated_delivery_date ? `<p><strong>Estimated Delivery:</strong> ${format(new Date(shippingInfo.estimated_delivery_date), 'PPP')}</p>` : ''}
            </div>

            ${order.delivery_code ? `
              <div style="background: #fef3c7; padding: 20px; border-radius: 12px; margin: 20px 0;">
                <h3 style="margin: 0 0 10px 0; color: #92400e;">🔑 Delivery Confirmation Code</h3>
                <p style="font-size: 32px; font-weight: bold; color: #92400e; letter-spacing: 3px; text-align: center; margin: 15px 0;">${order.delivery_code}</p>
                <p style="font-size: 14px; color: #78350f; text-align: center;">Show this code to the delivery person to confirm receipt</p>
              </div>
            ` : ''}

            ${shippingInfo.delivery_notes ? `
              <div style="background: #e0e7ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; color: #3730a3;"><strong>Delivery Notes:</strong> ${shippingInfo.delivery_notes}</p>
              </div>
            ` : ''}

            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #64748b; font-size: 14px;">Order Number: #${order.order_number || order.id.substring(0, 12)}</p>
              <p style="margin: 5px 0 0 0; color: #64748b; font-size: 14px;">Item: ${order.item_name}</p>
            </div>
          </div>
        </div>
      `;

      await base44.integrations.Core.SendEmail({
        from_name: "TodayNews Marketplace",
        to: order.buyer_email,
        subject: subject,
        body: body
      });

      // Create in-app notification
      const notifications = buyer.notifications || [];
      notifications.unshift({
        id: Date.now().toString(),
        type: "order_shipped",
        title: "Your Order Has Shipped!",
        message: `Your order for ${order.item_name} is on its way. Tracking: ${shippingInfo.tracking_number}`,
        link: "/OrderManagement",
        created_at: new Date().toISOString(),
        read: false,
        metadata: {
          order_id: order.id,
          tracking_number: shippingInfo.tracking_number
        }
      });

      await base44.entities.User.update(buyer.id, {
        notifications: notifications.slice(0, 50)
      });
    } catch (error) {
      console.error("Error sending shipping notification:", error);
      // Don't throw error, just log it so order update can continue
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading seller orders...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || (currentUser.user_type !== 'seller' && currentUser.role !== 'admin')) {
    return null;
  }

  const stats = {
    total: orders.length,
    paid: orders.filter(o => o.status === 'paid').length,
    preparing: orders.filter(o => o.status === 'preparing').length,
    shipped: orders.filter(o => o.status === 'shipped').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    pendingRelease: orders.filter(o => o.escrow_status === 'release_pending').length
  };

  // Group revenue by currency
  const revenueOrders = orders.filter(o => o.status !== 'cancelled' && o.status !== 'refunded');
  const pendingOrders = orders.filter(o => o.escrow_status === 'held' || o.escrow_status === 'release_pending');
  
  // Calculate totals per currency
  const revenueByCurrency = {};
  revenueOrders.forEach(o => {
    const curr = o.currency || 'USD';
    if (!revenueByCurrency[curr]) revenueByCurrency[curr] = 0;
    revenueByCurrency[curr] += (o.seller_payout_cents || 0);
  });

  const pendingByCurrency = {};
  pendingOrders.forEach(o => {
    const curr = o.currency || 'USD';
    if (!pendingByCurrency[curr]) pendingByCurrency[curr] = 0;
    pendingByCurrency[curr] += (o.seller_payout_cents || 0);
  });

  const getStatusBadge = (status) => {
    const statusConfig = {
      created: { color: "bg-slate-100 text-slate-700", label: "Created" },
      paid: { color: "bg-blue-100 text-blue-700", label: "Paid" },
      preparing: { color: "bg-amber-100 text-amber-700", label: "Preparing" },
      shipped: { color: "bg-purple-100 text-purple-700", label: "Shipped" },
      delivered: { color: "bg-green-100 text-green-700", label: "Delivered" },
      completed: { color: "bg-emerald-100 text-emerald-700", label: "Completed" },
      refunded: { color: "bg-red-100 text-red-700", label: "Refunded" },
      cancelled: { color: "bg-red-100 text-red-700", label: "Cancelled" }
    };
    return <Badge className={statusConfig[status]?.color}>{statusConfig[status]?.label || status}</Badge>;
  };

  const getEscrowBadge = (escrowStatus) => {
    const configs = {
      none: null,
      held: { color: "bg-amber-100 text-amber-700", label: "💰 In Escrow" },
      release_pending: { color: "bg-blue-100 text-blue-700", label: "⏳ Release Pending" },
      released: { color: "bg-green-100 text-green-700", label: "✅ Payment Released" },
      refunded: { color: "bg-red-100 text-red-700", label: "Refunded" }
    };
    const config = configs[escrowStatus];
    return config ? <Badge className={config.color}>{config.label}</Badge> : null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Package className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Order Management
                </h1>
                <p className="text-slate-600 mt-1">Manage your sales and shipments</p>
              </div>
            </div>

            <Button onClick={loadData} variant="outline" className="border-2">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
            {[
              { label: "Total Orders", value: stats.total, color: "from-slate-500 to-slate-600", icon: ShoppingBag },
              { label: "New Orders", value: stats.paid, color: "from-blue-500 to-cyan-600", icon: Clock },
              { label: "Preparing", value: stats.preparing, color: "from-amber-500 to-orange-600", icon: Package },
              { label: "Shipped", value: stats.shipped, color: "from-purple-500 to-pink-600", icon: Truck },
              { label: "Delivered", value: stats.delivered, color: "from-green-500 to-emerald-600", icon: CheckCircle },
              { label: "Pending Release", value: stats.pendingRelease, color: "from-indigo-500 to-purple-600", icon: DollarSign }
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

          {/* Revenue Stats */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90 mb-1">Total Revenue (After Fees)</p>
                    <div className="space-y-1">
                      {Object.entries(revenueByCurrency).length > 0 ? (
                        Object.entries(revenueByCurrency).map(([curr, cents]) => (
                          <p key={curr} className="text-2xl font-bold">{formatPriceCents(cents, { currency: curr })}</p>
                        ))
                      ) : (
                        <p className="text-3xl font-bold">$0.00</p>
                      )}
                    </div>
                  </div>
                  <DollarSign className="w-12 h-12 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90 mb-1">Pending Payout (In Escrow)</p>
                    <div className="space-y-1">
                      {Object.entries(pendingByCurrency).length > 0 ? (
                        Object.entries(pendingByCurrency).map(([curr, cents]) => (
                          <p key={curr} className="text-2xl font-bold">{formatPriceCents(cents, { currency: curr })}</p>
                        ))
                      ) : (
                        <p className="text-3xl font-bold">$0.00</p>
                      )}
                    </div>
                  </div>
                  <Clock className="w-12 h-12 opacity-20" />
                </div>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        {/* Orders Table */}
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
                  <SelectItem value="paid">Paid (New)</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 font-medium mb-2">No orders found</p>
                <p className="text-sm text-slate-500">
                  {searchTerm || statusFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Orders from buyers will appear here'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const escrowBadge = getEscrowBadge(order.escrow_status);
                  const canMarkPreparing = order.status === 'paid';
                  const canMarkShipped = order.status === 'preparing';

                  return (
                    <Card key={order.id} className="border-2 hover:border-purple-200 transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <h3 className="font-bold text-lg text-slate-900">
                                Order #{order.order_number || order.id.substring(0, 12)}
                              </h3>
                              {getStatusBadge(order.status)}
                              {escrowBadge}
                            </div>
                            <p className="font-semibold text-slate-900 mb-1">{order.item_name}</p>
                            <p className="text-sm text-slate-600">
                              Customer: {order.buyer_name || order.buyer_email}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              Ordered: {format(new Date(order.created_date), 'PPP p')}
                            </p>

                            {/* Delivery Code Display */}
                            {order.delivery_code && (
                              <div className="mt-3 p-3 bg-amber-50 rounded-lg border-2 border-amber-200">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-xs text-amber-700 font-semibold mb-1">Delivery Code</p>
                                    <p className="font-mono font-bold text-xl text-amber-900 tracking-wider">
                                      {order.delivery_code}
                                    </p>
                                  </div>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => copyDeliveryCode(order.delivery_code)}
                                    className="border-amber-300"
                                  >
                                    {copiedCode === order.delivery_code ? (
                                      <Check className="w-4 h-4 text-green-600" />
                                    ) : (
                                      <Copy className="w-4 h-4" />
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}

                            {/* Shipping Info Display */}
                            {order.tracking_number && (
                              <div className="mt-3 p-3 bg-purple-50 rounded-lg border-2 border-purple-200">
                                <p className="text-xs text-purple-700 font-semibold mb-1">Tracking Info</p>
                                <p className="font-mono font-semibold text-purple-900">{order.tracking_number}</p>
                                {order.shipping_carrier && (
                                  <p className="text-xs text-purple-600 mt-1">Carrier: {order.shipping_carrier}</p>
                                )}
                              </div>
                            )}

                            {/* Shipping Address */}
                            {order.shipping_address && (
                              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-blue-700 font-semibold mb-1">Shipping Address</p>
                                <p className="text-sm text-blue-900">{order.shipping_address}</p>
                              </div>
                            )}
                          </div>

                          <div className="text-right ml-4">
                            <p className="text-2xl font-bold text-purple-600">
                              {formatPriceCents(order.seller_payout_cents || 0, order)}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">Your Payout</p>
                            <p className="text-xs text-slate-400 mt-1">
                              Qty: {order.quantity || 1}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            onClick={() => {
                              setSelectedOrder(order);
                              setShowDetailsModal(true);
                            }}
                            size="sm"
                            variant="outline"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            Details
                          </Button>

                          {canMarkPreparing && (
                            <Button
                              onClick={() => handleUpdateStatus(order, 'preparing')}
                              size="sm"
                              className="bg-amber-600 hover:bg-amber-700"
                              disabled={isProcessing}
                            >
                              <Package className="w-4 h-4 mr-2" />
                              Mark Preparing
                            </Button>
                          )}

                          {canMarkShipped && (
                            <Button
                              onClick={() => {
                                setSelectedOrder(order);
                                setShowShippingModal(true);
                              }}
                              size="sm"
                              className="bg-purple-600 hover:bg-purple-700"
                            >
                              <Truck className="w-4 h-4 mr-2" />
                              Mark Shipped
                            </Button>
                          )}

                          {order.status === 'shipped' && (
                            <Badge className="bg-blue-100 text-blue-700">
                              Waiting for Delivery Confirmation
                            </Badge>
                          )}

                          {order.escrow_status === 'release_pending' && (
                            <Badge className="bg-green-100 text-green-700">
                              💰 Payment Release Pending
                            </Badge>
                          )}

                          {order.refund_status === 'requested' && (
                            <Button
                              onClick={() => {
                                setSelectedRefundOrder(order);
                                setShowRefundReviewModal(true);
                              }}
                              size="sm"
                              variant="destructive"
                            >
                              <AlertTriangle className="w-4 h-4 mr-2" />
                              Review Refund Request
                            </Button>
                          )}

                          {order.refund_status === 'seller_approved' && (
                            <Badge className="bg-blue-100 text-blue-700">
                              Refund Pending Admin
                            </Badge>
                          )}

                          {/* Show QR Code button for orders with delivery code */}
                          {order.delivery_code && !order.delivery_confirmed_at && (
                            <Button
                              onClick={() => {
                                setSelectedOrderForQR(order);
                                setShowQRModal(true);
                              }}
                              size="sm"
                              className="bg-amber-600 hover:bg-amber-700"
                            >
                              <QrCode className="w-4 h-4 mr-2" />
                              Show QR Code
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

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
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Customer</p>
                  <p className="font-semibold text-slate-900">{selectedOrder.buyer_name}</p>
                  <p className="text-xs text-slate-600">{selectedOrder.buyer_email}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Order Total</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {formatPriceCents(selectedOrder.total_amount_cents || 0, selectedOrder)}
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-xs text-green-700 mb-1">Your Payout (After 5% Fee)</p>
                  <p className="text-xl font-bold text-green-600">
                    {formatPriceCents(selectedOrder.seller_payout_cents || 0, selectedOrder)}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Platform Fee</p>
                  <p className="font-semibold text-slate-900">
                    {formatPriceCents(selectedOrder.platform_fee_cents || 0, selectedOrder)}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm font-semibold text-blue-900 mb-2">Item Details</p>
                <p className="text-sm text-blue-700">{selectedOrder.item_name}</p>
                <p className="text-xs text-blue-600 mt-1">Quantity: {selectedOrder.quantity || 1}</p>
              </div>

              {selectedOrder.shipping_address && (
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm font-semibold text-purple-900 mb-1">Shipping Address</p>
                  <p className="text-sm text-purple-700">{selectedOrder.shipping_address}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Mark Shipped Modal */}
      {selectedOrder && (
        <Dialog open={showShippingModal} onOpenChange={setShowShippingModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Mark Order as Shipped</DialogTitle>
              <DialogDescription>
                Add tracking information for the customer
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 rounded-lg mb-4">
                <p className="text-sm text-blue-900 mb-1">
                  <strong>Order:</strong> {selectedOrder.item_name}
                </p>
                <p className="text-xs text-blue-700">
                  Customer: {selectedOrder.buyer_name}
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tracking">Tracking Number *</Label>
                  <Input
                    id="tracking"
                    value={shippingData.tracking_number}
                    onChange={(e) => setShippingData({...shippingData, tracking_number: e.target.value})}
                    placeholder="e.g., 1Z999AA10123456784"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="carrier">Shipping Carrier *</Label>
                  <Select
                    value={shippingData.shipping_carrier}
                    onValueChange={(value) => setShippingData({...shippingData, shipping_carrier: value})}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Select carrier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UPS">UPS</SelectItem>
                      <SelectItem value="FedEx">FedEx</SelectItem>
                      <SelectItem value="USPS">USPS</SelectItem>
                      <SelectItem value="DHL">DHL</SelectItem>
                      <SelectItem value="GHN">Giao Hàng Nhanh (GHN)</SelectItem>
                      <SelectItem value="VNPost">VNPost</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="delivery-date">Estimated Delivery Date (Optional)</Label>
                <Input
                  id="delivery-date"
                  type="date"
                  value={shippingData.estimated_delivery_date}
                  onChange={(e) => setShippingData({...shippingData, estimated_delivery_date: e.target.value})}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="notes">Delivery Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={shippingData.delivery_notes}
                  onChange={(e) => setShippingData({...shippingData, delivery_notes: e.target.value})}
                  placeholder="Any special instructions for the customer..."
                  rows={3}
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Packing Photos (Optional)</Label>
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('photo-upload').click()}
                    className="w-full"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Packing Photo
                  </Button>
                  <input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPackingPhoto}
                    className="hidden"
                  />
                </div>
                {shippingData.packing_photos.length > 0 && (
                  <div className="mt-2 flex gap-2 flex-wrap">
                    {shippingData.packing_photos.map((url, idx) => (
                      <img key={idx} src={url} alt="Packing" className="w-20 h-20 object-cover rounded-lg" />
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowShippingModal(false);
                  setShippingData({
                    tracking_number: "",
                    shipping_carrier: "",
                    estimated_delivery_date: "",
                    delivery_notes: "",
                    packing_photos: []
                  });
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleMarkShipped}
                disabled={isProcessing || !shippingData.tracking_number || !shippingData.shipping_carrier}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isProcessing ? "Processing..." : "Mark as Shipped"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Seller Refund Review Modal */}
      {showRefundReviewModal && selectedRefundOrder && (
        <Dialog open={showRefundReviewModal} onOpenChange={setShowRefundReviewModal}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Review Refund Request
              </DialogTitle>
              <DialogDescription>
                The buyer has requested a refund for this order
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm font-semibold text-slate-900 mb-2">{selectedRefundOrder.item_name}</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-slate-500">Order:</span>
                    <span className="ml-2 font-medium">#{selectedRefundOrder.order_number || selectedRefundOrder.id.substring(0, 12)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Amount:</span>
                    <span className="ml-2 font-bold text-red-600">{formatPriceCents(selectedRefundOrder.total_amount_cents, selectedRefundOrder)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Buyer:</span>
                    <span className="ml-2 font-medium">{selectedRefundOrder.buyer_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Status:</span>
                    <Badge className="ml-2" variant="outline">{selectedRefundOrder.status}</Badge>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm font-semibold text-amber-900 mb-1">Buyer's Reason:</p>
                <p className="text-sm text-amber-800">{selectedRefundOrder.refund_reason || "No reason provided"}</p>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-blue-800">
                  <strong>Note:</strong> Refunds are only available before goods/services are delivered. If you approve, the request will be sent to admin for final confirmation.
                </p>
              </div>

              <div>
                <Label>Your Note (required for rejection)</Label>
                <Textarea
                  value={sellerRefundNote}
                  onChange={(e) => setSellerRefundNote(e.target.value)}
                  placeholder="Add a note about your decision..."
                  className="mt-2"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowRefundReviewModal(false);
                  setSelectedRefundOrder(null);
                  setSellerRefundNote("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSellerRejectRefund}
                disabled={isProcessing}
                variant="destructive"
              >
                Reject Refund
              </Button>
              <Button
                onClick={handleSellerApproveRefund}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                Approve Refund
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* QR Code Modal for Sellers */}
      {showQRModal && selectedOrderForQR && selectedOrderForQR.delivery_code && (
        <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-amber-600" />
                Delivery QR Code
              </DialogTitle>
              <DialogDescription>
                Show this to the delivery person or print it for easy verification
              </DialogDescription>
            </DialogHeader>

            <div className="py-6">
              <div className="bg-white p-8 rounded-2xl border-4 border-amber-200 flex flex-col items-center">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(selectedOrderForQR.delivery_code)}`}
                  alt="Delivery QR Code"
                  className="w-64 h-64"
                />
                <div className="mt-4 text-center">
                  <p className="text-xs text-slate-600 mb-1">Verification Code</p>
                  <code className="text-2xl font-bold text-amber-900">
                    {selectedOrderForQR.delivery_code}
                  </code>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-900">
                    <strong>Order:</strong> {selectedOrderForQR.item_name}
                  </p>
                  <p className="text-xs text-blue-700 mt-1">
                    <strong>Customer:</strong> {selectedOrderForQR.buyer_name}
                  </p>
                </div>

                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-xs text-green-900">
                    💡 <strong>Instructions:</strong> Give this QR code to your delivery person.
                    The buyer can scan it or enter the code manually to confirm delivery.
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowQRModal(false);
                  setSelectedOrderForQR(null);
                }}
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(selectedOrderForQR.delivery_code);
                  toast({
                    title: "Copied!",
                    description: "Delivery code copied to clipboard"
                  });
                }}
                variant="outline"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Code
              </Button>
              <Button
                onClick={() => {
                  const printWindow = window.open('', '_blank');
                  printWindow.document.write(`
                    <html>
                      <head>
                        <title>Delivery QR Code</title>
                        <style>
                          body {
                            font-family: Arial, sans-serif;
                            display: flex;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            margin: 0;
                            background: #f8fafc;
                          }
                          .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 16px;
                            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                          }
                          h2 { color: #1e293b; margin-bottom: 10px; }
                          .code {
                            font-size: 36px;
                            font-weight: bold;
                            color: #d97706;
                            margin: 20px 0;
                            padding: 20px;
                            background: #fef3c7;
                            border-radius: 12px;
                          }
                          .customer-info {
                            background: #eff6ff;
                            padding: 15px;
                            border-radius: 8px;
                            margin-top: 20px;
                          }
                          @media print { body { background: white; } }
                        </style>
                      </head>
                      <body>
                        <div class="container">
                          <h2>📦 Delivery Verification</h2>
                          <p><strong>Order #${selectedOrderForQR.order_number || selectedOrderForQR.id.substring(0, 12)}</strong></p>
                          <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(selectedOrderForQR.delivery_code)}" alt="QR Code" style="margin: 20px auto; display: block;" />
                          <div class="code">${selectedOrderForQR.delivery_code}</div>
                          <div class="customer-info">
                            <p><strong>Item:</strong> ${selectedOrderForQR.item_name}</p>
                            <p><strong>Customer:</strong> ${selectedOrderForQR.buyer_name}</p>
                            <p><strong>Address:</strong> ${selectedOrderForQR.shipping_address || 'N/A'}</p>
                          </div>
                          <p style="color: #64748b; margin-top: 20px; font-size: 14px;">
                            Show this QR code to the buyer for delivery confirmation
                          </p>
                        </div>
                        <script>
                          window.onload = function() {
                            setTimeout(() => window.print(), 500);
                          };
                        </script>
                      </body>
                    </html>
                  `);
                  printWindow.document.close();
                }}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}