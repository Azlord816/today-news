import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DollarSign, AlertCircle, Loader2, CheckCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/components/shared/CurrencyFormatter";

export default function PayoutRequestModal({ isOpen, onClose, affiliateAccount, pendingReferrals, onSuccess }) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState("paypal");
  const [paymentDetails, setPaymentDetails] = useState({
    paypal_email: "",
    bank_account_holder: "",
    bank_account_number: "",
    bank_name: "",
    bank_routing_number: "",
    notes: ""
  });

  const pendingAmountCents = affiliateAccount?.pending_earnings_cents || 0;
  const minimumPayoutCents = (affiliateAccount?.payout_prefs?.minimum_payout || 50) * 100;
  const canRequestPayout = pendingAmountCents >= minimumPayoutCents;

  const handleSubmitPayout = async () => {
    if (!canRequestPayout) {
      toast({
        title: "Minimum Not Met",
        description: `Minimum payout is $${minimumPayoutCents / 100}`,
        variant: "destructive"
      });
      return;
    }

    // Validate payment details
    if (payoutMethod === "paypal" && !paymentDetails.paypal_email) {
      toast({
        title: "PayPal Email Required",
        description: "Please enter your PayPal email",
        variant: "destructive"
      });
      return;
    }

    if (payoutMethod === "bank_transfer" && (!paymentDetails.bank_account_number || !paymentDetails.bank_account_holder)) {
      toast({
        title: "Bank Details Required",
        description: "Please enter your bank account details",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payoutData = {
        affiliate_account_id: affiliateAccount.id,
        affiliate_email: affiliateAccount.user_email,
        affiliate_name: affiliateAccount.display_name || affiliateAccount.user_name,
        amount_cents: pendingAmountCents,
        currency: "USD",
        method: payoutMethod,
        status: "pending",
        referral_ids: pendingReferrals.map(r => r.id),
        referral_count: pendingReferrals.length,
        period_start: pendingReferrals.length > 0 
          ? new Date(Math.min(...pendingReferrals.map(r => new Date(r.conversion_timestamp)))).toISOString()
          : new Date().toISOString(),
        period_end: new Date().toISOString(),
        payment_details: payoutMethod === "paypal" 
          ? { paypal_email: paymentDetails.paypal_email }
          : {
              bank_account_holder: paymentDetails.bank_account_holder,
              bank_account_number: paymentDetails.bank_account_number,
              bank_name: paymentDetails.bank_name,
              bank_routing_number: paymentDetails.bank_routing_number
            },
        notes: paymentDetails.notes
      };

      await base44.entities.AffiliatePayout.create(payoutData);

      // Update referrals to mark as payout requested
      for (const referral of pendingReferrals) {
        await base44.entities.AffiliateReferral.update(referral.id, {
          status: 'approved' // Move to approved, waiting for payout
        });
      }

      toast({
        title: "Payout Requested! 🎉",
        description: "Your payout request has been submitted for review"
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Payout request error:", error);
      toast({
        title: "Request Failed",
        description: "Failed to submit payout request. Please try again.",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Request Payout</DialogTitle>
          <DialogDescription>
            Withdraw your earned commissions
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6">
          {/* Payout Amount */}
          <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-green-900">Available for Payout:</span>
              <span className="text-4xl font-bold text-green-600">
                {formatPrice(pendingAmountCents / 100, "USD")}
              </span>
            </div>
            <p className="text-xs text-green-700">
              From {pendingReferrals.length} referral{pendingReferrals.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Minimum Payout Check */}
          {!canRequestPayout && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">Minimum Not Met</p>
                  <p className="text-xs text-amber-700 mt-1">
                    You need at least {formatPrice(minimumPayoutCents / 100, "USD")} to request a payout. 
                    You currently have {formatPrice(pendingAmountCents / 100, "USD")}.
                  </p>
                </div>
              </div>
            </div>
          )}

          {canRequestPayout && (
            <>
              {/* Payment Method */}
              <div>
                <Label>Payment Method *</Label>
                <Select value={payoutMethod} onValueChange={setPayoutMethod}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="stripe">Stripe Connect</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* PayPal Details */}
              {payoutMethod === "paypal" && (
                <div>
                  <Label htmlFor="paypal-email">PayPal Email *</Label>
                  <Input
                    id="paypal-email"
                    type="email"
                    value={paymentDetails.paypal_email}
                    onChange={(e) => setPaymentDetails({...paymentDetails, paypal_email: e.target.value})}
                    placeholder="your.email@example.com"
                    className="mt-2"
                  />
                </div>
              )}

              {/* Bank Transfer Details */}
              {payoutMethod === "bank_transfer" && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="account-holder">Account Holder Name *</Label>
                    <Input
                      id="account-holder"
                      value={paymentDetails.bank_account_holder}
                      onChange={(e) => setPaymentDetails({...paymentDetails, bank_account_holder: e.target.value})}
                      placeholder="John Doe"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bank-name">Bank Name *</Label>
                    <Input
                      id="bank-name"
                      value={paymentDetails.bank_name}
                      onChange={(e) => setPaymentDetails({...paymentDetails, bank_name: e.target.value})}
                      placeholder="Chase Bank"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="account-number">Account Number *</Label>
                    <Input
                      id="account-number"
                      value={paymentDetails.bank_account_number}
                      onChange={(e) => setPaymentDetails({...paymentDetails, bank_account_number: e.target.value})}
                      placeholder="123456789"
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label htmlFor="routing-number">Routing Number</Label>
                    <Input
                      id="routing-number"
                      value={paymentDetails.bank_routing_number}
                      onChange={(e) => setPaymentDetails({...paymentDetails, bank_routing_number: e.target.value})}
                      placeholder="021000021"
                      className="mt-2"
                    />
                  </div>
                </div>
              )}

              {/* Stripe */}
              {payoutMethod === "stripe" && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-900">
                    Stripe payouts require connecting your Stripe account. This will be set up in your account settings.
                  </p>
                </div>
              )}

              {/* Notes */}
              <div>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={paymentDetails.notes}
                  onChange={(e) => setPaymentDetails({...paymentDetails, notes: e.target.value})}
                  placeholder="Any special instructions..."
                  rows={3}
                  className="mt-2"
                />
              </div>

              {/* Info */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-blue-900 font-semibold mb-1">Processing Time</p>
                    <p className="text-xs text-blue-700">
                      Payouts are typically processed within 3-5 business days after approval.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          {canRequestPayout && (
            <Button
              onClick={handleSubmitPayout}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <DollarSign className="w-4 h-4 mr-2" />
                  Request {formatPrice(pendingAmountCents / 100, "USD")} Payout
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}