import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { 
  Package, Clock, CheckCircle, XCircle, Truck, 
  DollarSign, Eye, QrCode, AlertCircle
} from "lucide-react";
import { format } from "date-fns";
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
import { Input } from "@/components/ui/input";

import MilestoneManager from "./MilestoneManager";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";

export default function OrderFlowManager({ orders, currentUser, isAdmin, onRefresh }) {
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [deliveryCode, setDeliveryCode] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const getStatusConfig = (status) => {
    const configs = {
      created: { color: "bg-slate-100 text-slate-700", icon: Package, label: "Created" },
      paid: { color: "bg-blue-100 text-blue-700", icon: DollarSign, label: "Paid" },
      preparing: { color: "bg-amber-100 text-amber-700", icon: Clock, label: "Preparing" },
      shipped: { color: "bg-purple-100 text-purple-700", icon: Truck, label: "Shipped" },
      delivered: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Delivered" },
      completed: { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle, label: "Completed" },
      refunded: { color: "bg-red-100 text-red-700", icon: XCircle, label: "Refunded" },
      cancelled: { color: "bg-slate-100 text-slate-700", icon: XCircle, label: "Cancelled" }
    };
    return configs[status] || configs.created;
  };

  const getEscrowBadge = (escrowStatus) => {
    const configs = {
      none: null,
      held: { color: "bg-amber-100 text-amber-700", label: "In Escrow" },
      release_pending: { color: "bg-orange-100 text-orange-700", label: "Release Pending" },
      released: { color: "bg-green-100 text-green-700", label: "Released" },
      refunded: { color: "bg-red-100 text-red-700", label: "Refunded" }
    };
    return configs[escrowStatus];
  };

  const handleGenerateDeliveryCode = async (order) => {
    setIsProcessing(true);
    try {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      
      await base44.entities.Order.update(order.id, {
        delivery_code: code,
        delivery_code_generated_at: new Date().toISOString()
      });

      toast({
        title: "Delivery Code Generated",
        description: `Code: ${code}`,
      });

      await onRefresh();
    } catch (error) {
      console.error("Error generating code:", error);
      toast({
        title: "Error",
        description: "Failed to generate delivery code",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleConfirmDelivery = async (order) => {
    if (!deliveryCode.trim()) {
      toast({
        title: "Code Required",
        description: "Please enter the delivery code",
        variant: "destructive"
      });
      return;
    }

    if (deliveryCode.toUpperCase() !== order.delivery_code) {
      toast({
        title: "Invalid Code",
        description: "The delivery code doesn't match",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updates = {
        status: 'delivered',
        delivery_confirmed_at: new Date().toISOString(),
        delivery_confirmed_by: currentUser.email,
        escrow_status: 'release_pending'
      };

      // Set auto-release date (7 days from now as default)
      if (!order.auto_release_at) {
        const autoReleaseDate = new Date();
        autoReleaseDate.setDate(autoReleaseDate.getDate() + 7);
        updates.auto_release_at = autoReleaseDate.toISOString();
      }

      await base44.entities.Order.update(order.id, updates);

      toast({
        title: "Delivery Confirmed! ✅",
        description: "Order marked as delivered. Funds will be released soon.",
      });

      setShowDetailsModal(false);
      setDeliveryCode("");
      await onRefresh();
    } catch (error) {
      console.error("Error confirming delivery:", error);
      toast({
        title: "Error",
        description: "Failed to confirm delivery",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleReleaseFunds = async (order, amount_cents) => {
    setIsProcessing(true);
    try {
      await base44.entities.Order.update(order.id, {
        escrow_status: 'released',
        released_at: new Date().toISOString(),
        release_approved_by: currentUser.email,
        release_approved_at: new Date().toISOString()
      });

      // Create ledger entry
      await base44.entities.LedgerEntry.create({
        account_type: 'seller',
        account_owner_email: order.seller_email,
        order_id: order.id,
        amount_cents: amount_cents,
        entry_type: 'seller_payout',
        description: `Funds released for order #${order.order_number}`,
        status: 'completed'
      });

      toast({
        title: "Funds Released ✅",
        description: `Funds released to seller`,
      });

      setShowReleaseModal(false);
      await onRefresh();
    } catch (error) {
      console.error("Error releasing funds:", error);
      toast({
        title: "Error",
        description: "Failed to release funds",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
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
        reason: 'other',
        reason_details: refundReason,
        status: 'requested',
        requested_by: currentUser.email
      });

      await base44.entities.Order.update(selectedOrder.id, {
        refund_requested: true,
        refund_reason: refundReason,
        refund_status: 'requested'
      });

      toast({
        title: "Refund Requested",
        description: "Your refund request has been submitted",
      });

      setShowRefundModal(false);
      setRefundReason("");
      await onRefresh();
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

  if (orders.length === 0) {
    return (
      <Card className="border-0 shadow-xl">
        <CardContent className="p-12 text-center">
          <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">No orders found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {orders.map(order => {
          const statusConfig = getStatusConfig(order.status);
          const escrowBadge = getEscrowBadge(order.escrow_status);
          const StatusIcon = statusConfig.icon;

          return (
            <Card key={order.id} className="border-0 shadow-xl hover:shadow-2xl transition-all">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-bold text-slate-900">{order.item_name}</h3>
                      <Badge className={statusConfig.color}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusConfig.label}
                      </Badge>
                      {escrowBadge && (
                        <Badge className={escrowBadge.color}>
                          {escrowBadge.label}
                        </Badge>
                      )}
                      {order.release_type === 'milestone_based' && (
                        <Badge className="bg-purple-100 text-purple-700">Milestone Payment</Badge>
                      )}
                    </div>

                    <div className="grid md:grid-cols-4 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-slate-600">Order #</p>
                        <p className="font-semibold text-sm">{order.order_number}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Buyer</p>
                        <p className="font-semibold text-sm">{order.buyer_name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Total Amount</p>
                        <p className="font-semibold text-sm text-green-600">
                          {formatPriceCents(order.total_amount_cents || 0, { currency: order.currency })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Date</p>
                        <p className="font-semibold text-sm">
                          {format(new Date(order.created_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>

                    {order.affiliate_email && (
                      <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 mb-3">
                        <p className="text-xs text-emerald-700">
                          💰 Affiliate: {order.affiliate_name} • Commission: {formatPriceCents(order.affiliate_commission_cents || 0, { currency: order.currency })}
                        </p>
                      </div>
                    )}

                    {order.delivery_code && !order.delivery_confirmed_at && (
                      <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                        <div className="flex items-center gap-2">
                          <QrCode className="w-5 h-5 text-amber-600" />
                          <div>
                            <p className="text-sm font-semibold text-amber-900">Delivery Code Generated</p>
                            <p className="text-xs text-amber-700">Buyer must confirm delivery with code: <span className="font-mono font-bold">{order.delivery_code}</span></p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 ml-4">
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

                    {order.escrow_status === 'release_pending' && isAdmin && (
                      <Button
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowReleaseModal(true);
                        }}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Release Funds
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">Order Details</DialogTitle>
              <DialogDescription>Order #{selectedOrder.order_number}</DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Order Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm font-semibold text-slate-700 mb-2">Item</p>
                  <p className="font-bold text-lg">{selectedOrder.item_name}</p>
                  <Badge className="mt-2">{selectedOrder.item_type}</Badge>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm font-semibold text-slate-700 mb-2">Buyer</p>
                  <p className="font-bold">{selectedOrder.buyer_name}</p>
                  <p className="text-sm text-slate-600">{selectedOrder.buyer_email}</p>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                <h4 className="font-bold text-green-900 mb-3">Financial Breakdown</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Subtotal:</span>
                    <span className="font-semibold">{formatPriceCents(selectedOrder.subtotal_cents || 0, { currency: selectedOrder.currency })}</span>
                  </div>
                  {selectedOrder.tax_cents > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm">Tax:</span>
                      <span className="font-semibold">{formatPriceCents(selectedOrder.tax_cents, { currency: selectedOrder.currency })}</span>
                    </div>
                  )}
                  {selectedOrder.shipping_cents > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm">Shipping:</span>
                      <span className="font-semibold">{formatPriceCents(selectedOrder.shipping_cents, { currency: selectedOrder.currency })}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t-2 border-green-300">
                    <span className="font-bold">Total:</span>
                    <span className="font-bold text-lg text-green-700">
                      {formatPriceCents(selectedOrder.total_amount_cents || 0, { currency: selectedOrder.currency })}
                    </span>
                  </div>
                  {selectedOrder.platform_fee_cents > 0 && (
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Platform Fee:</span>
                      <span>-{formatPriceCents(selectedOrder.platform_fee_cents, { currency: selectedOrder.currency })}</span>
                    </div>
                  )}
                  {selectedOrder.affiliate_commission_cents > 0 && (
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Affiliate Commission:</span>
                      <span>-{formatPriceCents(selectedOrder.affiliate_commission_cents, { currency: selectedOrder.currency })}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-green-300">
                    <span className="font-bold text-green-900">Seller Payout:</span>
                    <span className="font-bold text-green-700">
                      {formatPriceCents(selectedOrder.seller_payout_cents || 0, { currency: selectedOrder.currency })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Milestone Manager for Jobs */}
              {selectedOrder.release_type === 'milestone_based' && selectedOrder.milestones && (
                <MilestoneManager 
                  order={selectedOrder}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  onRefresh={() => {
                    onRefresh();
                    setShowDetailsModal(false);
                  }}
                />
              )}

              {/* Delivery Confirmation */}
              {selectedOrder.item_type === 'product' && selectedOrder.status === 'shipped' && !selectedOrder.delivery_confirmed_at && (
                <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <h4 className="font-bold text-blue-900 mb-3">Confirm Delivery</h4>
                  {selectedOrder.delivery_code ? (
                    <div>
                      <Label>Enter Delivery Code</Label>
                      <div className="flex gap-2 mt-2">
                        <Input
                          value={deliveryCode}
                          onChange={(e) => setDeliveryCode(e.target.value)}
                          placeholder="Enter code"
                          className="font-mono uppercase"
                        />
                        <Button
                          onClick={() => handleConfirmDelivery(selectedOrder)}
                          disabled={isProcessing}
                        >
                          Confirm
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      onClick={() => handleGenerateDeliveryCode(selectedOrder)}
                      disabled={isProcessing}
                      className="w-full"
                    >
                      <QrCode className="w-4 h-4 mr-2" />
                      Generate Delivery Code
                    </Button>
                  )}
                </div>
              )}

              {/* Instant Release for Digital Products */}
              {selectedOrder.release_type === 'instant' && selectedOrder.escrow_status === 'held' && isAdmin && (
                <Button
                  onClick={() => handleReleaseFunds(selectedOrder, selectedOrder.seller_payout_cents)}
                  disabled={isProcessing}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Release Funds (Instant for Digital Product)
                </Button>
              )}

              {/* Refund Option */}
              {!selectedOrder.refund_requested && ['paid', 'preparing', 'shipped'].includes(selectedOrder.status) && (
                <Button
                  onClick={() => setShowRefundModal(true)}
                  variant="destructive"
                  className="w-full"
                >
                  Request Refund
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Release Funds Modal */}
      {selectedOrder && (
        <Dialog open={showReleaseModal} onOpenChange={setShowReleaseModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Release Funds</DialogTitle>
              <DialogDescription>Release escrowed funds to seller</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-slate-600 mb-4">
                Are you sure you want to release {formatPriceCents(selectedOrder.seller_payout_cents || 0, { currency: selectedOrder.currency })} to {selectedOrder.seller_name}?
              </p>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm font-semibold text-green-900">Order: {selectedOrder.item_name}</p>
                <p className="text-xs text-green-700">#{selectedOrder.order_number}</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowReleaseModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => handleReleaseFunds(selectedOrder, selectedOrder.seller_payout_cents)}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                {isProcessing ? "Processing..." : "Release Funds"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Refund Modal */}
      {selectedOrder && (
        <Dialog open={showRefundModal} onOpenChange={setShowRefundModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Refund</DialogTitle>
              <DialogDescription>Provide reason for refund request</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label>Refund Reason</Label>
              <Textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Explain why you need a refund..."
                rows={4}
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRefundModal(false)}>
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
    </>
  );
}