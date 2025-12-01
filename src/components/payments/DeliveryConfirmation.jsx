import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { QrCode, Check, X } from "lucide-react";

export default function DeliveryConfirmation({ order, isOpen, onClose, onSuccess }) {
  const { toast } = useToast();
  const [confirmationCode, setConfirmationCode] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirmDelivery = async () => {
    if (!confirmationCode.trim()) {
      toast({
        title: "Code Required",
        description: "Please enter the delivery confirmation code",
        variant: "destructive"
      });
      return;
    }

    if (confirmationCode.toUpperCase() !== order.delivery_confirmation?.qr_code) {
      toast({
        title: "Invalid Code",
        description: "The confirmation code is incorrect",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const currentUser = await base44.auth.me();

      // Update order status to release_pending
      await base44.entities.Order.update(order.id, {
        status: "release_pending",
        delivered_at: new Date().toISOString(),
        delivery_confirmation: {
          ...order.delivery_confirmation,
          confirmed_at: new Date().toISOString(),
          confirmed_by: currentUser.email
        }
      });

      // Auto-release funds after confirmation (in production, this would be async)
      await releaseFunds(order);

      toast({
        title: "Delivery Confirmed!",
        description: "Funds are being released to the seller"
      });

      if (onSuccess) onSuccess();
      onClose();

    } catch (error) {
      console.error("Confirmation error:", error);
      toast({
        title: "Error",
        description: "Failed to confirm delivery",
        variant: "destructive"
      });
    }

    setIsProcessing(false);
  };

  const releaseFunds = async (order) => {
    // Calculate amounts
    const platformFeeRate = 0.05;
    const platformFee = order.total_amount * platformFeeRate;
    const commissionAmount = order.commission_amount || 0;
    const sellerAmount = order.total_amount - platformFee - commissionAmount;

    // Update order to released status
    await base44.entities.Order.update(order.id, {
      status: "released",
      released_at: new Date().toISOString(),
      escrow_held: false
    });

    // Update ledger entries
    const updatedEntries = [
      ...(order.ledger_entries || []),
      {
        amount: sellerAmount,
        kind: "seller_payout",
        memo: `Funds released to seller`,
        timestamp: new Date().toISOString()
      }
    ];

    await base44.entities.Order.update(order.id, {
      ledger_entries: updatedEntries
    });

    // Update commission status if applicable
    if (order.affiliate_email && commissionAmount > 0) {
      await base44.entities.Order.update(order.id, {
        commission_status: "approved"
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-indigo-600" />
            Confirm Delivery
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-900">
              Enter the delivery confirmation code provided by the seller to release funds from escrow.
            </p>
          </div>

          <div>
            <Label htmlFor="code">Confirmation Code</Label>
            <Input
              id="code"
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value.toUpperCase())}
              placeholder="Enter 8-character code"
              maxLength={8}
              className="mt-2 text-center text-2xl font-mono tracking-wider"
            />
          </div>

          <div className="bg-slate-50 p-4 rounded-lg">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Order Total:</span>
              <span className="font-bold text-slate-900">${order.total_amount}</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-slate-600">Platform Fee (5%):</span>
              <span className="text-slate-900">-${(order.total_amount * 0.05).toFixed(2)}</span>
            </div>
            {order.commission_amount > 0 && (
              <div className="flex justify-between text-sm mt-2">
                <span className="text-slate-600">Affiliate Commission:</span>
                <span className="text-slate-900">-${order.commission_amount.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between">
              <span className="font-semibold text-slate-700">Seller Receives:</span>
              <span className="font-bold text-green-600">
                ${(order.total_amount * 0.95 - (order.commission_amount || 0)).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelivery}
            disabled={!confirmationCode || isProcessing}
            className="bg-gradient-to-r from-green-600 to-emerald-600"
          >
            {isProcessing ? "Confirming..." : "Confirm & Release Funds"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}