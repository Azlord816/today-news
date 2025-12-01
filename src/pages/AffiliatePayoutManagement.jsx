import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  DollarSign, Clock, CheckCircle, XCircle, Search,
  AlertCircle, Loader2, Download, Send
} from "lucide-react";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import { format } from "date-fns";

// Inline utility function
async function markReferralPaid(referralId, payoutId) {
  try {
    await base44.entities.AffiliateReferral.update(referralId, {
      status: 'paid',
      paid_at: new Date().toISOString(),
      payout_id: payoutId
    });
    return true;
  } catch (error) {
    console.error("Error marking referral as paid:", error);
    return false;
  }
}

export default function AffiliatePayoutManagement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [processingNotes, setProcessingNotes] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Admin access required",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const allPayouts = await base44.entities.AffiliatePayout.list();
      allPayouts.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
      setPayouts(allPayouts);
    } catch (error) {
      console.error("Error loading payouts:", error);
      toast({
        title: "Error",
        description: "Failed to load payouts",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleStartProcessing = async () => {
    setIsProcessing(true);
    try {
      await base44.entities.AffiliatePayout.update(selectedPayout.id, {
        status: 'processing',
        processed_by: currentUser.email,
        processed_at: new Date().toISOString(),
        notes: processingNotes
      });

      toast({
        title: "Processing Started",
        description: "Payout marked as processing"
      });

      setShowProcessModal(false);
      setSelectedPayout(null);
      setProcessingNotes("");
      await loadData();
    } catch (error) {
      console.error("Processing error:", error);
      toast({
        title: "Error",
        description: "Failed to process payout",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleCompletePayout = async () => {
    if (!transactionId.trim()) {
      toast({
        title: "Transaction ID Required",
        description: "Please enter the transaction ID",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Update payout status
      await base44.entities.AffiliatePayout.update(selectedPayout.id, {
        status: 'completed',
        completed_at: new Date().toISOString(),
        payment_details: {
          ...selectedPayout.payment_details,
          transaction_id: transactionId
        }
      });

      // Mark all referrals as paid
      if (selectedPayout.referral_ids && selectedPayout.referral_ids.length > 0) {
        for (const refId of selectedPayout.referral_ids) {
          await markReferralPaid(refId, selectedPayout.id);
        }
      }

      // Update affiliate account
      try {
        const accounts = await base44.entities.AffiliateAccount.list();
        const account = accounts.find(a => a.user_email === selectedPayout.affiliate_email);
        
        if (account) {
          await base44.entities.AffiliateAccount.update(account.id, {
            paid_earnings_cents: (account.paid_earnings_cents || 0) + selectedPayout.amount_cents,
            pending_earnings_cents: Math.max(0, (account.pending_earnings_cents || 0) - selectedPayout.amount_cents)
          });
        }
      } catch (error) {
        console.error("Error updating affiliate account:", error);
      }

      // Create ledger entry
      await base44.entities.LedgerEntry.create({
        account_type: 'affiliate',
        account_owner_email: selectedPayout.affiliate_email,
        amount_cents: -selectedPayout.amount_cents,
        currency: selectedPayout.currency || 'USD',
        entry_type: 'commission_payout',
        description: `Affiliate payout #${selectedPayout.id.substring(0, 12)}`,
        reference_id: selectedPayout.id,
        status: 'completed'
      });

      // Send notification to affiliate
      try {
        const users = await base44.entities.User.list();
        const affiliate = users.find(u => u.email === selectedPayout.affiliate_email);
        
        if (affiliate) {
          const notifications = affiliate.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "payout_completed",
            title: "Payout Completed! 💰",
            message: `Your payout of ${formatPriceCents(selectedPayout.amount_cents || 0, { currency: selectedPayout.currency || 'USD' })} has been processed`,
            created_at: new Date().toISOString(),
            read: false
          });

          await base44.entities.User.update(affiliate.id, {
            notifications: notifications.slice(0, 50)
          });

          // Send email
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Affiliates",
            to: selectedPayout.affiliate_email,
            subject: "Payout Completed",
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">💰 Payout Completed!</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${selectedPayout.affiliate_name},</p>
                  <p>Great news! Your payout has been processed:</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <h3 style="margin: 0 0 15px 0; color: #1e293b; font-size: 32px; text-align: center;">
                      ${selectedPayout.currency || 'USD'} ${((selectedPayout.amount_cents || 0) / 100).toFixed(2)}
                    </h3>
                    <p style="margin: 5px 0; color: #64748b; text-align: center;"><strong>Method:</strong> ${selectedPayout.method}</p>
                    <p style="margin: 5px 0; color: #64748b; text-align: center;"><strong>Transaction ID:</strong> ${transactionId}</p>
                    <p style="margin: 5px 0; color: #64748b; text-align: center;"><strong>Referrals:</strong> ${selectedPayout.referral_count || 0}</p>
                  </div>

                  <p style="text-align: center; color: #64748b; font-size: 14px;">Thank you for being a valued affiliate partner!</p>
                </div>
              </div>
            `
          });
        }
      } catch (error) {
        console.error("Error sending notification:", error);
      }

      toast({
        title: "Payout Completed! 🎉",
        description: `${formatPriceCents(selectedPayout.amount_cents || 0, { currency: selectedPayout.currency || 'USD' })} paid to ${selectedPayout.affiliate_name}`
      });

      setShowCompleteModal(false);
      setSelectedPayout(null);
      setTransactionId("");
      await loadData();
    } catch (error) {
      console.error("Completion error:", error);
      toast({
        title: "Error",
        description: "Failed to complete payout",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleCancelPayout = async (payoutId) => {
    if (!confirm("Are you sure you want to cancel this payout?")) return;

    try {
      await base44.entities.AffiliatePayout.update(payoutId, {
        status: 'cancelled'
      });

      toast({
        title: "Payout Cancelled",
        description: "Payout has been cancelled"
      });

      await loadData();
    } catch (error) {
      console.error("Cancel error:", error);
      toast({
        title: "Error",
        description: "Failed to cancel payout",
        variant: "destructive"
      });
    }
  };

  const filteredPayouts = payouts.filter(p => {
    const matchesSearch = !searchTerm ||
      p.affiliate_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.affiliate_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: payouts.length,
    pending: payouts.filter(p => p.status === 'pending').length,
    processing: payouts.filter(p => p.status === 'processing').length,
    completed: payouts.filter(p => p.status === 'completed').length,
    totalAmount: payouts.reduce((sum, p) => sum + (p.amount_cents || 0), 0),
    pendingAmount: payouts.filter(p => p.status === 'pending' || p.status === 'processing')
      .reduce((sum, p) => sum + (p.amount_cents || 0), 0)
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading payouts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
              <DollarSign className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Affiliate Payouts
              </h1>
              <p className="text-slate-600 mt-1">Process affiliate commission payouts</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Total Payouts", value: stats.total, icon: DollarSign, color: "from-purple-500 to-pink-600" },
              { label: "Pending", value: stats.pending, icon: Clock, color: "from-amber-500 to-orange-600" },
              { label: "Processing", value: stats.processing, icon: Loader2, color: "from-blue-500 to-cyan-600" },
              { label: "Completed", value: stats.completed, icon: CheckCircle, color: "from-green-500 to-emerald-600" },
              { 
                label: "Pending Amount", 
                value: formatPriceCents(stats.pendingAmount, { currency: 'USD' }), 
                icon: AlertCircle, 
                color: "from-red-500 to-rose-600" 
              },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-4">
                    <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-xs text-slate-600">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Filters */}
        <Card className="border-0 shadow-xl mb-6">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search payouts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Payouts List */}
        <Card className="border-0 shadow-xl">
          <CardHeader>
            <CardTitle>Payout Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredPayouts.length === 0 ? (
              <div className="text-center py-12">
                <DollarSign className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No payouts found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPayouts.map((payout, idx) => (
                  <motion.div
                    key={payout.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="p-6 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-lg text-slate-900">
                            {payout.affiliate_name}
                          </h3>
                          <Badge className={
                            payout.status === 'completed' ? 'bg-green-100 text-green-700' :
                            payout.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                            payout.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                            'bg-amber-100 text-amber-700'
                          }>
                            {payout.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600">{payout.affiliate_email}</p>
                      </div>
                      <div className="text-right">
                            <p className="text-3xl font-bold text-purple-600">
                              {formatPriceCents(payout.amount_cents || 0, { currency: payout.currency || 'USD' })}
                            </p>
                        <p className="text-xs text-slate-600">{payout.method}</p>
                        </div>
                        </div>

                        <div className="grid md:grid-cols-5 gap-4 mb-4">
                        <div>
                        <p className="text-xs text-slate-600">Currency</p>
                        <p className="font-semibold text-slate-900">{payout.currency || 'USD'}</p>
                        </div>
                      <div>
                        <p className="text-xs text-slate-600">Referrals</p>
                        <p className="font-semibold text-slate-900">{payout.referral_count || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Requested</p>
                        <p className="font-semibold text-slate-900">
                          {format(new Date(payout.created_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Period</p>
                        <p className="font-semibold text-slate-900">
                          {payout.period_start && format(new Date(payout.period_start), 'MMM d')} - 
                          {payout.period_end && format(new Date(payout.period_end), 'MMM d')}
                        </p>
                      </div>
                      {payout.completed_at && (
                        <div>
                          <p className="text-xs text-slate-600">Completed</p>
                          <p className="font-semibold text-slate-900">
                            {format(new Date(payout.completed_at), 'MMM d, yyyy')}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {payout.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            setSelectedPayout(payout);
                            setShowProcessModal(true);
                          }}
                          size="sm"
                          className="bg-gradient-to-r from-blue-600 to-cyan-600"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Start Processing
                        </Button>
                        <Button
                          onClick={() => handleCancelPayout(payout.id)}
                          size="sm"
                          variant="destructive"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    )}

                    {payout.status === 'processing' && (
                      <Button
                        onClick={() => {
                          setSelectedPayout(payout);
                          setShowCompleteModal(true);
                        }}
                        size="sm"
                        className="bg-gradient-to-r from-green-600 to-emerald-600"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Mark as Completed
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Process Modal */}
        <Dialog open={showProcessModal} onOpenChange={setShowProcessModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start Processing Payout</DialogTitle>
              <DialogDescription>
                Mark this payout as being processed
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              {selectedPayout && (
                <div className="p-4 bg-slate-50 rounded-lg mb-4">
                  <p className="font-semibold text-slate-900">{selectedPayout.affiliate_name}</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatPriceCents(selectedPayout.amount_cents || 0, { currency: selectedPayout.currency || 'USD' })}
                  </p>
                </div>
              )}

              <Label htmlFor="processing-notes">Processing Notes (Optional)</Label>
              <Textarea
                id="processing-notes"
                value={processingNotes}
                onChange={(e) => setProcessingNotes(e.target.value)}
                placeholder="Add any notes about the processing..."
                rows={3}
                className="mt-2"
              />
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowProcessModal(false);
                  setSelectedPayout(null);
                  setProcessingNotes("");
                }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleStartProcessing}
                disabled={isProcessing}
                className="bg-gradient-to-r from-blue-600 to-cyan-600"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Start Processing
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Complete Modal */}
        <Dialog open={showCompleteModal} onOpenChange={setShowCompleteModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Complete Payout</DialogTitle>
              <DialogDescription>
                Confirm that the payout has been sent
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              {selectedPayout && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="font-semibold text-green-900">{selectedPayout.affiliate_name}</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatPriceCents(selectedPayout.amount_cents || 0, { currency: selectedPayout.currency || 'USD' })}
                  </p>
                  <p className="text-sm text-green-700 mt-1">Method: {selectedPayout.method} • Currency: {selectedPayout.currency || 'USD'}</p>
                </div>
              )}

              <div>
                <Label htmlFor="transaction-id">Transaction ID *</Label>
                <Input
                  id="transaction-id"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter transaction ID from payment processor"
                  className="mt-2"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowCompleteModal(false);
                  setSelectedPayout(null);
                  setTransactionId("");
                }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCompletePayout}
                disabled={isProcessing}
                className="bg-gradient-to-r from-green-600 to-emerald-600"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Completing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Complete Payout
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}