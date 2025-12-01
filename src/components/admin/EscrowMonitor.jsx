
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Shield, DollarSign, Clock, CheckCircle, 
  XCircle, Search, Eye, Package,
  AlertTriangle, Calendar, Loader2
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";

export default function EscrowMonitor({ onRefresh }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [releaseNote, setReleaseNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const allOrders = await base44.entities.Order.list();
      
      // Only show orders with escrow status
      const escrowOrders = allOrders.filter(o => 
        o.escrow_status && o.escrow_status !== "none"
      );

      setOrders(escrowOrders);
    } catch (error) {
      console.error("Error loading orders:", error);
      toast({
        title: "Error",
        description: "Failed to load escrow data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleReleaseEscrow = async (order, note) => {
    setIsProcessing(true);
    try {
      const currentUser = await base44.auth.me();
      
      await base44.entities.Order.update(order.id, {
        escrow_status: "released",
        release_approved_by: currentUser.email,
        release_approved_at: new Date().toISOString(),
        released_at: new Date().toISOString(),
        status: "completed",
        delivery_notes: note
      });

      // Create ledger entries
      await base44.entities.LedgerEntry.create({
        account_type: "seller",
        account_owner_email: order.seller_email,
        order_id: order.id,
        amount_cents: order.seller_payout_cents,
        currency: order.currency,
        entry_type: "seller_payout",
        description: `Escrow released for order ${order.order_number}`,
        status: "completed"
      });

      toast({
        title: "Escrow Released",
        description: `Funds released to seller: ${order.seller_email}`
      });

      setShowReleaseModal(false);
      setReleaseNote("");
      loadOrders();
      onRefresh();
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

  const handleRefund = async (order) => {
    if (!confirm(`Refund ${order.currency} ${(order.total_amount_cents / 100).toFixed(2)} to buyer?`)) return;

    setIsProcessing(true);
    try {
      const currentUser = await base44.auth.me();

      await base44.entities.Order.update(order.id, {
        escrow_status: "refunded",
        refund_status: "processed",
        refunded_at: new Date().toISOString(),
        status: "refunded"
      });

      await base44.entities.Refund.create({
        order_id: order.id,
        amount_cents: order.total_amount_cents,
        currency: order.currency,
        reason: "requested_by_customer",
        status: "succeeded",
        requested_by: currentUser.email,
        approved_by: currentUser.email,
        processed_at: new Date().toISOString()
      });

      toast({
        title: "Refund Processed",
        description: `Refund issued to ${order.buyer_email}`
      });

      loadOrders();
      onRefresh();
    } catch (error) {
      console.error("Error processing refund:", error);
      toast({
        title: "Error",
        description: "Failed to process refund",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = !searchTerm || 
      order.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.buyer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.seller_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.item_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === "all" || order.escrow_status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const stats = {
    totalHeld: orders.filter(o => o.escrow_status === "held").reduce((sum, o) => sum + (o.escrow_amount_cents || 0), 0) / 100,
    pendingRelease: orders.filter(o => o.escrow_status === "release_pending").length,
    totalReleased: orders.filter(o => o.escrow_status === "released").reduce((sum, o) => sum + (o.escrow_amount_cents || 0), 0) / 100,
    totalOrders: orders.length
  };

  if (isLoading) {
    return (
      <div className="text-center py-8 text-slate-600 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
        Loading escrow data...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50">
          <CardContent className="p-4 text-center">
            <Shield className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-blue-900">${stats.totalHeld.toFixed(0)}</p>
            <p className="text-xs text-blue-700">Held in Escrow</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-50 to-orange-50">
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-amber-900">{stats.pendingRelease}</p>
            <p className="text-xs text-amber-700">Pending Release</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4 text-center">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-green-900">${stats.totalReleased.toFixed(0)}</p>
            <p className="text-xs text-green-700">Total Released</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-fuchsia-50">
          <CardContent className="p-4 text-center">
            <Package className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-purple-900">{stats.totalOrders}</p>
            <p className="text-xs text-purple-700">Total Orders</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          {["all", "held", "release_pending", "released", "refunded"].map(status => (
            <Button
              key={status}
              onClick={() => setFilterStatus(status)}
              variant={filterStatus === status ? "default" : "outline"}
              size="sm"
              className="capitalize"
            >
              {status === "all" ? "All" : status.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <Card className="border-2 border-dashed">
            <CardContent className="p-12 text-center">
              <Shield className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No escrow orders found</p>
            </CardContent>
          </Card>
        ) : (
          filteredOrders.map((order, idx) => {
            const statusColors = {
              held: "bg-blue-100 text-blue-700 border-blue-200",
              release_pending: "bg-amber-100 text-amber-700 border-amber-200",
              released: "bg-green-100 text-green-700 border-green-200",
              refunded: "bg-red-100 text-red-700 border-red-200"
            };

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="border-2 hover:shadow-lg transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-bold text-lg text-slate-900">{order.order_number}</h4>
                          <Badge className={`${statusColors[order.escrow_status]} border`}>
                            {order.escrow_status?.replace("_", " ")}
                          </Badge>
                        </div>

                        <div className="grid md:grid-cols-2 gap-3 text-sm mb-3">
                          <div>
                            <p className="text-slate-600">Buyer: <span className="font-medium text-slate-900">{order.buyer_email}</span></p>
                            <p className="text-slate-600">Seller: <span className="font-medium text-slate-900">{order.seller_email}</span></p>
                          </div>
                          <div>
                            <p className="text-slate-600">Item: <span className="font-medium text-slate-900">{order.item_name}</span></p>
                            <p className="text-slate-600">Type: <span className="font-medium text-slate-900 capitalize">{order.item_type}</span></p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            ${(order.escrow_amount_cents / 100).toFixed(2)} {order.currency}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(order.escrow_held_at || order.created_date), "MMM d, yyyy")}
                          </span>
                          <span className="flex items-center gap-1 capitalize">
                            Gateway: {order.payment_gateway_used || order.payment_provider}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button
                          onClick={() => navigate(createPageUrl("OrderManagement") + "?orderId=" + order.id)}
                          size="sm"
                          variant="outline"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>

                        {order.escrow_status === "held" || order.escrow_status === "release_pending" ? (
                          <>
                            <Button
                              onClick={() => {
                                setSelectedOrder(order);
                                setShowReleaseModal(true);
                              }}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              disabled={isProcessing}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Release
                            </Button>
                            <Button
                              onClick={() => handleRefund(order)}
                              size="sm"
                              variant="destructive"
                              disabled={isProcessing}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Refund
                            </Button>
                          </>
                        ) : order.escrow_status === "released" ? (
                          <Badge className="bg-green-100 text-green-700">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Released
                          </Badge>
                        ) : order.escrow_status === "refunded" ? (
                          <Badge className="bg-red-100 text-red-700">
                            <XCircle className="w-3 h-3 mr-1" />
                            Refunded
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Release Escrow Modal */}
      <Dialog open={showReleaseModal} onOpenChange={setShowReleaseModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Release Escrow Funds</DialogTitle>
            <DialogDescription>
              Release ${((selectedOrder?.escrow_amount_cents || 0) / 100).toFixed(2)} to {selectedOrder?.seller_email}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-blue-600">Order:</span>
                  <span className="font-semibold">{selectedOrder.order_number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-blue-600">Total Amount:</span>
                  <span className="font-semibold">${(selectedOrder.total_amount_cents / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-blue-600">Platform Fee (5%):</span>
                  <span className="font-semibold">${(selectedOrder.platform_fee_cents / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm border-t border-blue-200 pt-2">
                  <span className="text-blue-700 font-semibold">Seller Payout:</span>
                  <span className="font-bold text-blue-900">${(selectedOrder.seller_payout_cents / 100).toFixed(2)}</span>
                </div>
              </div>

              <div>
                <Label>Admin Note (Optional)</Label>
                <Textarea
                  value={releaseNote}
                  onChange={(e) => setReleaseNote(e.target.value)}
                  placeholder="Add any notes about this release..."
                  rows={3}
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800">
                    This action cannot be undone. Funds will be transferred to the seller's payout account.
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowReleaseModal(false);
                setReleaseNote("");
              }}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={() => handleReleaseEscrow(selectedOrder, releaseNote)}
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-700"
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              {isProcessing ? "Releasing..." : "Confirm Release"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
