import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
  CheckCircle, Clock, XCircle, DollarSign, Download,
  AlertCircle, FileText, Loader2, ExternalLink
} from "lucide-react";

const statusConfig = {
  pending: {
    color: "bg-slate-100 text-slate-700 border-slate-200",
    icon: Clock,
    label: "Not Started"
  },
  in_progress: {
    color: "bg-blue-100 text-blue-700 border-blue-200",
    icon: Clock,
    label: "In Progress"
  },
  submitted: {
    color: "bg-purple-100 text-purple-700 border-purple-200",
    icon: FileText,
    label: "Awaiting Review"
  },
  approved: {
    color: "bg-green-100 text-green-700 border-green-200",
    icon: CheckCircle,
    label: "Approved"
  },
  rejected: {
    color: "bg-red-100 text-red-700 border-red-200",
    icon: XCircle,
    label: "Changes Requested"
  },
  released: {
    color: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: DollarSign,
    label: "Payment Released"
  }
};

export default function ClientMilestoneReview({ order, onUpdate }) {
  const { toast } = useToast();
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [reviewAction, setReviewAction] = useState(null); // 'approve' or 'reject'
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const milestones = order.milestones || [];
  const pendingReview = milestones.filter(m => m.status === 'submitted').length;

  const handleApprove = async () => {
    setIsProcessing(true);
    try {
      const updatedMilestones = order.milestones.map(m =>
        m.id === selectedMilestone.id
          ? {
              ...m,
              status: 'approved',
              approved_at: new Date().toISOString()
            }
          : m
      );

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      // Notify freelancer
      try {
        const users = await base44.entities.User.list();
        const freelancer = users.find(u => u.email === order.seller_email);
        
        if (freelancer) {
          const notifications = freelancer.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "milestone_approved",
            title: "Milestone Approved! 🎉",
            message: `${order.buyer_name} approved ${selectedMilestone.title}. Payment will be released soon.`,
            link: "/Dashboard",
            created_at: new Date().toISOString(),
            read: false,
            metadata: {
              order_id: order.id,
              milestone_id: selectedMilestone.id
            }
          });

          await base44.entities.User.update(freelancer.id, {
            notifications: notifications.slice(0, 50)
          });

          // Send email
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: order.seller_email,
            subject: `Milestone Approved - ${order.item_name}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">✅ Milestone Approved!</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${order.seller_name},</p>
                  <p>Great news! ${order.buyer_name} has approved your work:</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <h3 style="margin: 0 0 10px 0; color: #1e293b;">${selectedMilestone.title}</h3>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Job:</strong> ${order.item_name}</p>
                    <p style="margin: 5px 0; color: #10b981; font-size: 24px; font-weight: bold;">$${((selectedMilestone.amount_cents || 0) / 100).toFixed(2)}</p>
                  </div>

                  <div style="background: #fef3c7; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 0; color: #78350f;"><strong>💰 Payment Processing:</strong></p>
                    <p style="margin: 10px 0 0 0; color: #78350f; font-size: 14px;">
                      Your payment will be released shortly. After the 5% platform fee, you'll receive $${(((selectedMilestone.amount_cents || 0) * 0.95) / 100).toFixed(2)}.
                    </p>
                  </div>

                  <div style="text-align: center; margin-top: 30px;">
                    <p style="color: #64748b; font-size: 14px;">Keep up the great work!</p>
                  </div>
                </div>
              </div>
            `
          });
        }
      } catch (error) {
        console.error("Error sending notification:", error);
      }

      toast({
        title: "Milestone Approved ✅",
        description: "Payment will be processed for release"
      });

      setShowReviewModal(false);
      setSelectedMilestone(null);
      onUpdate();
    } catch (error) {
      console.error("Approval error:", error);
      toast({
        title: "Approval Failed",
        description: "Failed to approve milestone. Please try again.",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for requesting changes",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updatedMilestones = order.milestones.map(m =>
        m.id === selectedMilestone.id
          ? {
              ...m,
              status: 'rejected',
              rejected_at: new Date().toISOString(),
              rejection_reason: rejectionReason
            }
          : m
      );

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      // Notify freelancer
      try {
        const users = await base44.entities.User.list();
        const freelancer = users.find(u => u.email === order.seller_email);
        
        if (freelancer) {
          const notifications = freelancer.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "milestone_rejected",
            title: "Changes Requested",
            message: `${order.buyer_name} requested changes for ${selectedMilestone.title}`,
            link: "/Dashboard",
            created_at: new Date().toISOString(),
            read: false,
            metadata: {
              order_id: order.id,
              milestone_id: selectedMilestone.id
            }
          });

          await base44.entities.User.update(freelancer.id, {
            notifications: notifications.slice(0, 50)
          });

          // Send email
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: order.seller_email,
            subject: `Changes Requested - ${order.item_name}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">📝 Changes Requested</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${order.seller_name},</p>
                  <p>${order.buyer_name} reviewed your work and requested some changes:</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <h3 style="margin: 0 0 10px 0; color: #1e293b;">${selectedMilestone.title}</h3>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Job:</strong> ${order.item_name}</p>
                  </div>

                  <div style="background: #fef3c7; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 0 0 10px 0; color: #78350f; font-weight: bold;">Feedback:</p>
                    <p style="margin: 0; color: #78350f;">${rejectionReason}</p>
                  </div>

                  <div style="text-align: center; margin-top: 30px;">
                    <p style="color: #64748b; font-size: 14px;">Make the requested changes and resubmit when ready</p>
                  </div>
                </div>
              </div>
            `
          });
        }
      } catch (error) {
        console.error("Error sending notification:", error);
      }

      toast({
        title: "Feedback Sent",
        description: "The freelancer will revise and resubmit"
      });

      setShowReviewModal(false);
      setSelectedMilestone(null);
      setRejectionReason("");
      onUpdate();
    } catch (error) {
      console.error("Rejection error:", error);
      toast({
        title: "Failed to Send Feedback",
        description: "Failed to request changes. Please try again.",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  return (
    <div className="space-y-6">
      {/* Pending Review Alert */}
      {pendingReview > 0 && (
        <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-purple-600" />
              <div>
                <p className="font-bold text-purple-900">
                  {pendingReview} milestone{pendingReview > 1 ? 's' : ''} awaiting your review
                </p>
                <p className="text-sm text-purple-700">
                  Review and approve to release payment
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Milestones List */}
      <div className="space-y-4">
        {milestones.map((milestone, idx) => {
          const config = statusConfig[milestone.status] || statusConfig.pending;
          const StatusIcon = config.icon;
          const needsReview = milestone.status === 'submitted';

          return (
            <motion.div
              key={milestone.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className={`border-2 ${config.color} ${needsReview ? 'ring-2 ring-purple-400' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-lg text-slate-900">
                          {idx + 1}. {milestone.title}
                        </h4>
                        <Badge className={config.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {config.label}
                        </Badge>
                        {needsReview && (
                          <Badge className="bg-purple-600 text-white animate-pulse">
                            Review Required
                          </Badge>
                        )}
                      </div>

                      {milestone.description && (
                        <p className="text-slate-600 text-sm mb-3">{milestone.description}</p>
                      )}

                      <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                        <span className="flex items-center gap-1 font-semibold">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          ${((milestone.amount_cents || 0) / 100).toFixed(2)}
                        </span>
                        <span className="text-slate-500">
                          ({milestone.percentage}% of total)
                        </span>
                      </div>

                      {/* Deliverable Info */}
                      {milestone.status === 'submitted' && (
                        <div className="mt-3 p-4 bg-purple-50 border border-purple-200 rounded-lg space-y-3">
                          <div>
                            <p className="text-sm font-semibold text-purple-900 mb-2">Deliverable Notes:</p>
                            <p className="text-sm text-purple-700 whitespace-pre-wrap">
                              {milestone.deliverable_notes || 'No notes provided'}
                            </p>
                          </div>
                          {milestone.deliverable_url && (
                            <a
                              href={milestone.deliverable_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 font-semibold"
                            >
                              <Download className="w-4 h-4" />
                              Download Deliverable
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}

                      {/* Approved/Released Info */}
                      {(milestone.status === 'approved' || milestone.status === 'released') && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-700 font-semibold">
                            {milestone.status === 'released' 
                              ? '✅ Payment Released' 
                              : '✅ Approved - Payment processing'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Review Actions */}
                  {needsReview && (
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        onClick={() => {
                          setSelectedMilestone(milestone);
                          setReviewAction('approve');
                          setShowReviewModal(true);
                        }}
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve & Release Payment
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedMilestone(milestone);
                          setReviewAction('reject');
                          setRejectionReason("");
                          setShowReviewModal(true);
                        }}
                        variant="outline"
                        className="border-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Request Changes
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Review Modal */}
      <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {reviewAction === 'approve' ? 'Approve Milestone' : 'Request Changes'}
            </DialogTitle>
            <DialogDescription>
              {selectedMilestone?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-slate-700">Payment Amount:</span>
                <span className="text-2xl font-bold text-green-600">
                  ${((selectedMilestone?.amount_cents || 0) / 100).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-600">After 5% platform fee:</span>
                <span className="font-semibold text-slate-900">
                  ${(((selectedMilestone?.amount_cents || 0) * 0.95) / 100).toFixed(2)}
                </span>
              </div>
            </div>

            {reviewAction === 'approve' ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-green-900 mb-1">
                      Approve This Milestone?
                    </p>
                    <p className="text-sm text-green-700">
                      Payment will be released to the freelancer. This action cannot be undone.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <Label htmlFor="rejection-reason">Feedback for Freelancer *</Label>
                  <Textarea
                    id="rejection-reason"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain what needs to be changed or improved..."
                    rows={5}
                    className="mt-2"
                  />
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800">
                      The freelancer will revise their work based on your feedback and resubmit for review.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowReviewModal(false);
                setSelectedMilestone(null);
                setRejectionReason("");
              }}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={reviewAction === 'approve' ? handleApprove : handleReject}
              disabled={isProcessing}
              className={
                reviewAction === 'approve'
                  ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                  : "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700"
              }
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : reviewAction === 'approve' ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve & Release Payment
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Send Feedback
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}