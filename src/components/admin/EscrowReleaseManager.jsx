import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  DollarSign, Clock, CheckCircle, AlertTriangle, Package, 
  Calendar, RefreshCw, Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function EscrowReleaseManager() {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const allOrders = await base44.entities.Order.list();
      
      // Filter orders with escrow held or release pending
      const escrowOrders = allOrders.filter(o => 
        o.escrow_status === 'held' || o.escrow_status === 'release_pending'
      );

      // Sort by auto_release_at date
      escrowOrders.sort((a, b) => {
        const dateA = a.auto_release_at ? new Date(a.auto_release_at) : new Date('2099-12-31');
        const dateB = b.auto_release_at ? new Date(b.auto_release_at) : new Date('2099-12-31');
        return dateA - dateB;
      });

      setOrders(escrowOrders);
    } catch (error) {
      console.error("Error loading orders:", error);
      toast({
        title: "Error",
        description: "Failed to load escrow orders",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const releaseEscrow = async (order) => {
    setIsProcessing(true);
    try {
      // Update order status
      await base44.entities.Order.update(order.id, {
        escrow_status: 'released',
        released_at: new Date().toISOString(),
        release_approved_by: 'admin',
        release_approved_at: new Date().toISOString()
      });

      // Create ledger entries
      await base44.entities.LedgerEntry.create({
        account_type: 'platform_escrow',
        account_owner_email: 'system',
        order_id: order.id,
        amount_cents: -(order.escrow_amount_cents || 0),
        currency: order.currency || 'USD',
        entry_type: 'escrow_out',
        description: `Escrow release for order ${order.order_number}`,
        status: 'completed'
      });

      await base44.entities.LedgerEntry.create({
        account_type: 'seller',
        account_owner_email: order.seller_email,
        order_id: order.id,
        amount_cents: order.seller_payout_cents || 0,
        currency: order.currency || 'USD',
        entry_type: 'seller_payout',
        description: `Payout for order ${order.order_number}`,
        status: 'completed'
      });

      // Send notification to seller
      try {
        const users = await base44.entities.User.list();
        const seller = users.find(u => u.email === order.seller_email);
        
        if (seller) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Marketplace",
            to: order.seller_email,
            subject: `💰 Payment Released - Order #${order.order_number}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #10b981;">💰 Payment Released!</h2>
                <p>Great news! Your payment has been released from escrow.</p>
                <div style="background: #f0fdf4; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <h3 style="margin: 0 0 10px 0;">Order #${order.order_number}</h3>
                  <p><strong>Item:</strong> ${order.item_name}</p>
                  <p><strong>Amount:</strong> $${((order.seller_payout_cents || 0) / 100).toFixed(2)}</p>
                </div>
                <p style="color: #059669;">The funds have been credited to your account.</p>
              </div>
            `
          });

          const notifications = seller.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "payment_released",
            title: "Payment Released!",
            message: `$${((order.seller_payout_cents || 0) / 100).toFixed(2)} released for order #${order.order_number}`,
            link: "/SalesManagementDashboard",
            created_at: new Date().toISOString(),
            read: false,
            metadata: { order_id: order.id }
          });

          await base44.entities.User.update(seller.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (notifError) {
        console.error("Error sending notification:", notifError);
      }

      toast({
        title: "Escrow Released ✅",
        description: `$${((order.seller_payout_cents || 0) / 100).toFixed(2)} released to ${order.seller_name}`
      });

      setShowConfirmModal(false);
      setSelectedOrder(null);
      await loadOrders();

    } catch (error) {
      console.error("Error releasing escrow:", error);
      toast({
        title: "Error",
        description: "Failed to release escrow",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const autoReleaseOverdueOrders = async () => {
    setIsProcessing(true);
    try {
      const now = new Date();
      const overdueOrders = orders.filter(o => 
        o.auto_release_at && 
        new Date(o.auto_release_at) <= now &&
        o.escrow_status === 'held'
      );

      if (overdueOrders.length === 0) {
        toast({
          title: "No Overdue Orders",
          description: "All orders are within their escrow period"
        });
        setIsProcessing(false);
        return;
      }

      let released = 0;
      for (const order of overdueOrders) {
        try {
          await releaseEscrow(order);
          released++;
        } catch (error) {
          console.error(`Failed to auto-release order ${order.id}:`, error);
        }
      }

      toast({
        title: "Auto-Release Complete",
        description: `Released ${released} out of ${overdueOrders.length} overdue orders`
      });

      await loadOrders();
    } catch (error) {
      console.error("Error in auto-release:", error);
      toast({
        title: "Error",
        description: "Auto-release failed",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-slate-600">Loading escrow orders...</p>
        </CardContent>
      </Card>
    );
  }

  const pendingRelease = orders.filter(o => o.escrow_status === 'release_pending');
  const held = orders.filter(o => o.escrow_status === 'held');
  const overdue = held.filter(o => o.auto_release_at && new Date(o.auto_release_at) <= new Date());

  const totalEscrow = orders.reduce((sum, o) => sum + (o.escrow_amount_cents || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Escrow Release Manager</h3>
          <p className="text-slate-600 mt-1">{orders.length} orders in escrow</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={loadOrders} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          {overdue.length > 0 && (
            <Button 
              onClick={autoReleaseOverdueOrders}
              disabled={isProcessing}
              className="bg-gradient-to-r from-green-600 to-emerald-600"
            >
              <Zap className="w-4 h-4 mr-2" />
              Auto-Release {overdue.length} Overdue
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Total in Escrow</p>
                <p className="text-2xl font-bold text-slate-900">
                  ${(totalEscrow / 100).toFixed(2)}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Pending Release</p>
                <p className="text-2xl font-bold text-blue-600">{pendingRelease.length}</p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Held</p>
                <p className="text-2xl font-bold text-amber-600">{held.length}</p>
              </div>
              <Package className="w-8 h-8 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {orders.map(order => {
          const isOverdue = order.auto_release_at && new Date(order.auto_release_at) <= new Date();
          const daysUntilRelease = order.auto_release_at 
            ? Math.ceil((new Date(order.auto_release_at) - new Date()) / (1000 * 60 * 60 * 24))
            : null;

          return (
            <Card key={order.id} className={`border-2 ${isOverdue ? 'border-red-300 bg-red-50/30' : ''}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-bold text-lg">Order #{order.order_number}</h4>
                      <Badge className={
                        order.escrow_status === 'release_pending' 
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-700'
                      }>
                        {order.escrow_status === 'release_pending' ? 'Release Pending' : 'Held'}
                      </Badge>
                      {isOverdue && (
                        <Badge className="bg-red-100 text-red-700">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Overdue
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 mb-3">{order.item_name}</p>

                    <div className="grid grid-cols-4 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-slate-600">Seller</p>
                        <p className="font-semibold text-sm">{order.seller_name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Escrow Amount</p>
                        <p className="font-bold text-lg text-green-600">
                          ${((order.escrow_amount_cents || 0) / 100).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Seller Payout</p>
                        <p className="font-bold text-lg text-blue-600">
                          ${((order.seller_payout_cents || 0) / 100).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Order Status</p>
                        <p className="font-semibold text-sm capitalize">{order.status}</p>
                      </div>
                    </div>

                    {order.auto_release_at && (
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className={isOverdue ? 'text-red-600 font-semibold' : 'text-slate-600'}>
                          Auto-release: {format(new Date(order.auto_release_at), 'PPP')}
                          {!isOverdue && daysUntilRelease !== null && (
                            <span className="ml-2">({daysUntilRelease} days)</span>
                          )}
                          {isOverdue && <span className="ml-2">(Past due)</span>}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <Button
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowConfirmModal(true);
                      }}
                      disabled={isProcessing}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Release Escrow
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {orders.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium">No orders in escrow</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Confirm Release Modal */}
      {selectedOrder && (
        <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Release Escrow Payment</DialogTitle>
              <DialogDescription>
                Confirm release of funds to seller
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600 mb-2">Order Details</p>
                <p className="font-bold text-lg mb-1">#{selectedOrder.order_number}</p>
                <p className="text-sm">{selectedOrder.item_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-xs text-green-600 mb-1">Amount to Release</p>
                  <p className="text-2xl font-bold text-green-700">
                    ${((selectedOrder.seller_payout_cents || 0) / 100).toFixed(2)}
                  </p>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-600 mb-1">Seller</p>
                  <p className="font-semibold text-blue-900">{selectedOrder.seller_name}</p>
                  <p className="text-xs text-blue-700">{selectedOrder.seller_email}</p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-900">
                  ⚠️ This action will immediately release the funds to the seller. 
                  The seller will receive an email notification.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowConfirmModal(false);
                  setSelectedOrder(null);
                }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                onClick={() => releaseEscrow(selectedOrder)}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                {isProcessing ? "Processing..." : "Confirm Release"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}