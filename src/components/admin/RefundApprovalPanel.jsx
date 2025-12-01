import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  RefreshCw, CheckCircle, XCircle, Clock, DollarSign, 
  Package, User, AlertTriangle, MessageSquare 
} from "lucide-react";

export default function RefundApprovalPanel() {
  const { toast } = useToast();
  const [refunds, setRefunds] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [allRefunds, allOrders] = await Promise.all([
        base44.entities.Refund.list(),
        base44.entities.Order.list()
      ]);

      // Filter refunds that are pending admin review (seller_approved status)
      const pendingRefunds = allRefunds.filter(r => r.status === 'seller_approved');
      setRefunds(pendingRefunds);
      setOrders(allOrders);
    } catch (error) {
      console.error("Error loading refunds:", error);
      toast({
        title: "Error",
        description: "Failed to load refund requests",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const getOrderForRefund = (refund) => {
    return orders.find(o => o.id === refund.order_id);
  };

  const handleApproveRefund = async () => {
    if (!selectedRefund) return;
    setIsProcessing(true);

    try {
      const order = getOrderForRefund(selectedRefund);

      // Update refund status
      await base44.entities.Refund.update(selectedRefund.id, {
        status: 'approved',
        admin_notes: adminNotes,
        approved_by: (await base44.auth.me()).email,
        processed_at: new Date().toISOString()
      });

      // Update order status
      if (order) {
        await base44.entities.Order.update(order.id, {
          status: 'refunded',
          escrow_status: 'refunded',
          refund_status: 'approved',
          refunded_at: new Date().toISOString()
        });
      }

      // Notify buyer about approved refund
      try {
        const buyerEmail = selectedRefund.buyer_email || order?.buyer_email;
        if (buyerEmail) {
          const users = await base44.entities.User.filter({ email: buyerEmail });
          if (users && users.length > 0) {
            const buyer = users[0];
            const notifications = buyer.notifications || [];
            notifications.unshift({
              id: `refund-approved-${Date.now()}`,
              type: "refund_approved",
              title: "Refund Approved! 💰",
              message: `Your refund for "${selectedRefund.item_name || order?.item_name}" has been approved. The funds will be returned shortly.`,
              link: "/OrderManagement",
              created_at: new Date().toISOString(),
              read: false,
              metadata: { order_id: selectedRefund.order_id }
            });
            await base44.entities.User.update(buyer.id, { notifications: notifications.slice(0, 50) });
          }
        }
      } catch (notifyError) {
        console.log("Could not notify buyer:", notifyError);
      }

      toast({
        title: "Refund Approved",
        description: "The refund has been approved and the buyer notified"
      });

      setShowReviewModal(false);
      setSelectedRefund(null);
      setAdminNotes("");
      await loadData();
    } catch (error) {
      console.error("Error approving refund:", error);
      toast({
        title: "Error",
        description: "Failed to approve refund",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleRejectRefund = async () => {
    if (!selectedRefund) return;
    if (!adminNotes.trim()) {
      toast({
        title: "Notes Required",
        description: "Please provide a reason for rejection",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const order = getOrderForRefund(selectedRefund);

      // Update refund status
      await base44.entities.Refund.update(selectedRefund.id, {
        status: 'canceled',
        admin_notes: adminNotes,
        processed_at: new Date().toISOString()
      });

      // Update order refund status
      if (order) {
        await base44.entities.Order.update(order.id, {
          refund_status: 'rejected'
        });
      }

      // Notify buyer about rejected refund
      try {
        const buyerEmail = selectedRefund.buyer_email || order?.buyer_email;
        if (buyerEmail) {
          const users = await base44.entities.User.filter({ email: buyerEmail });
          if (users && users.length > 0) {
            const buyer = users[0];
            const notifications = buyer.notifications || [];
            notifications.unshift({
              id: `refund-rejected-${Date.now()}`,
              type: "refund_rejected",
              title: "Refund Request Declined",
              message: `Your refund request for "${selectedRefund.item_name || order?.item_name}" was not approved. Reason: ${adminNotes}`,
              link: "/OrderManagement",
              created_at: new Date().toISOString(),
              read: false,
              metadata: { order_id: selectedRefund.order_id }
            });
            await base44.entities.User.update(buyer.id, { notifications: notifications.slice(0, 50) });
          }
        }
      } catch (notifyError) {
        console.log("Could not notify buyer:", notifyError);
      }

      toast({
        title: "Refund Rejected",
        description: "The refund request has been rejected and buyer notified"
      });

      setShowReviewModal(false);
      setSelectedRefund(null);
      setAdminNotes("");
      await loadData();
    } catch (error) {
      console.error("Error rejecting refund:", error);
      toast({
        title: "Error",
        description: "Failed to reject refund",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-3" />
        <p className="text-slate-600">Loading refund requests...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Refund Requests</h3>
          <p className="text-sm text-slate-600">{refunds.length} pending request{refunds.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={loadData} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {refunds.length === 0 ? (
        <Card className="border-2 border-dashed">
          <CardContent className="p-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h4 className="text-lg font-semibold text-slate-900 mb-2">No Pending Refunds</h4>
            <p className="text-slate-600">All refund requests have been processed</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {refunds.map((refund, idx) => {
            const order = getOrderForRefund(refund);
            
            return (
              <motion.div
                key={refund.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="border-2 hover:border-amber-200 transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <Badge className="bg-blue-100 text-blue-700">
                            <Clock className="w-3 h-3 mr-1" />
                            Seller Approved - Pending Admin
                          </Badge>
                          <span className="text-sm text-slate-600">
                            Requested: {format(new Date(refund.created_date), 'PPP')}
                          </span>
                        </div>

                        {order && (
                          <div className="p-4 bg-slate-50 rounded-lg mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Package className="w-4 h-4 text-slate-600" />
                              <span className="font-semibold text-slate-900">{order.item_name}</span>
                            </div>
                            <div className="grid md:grid-cols-3 gap-3 text-sm">
                              <div>
                                <span className="text-slate-500">Order #:</span>
                                <span className="ml-2 font-medium">{order.order_number || order.id.substring(0, 12)}</span>
                              </div>
                              <div>
                                <span className="text-slate-500">Buyer:</span>
                                <span className="ml-2 font-medium">{order.buyer_name}</span>
                              </div>
                              <div>
                                <span className="text-slate-500">Seller:</span>
                                <span className="ml-2 font-medium">{order.seller_name}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-6">
                          <div>
                            <p className="text-xs text-slate-500">Refund Amount</p>
                            <p className="text-xl font-bold text-red-600">
                              {formatPriceCents(refund.amount_cents, order || {})}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Buyer's Reason</p>
                            <p className="text-sm text-slate-700">{refund.reason_details || refund.reason}</p>
                          </div>
                          {refund.seller_note && (
                            <div>
                              <p className="text-xs text-slate-500">Seller's Note</p>
                              <p className="text-sm text-green-700">{refund.seller_note}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <Button
                        onClick={() => {
                          setSelectedRefund(refund);
                          setShowReviewModal(true);
                        }}
                        className="bg-amber-600 hover:bg-amber-700"
                      >
                        Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {selectedRefund && (
        <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Review Refund Request
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {(() => {
                const order = getOrderForRefund(selectedRefund);
                return (
                  <>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <h4 className="font-semibold text-slate-900 mb-3">Order Details</h4>
                      {order ? (
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-slate-500">Item:</span>
                            <span className="ml-2 font-medium">{order.item_name}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Order Total:</span>
                            <span className="ml-2 font-medium">
                              {formatPriceCents(order.total_amount_cents, order)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">Buyer:</span>
                            <span className="ml-2 font-medium">{order.buyer_email}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Seller:</span>
                            <span className="ml-2 font-medium">{order.seller_email}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Order Status:</span>
                            <Badge className="ml-2" variant="outline">{order.status}</Badge>
                          </div>
                          <div>
                            <span className="text-slate-500">Escrow Status:</span>
                            <Badge className="ml-2" variant="outline">{order.escrow_status}</Badge>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-500">Order not found</p>
                      )}
                    </div>

                    <div className="p-4 bg-red-50 rounded-lg">
                      <h4 className="font-semibold text-red-900 mb-2">Refund Request</h4>
                      <p className="text-2xl font-bold text-red-600 mb-2">
                        {formatPriceCents(selectedRefund.amount_cents, order || {})}
                      </p>
                      <p className="text-sm text-red-700">
                        <strong>Reason:</strong> {selectedRefund.reason_details || selectedRefund.reason}
                      </p>
                    </div>

                    <div>
                      <Label>Admin Notes</Label>
                      <Textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Add notes about your decision..."
                        className="mt-2"
                        rows={3}
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowReviewModal(false);
                  setSelectedRefund(null);
                  setAdminNotes("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRejectRefund}
                disabled={isProcessing}
                variant="destructive"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </Button>
              <Button
                onClick={handleApproveRefund}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve Refund
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}