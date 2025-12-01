import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  CheckCircle, XCircle, DollarSign, ShoppingCart, 
  Clock, AlertCircle, TrendingUp, Loader2
} from "lucide-react";
import { format } from "date-fns";

// Inline utility functions
async function approveReferral(referralId) {
  try {
    await base44.entities.AffiliateReferral.update(referralId, {
      status: 'approved',
      approved_at: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error approving referral:', error);
    return false;
  }
}

async function voidReferral(referralId, reason) {
  try {
    const referrals = await base44.entities.AffiliateReferral.list();
    const referral = referrals.find(r => r.id === referralId);

    if (!referral) throw new Error('Referral not found');

    await base44.entities.AffiliateReferral.update(referralId, {
      status: 'voided',
      void_reason: reason
    });

    if (referral.status === 'pending' || referral.status === 'approved') {
      const accounts = await base44.entities.AffiliateAccount.list();
      const account = accounts.find(a => a.user_email === referral.affiliate_email);

      if (account) {
        await base44.entities.AffiliateAccount.update(account.id, {
          total_earnings_cents: Math.max(0, (account.total_earnings_cents || 0) - referral.commission_cents),
          pending_earnings_cents: Math.max(0, (account.pending_earnings_cents || 0) - referral.commission_cents)
        });
      }
    }

    return true;
  } catch (error) {
    console.error('Error voiding referral:', error);
    return false;
  }
}

export default function CommissionApprovalPanel({ onRefresh }) {
  const { toast } = useToast();
  const [referrals, setReferrals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReferrals, setSelectedReferrals] = useState([]);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingReferral, setRejectingReferral] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadReferrals();
  }, []);

  const loadReferrals = async () => {
    setIsLoading(true);
    try {
      const allReferrals = await base44.entities.AffiliateReferral.list();
      const pendingReferrals = allReferrals.filter(r => r.status === 'pending');
      pendingReferrals.sort((a, b) => new Date(b.conversion_timestamp) - new Date(a.conversion_timestamp));
      setReferrals(pendingReferrals);
    } catch (error) {
      console.error("Error loading referrals:", error);
      toast({
        title: "Error",
        description: "Failed to load referrals",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleApprove = async (referralId) => {
    setIsProcessing(true);
    try {
      const success = await approveReferral(referralId);
      if (success) {
        toast({
          title: "Commission Approved ✅",
          description: "Commission has been approved for payout"
        });
        await loadReferrals();
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error("Approval error:", error);
      toast({
        title: "Approval Failed",
        description: "Failed to approve commission",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleBulkApprove = async () => {
    if (selectedReferrals.length === 0) return;

    setIsProcessing(true);
    try {
      let approved = 0;
      for (const refId of selectedReferrals) {
        const success = await approveReferral(refId);
        if (success) approved++;
      }

      toast({
        title: `${approved} Commissions Approved ✅`,
        description: `Successfully approved ${approved} out of ${selectedReferrals.length} commissions`
      });

      setSelectedReferrals([]);
      await loadReferrals();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Bulk approval error:", error);
      toast({
        title: "Bulk Approval Failed",
        description: "Some commissions may not have been approved",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for rejection",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const success = await voidReferral(rejectingReferral.id, rejectionReason);
      if (success) {
        toast({
          title: "Commission Rejected",
          description: "Commission has been voided"
        });
        setShowRejectModal(false);
        setRejectingReferral(null);
        setRejectionReason("");
        await loadReferrals();
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error("Rejection error:", error);
      toast({
        title: "Rejection Failed",
        description: "Failed to reject commission",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const toggleSelectAll = () => {
    if (selectedReferrals.length === referrals.length) {
      setSelectedReferrals([]);
    } else {
      setSelectedReferrals(referrals.map(r => r.id));
    }
  };

  const toggleSelect = (referralId) => {
    if (selectedReferrals.includes(referralId)) {
      setSelectedReferrals(selectedReferrals.filter(id => id !== referralId));
    } else {
      setSelectedReferrals([...selectedReferrals, referralId]);
    }
  };

  const totalPendingCommission = referrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0);
  const selectedCommission = referrals
    .filter(r => selectedReferrals.includes(r.id))
    .reduce((sum, r) => sum + (r.commission_cents || 0), 0);

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl">
        <CardContent className="p-12 text-center">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading pending commissions...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Commission Approval ({referrals.length})
          </CardTitle>
          {referrals.length > 0 && (
            <div className="text-right">
              <p className="text-sm text-slate-600">Total Pending</p>
              <p className="text-2xl font-bold text-emerald-600">
                ${(totalPendingCommission / 100).toFixed(2)}
              </p>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {referrals.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
            <p className="text-slate-600 font-medium">All caught up!</p>
            <p className="text-sm text-slate-500 mt-2">No pending commissions to review</p>
          </div>
        ) : (
          <>
            {/* Bulk Actions */}
            <div className="flex items-center justify-between mb-4 p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedReferrals.length === referrals.length}
                  onCheckedChange={toggleSelectAll}
                />
                <span className="text-sm font-semibold text-slate-700">
                  {selectedReferrals.length} selected
                  {selectedReferrals.length > 0 && (
                    <span className="text-emerald-600 ml-2">
                      (${(selectedCommission / 100).toFixed(2)})
                    </span>
                  )}
                </span>
              </div>
              {selectedReferrals.length > 0 && (
                <Button
                  onClick={handleBulkApprove}
                  disabled={isProcessing}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve Selected
                </Button>
              )}
            </div>

            {/* Referrals List */}
            <div className="space-y-3">
              {referrals.map((referral, idx) => (
                <motion.div
                  key={referral.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-start gap-3 p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-all"
                >
                  <Checkbox
                    checked={selectedReferrals.includes(referral.id)}
                    onCheckedChange={() => toggleSelect(referral.id)}
                    className="mt-1"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 truncate">{referral.item_name}</h4>
                        <p className="text-sm text-slate-600">
                          Order: {referral.order_id?.substring(0, 12)}...
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-2xl font-bold text-emerald-600">
                          ${((referral.commission_cents || 0) / 100).toFixed(2)}
                        </p>
                        <Badge variant="outline" className="text-xs">
                          {referral.item_type}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3 mb-3">
                      <div>
                        <p className="text-xs text-slate-600">Affiliate</p>
                        <p className="text-sm font-semibold text-slate-900">{referral.affiliate_email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Buyer</p>
                        <p className="text-sm font-semibold text-slate-900">{referral.buyer_name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Order Amount</p>
                        <p className="text-sm font-semibold text-slate-900">
                          ${((referral.order_amount_cents || 0) / 100).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Conversion Date</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {format(new Date(referral.conversion_timestamp), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApprove(referral.id)}
                        disabled={isProcessing}
                        size="sm"
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => {
                          setRejectingReferral(referral);
                          setShowRejectModal(true);
                        }}
                        disabled={isProcessing}
                        size="sm"
                        variant="destructive"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </CardContent>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Commission</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this commission
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {rejectingReferral && (
              <div className="p-4 bg-slate-50 rounded-lg mb-4">
                <p className="font-semibold text-slate-900">{rejectingReferral.item_name}</p>
                <p className="text-sm text-slate-600">
                  Commission: ${((rejectingReferral.commission_cents || 0) / 100).toFixed(2)}
                </p>
              </div>
            )}

            <Label htmlFor="rejection-reason">Rejection Reason *</Label>
            <Textarea
              id="rejection-reason"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Why is this commission being rejected?"
              rows={4}
              className="mt-2"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectModal(false);
                setRejectingReferral(null);
                setRejectionReason("");
              }}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={isProcessing}
              variant="destructive"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Rejecting...
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject Commission
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}