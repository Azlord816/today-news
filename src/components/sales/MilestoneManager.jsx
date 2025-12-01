import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { 
  CheckCircle, Clock, AlertTriangle, XCircle, Upload, FileText 
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function MilestoneManager({ order, currentUser, isAdmin, onRefresh }) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [deliverableUrl, setDeliverableUrl] = useState("");
  const [deliverableNotes, setDeliverableNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");

  const isFreelancer = currentUser && currentUser.email === order.seller_email;
  const isClient = currentUser && currentUser.email === order.buyer_email;

  const milestones = order.milestones || [];
  const completedMilestones = milestones.filter(m => m.status === 'released').length;
  const progress = milestones.length > 0 ? (completedMilestones / milestones.length) * 100 : 0;

  const totalAmount = milestones.reduce((sum, m) => sum + (m.amount_cents || 0), 0);
  const releasedAmount = milestones
    .filter(m => m.status === 'released')
    .reduce((sum, m) => sum + (m.amount_cents || 0), 0);

  const getMilestoneStatusConfig = (status) => {
    const configs = {
      pending: { color: "bg-slate-100 text-slate-700", icon: Clock, label: "Pending" },
      in_progress: { color: "bg-blue-100 text-blue-700", icon: Clock, label: "In Progress" },
      submitted: { color: "bg-amber-100 text-amber-700", icon: AlertTriangle, label: "Submitted" },
      approved: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Approved" },
      rejected: { color: "bg-red-100 text-red-700", icon: XCircle, label: "Rejected" },
      released: { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle, label: "Released" }
    };
    return configs[status] || configs.pending;
  };

  const handleSubmitDeliverable = async (milestoneId) => {
    if (!deliverableUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please provide a deliverable URL",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updatedMilestones = milestones.map(m => {
        if (m.id === milestoneId) {
          return {
            ...m,
            status: 'submitted',
            deliverable_url: deliverableUrl,
            deliverable_notes: deliverableNotes,
            submitted_at: new Date().toISOString()
          };
        }
        return m;
      });

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      toast({
        title: "Deliverable Submitted ✅",
        description: "Client will review your work",
      });

      setSelectedMilestone(null);
      setDeliverableUrl("");
      setDeliverableNotes("");
      await onRefresh();
    } catch (error) {
      console.error("Error submitting deliverable:", error);
      toast({
        title: "Error",
        description: "Failed to submit deliverable",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleApproveMilestone = async (milestoneId) => {
    setIsProcessing(true);
    try {
      const milestone = milestones.find(m => m.id === milestoneId);
      const updatedMilestones = milestones.map(m => {
        if (m.id === milestoneId) {
          return {
            ...m,
            status: 'approved',
            approved_at: new Date().toISOString()
          };
        }
        return m;
      });

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones,
        escrow_status: 'release_pending'
      });

      // If admin, also release funds immediately
      if (isAdmin) {
        await handleReleaseMilestone(milestoneId);
        return;
      }

      toast({
        title: "Milestone Approved ✅",
        description: "Funds will be released to freelancer",
      });

      await onRefresh();
    } catch (error) {
      console.error("Error approving milestone:", error);
      toast({
        title: "Error",
        description: "Failed to approve milestone",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleRejectMilestone = async (milestoneId) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a rejection reason",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updatedMilestones = milestones.map(m => {
        if (m.id === milestoneId) {
          return {
            ...m,
            status: 'rejected',
            rejected_at: new Date().toISOString(),
            rejection_reason: rejectionReason
          };
        }
        return m;
      });

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      toast({
        title: "Milestone Rejected",
        description: "Freelancer has been notified",
      });

      setSelectedMilestone(null);
      setRejectionReason("");
      await onRefresh();
    } catch (error) {
      console.error("Error rejecting milestone:", error);
      toast({
        title: "Error",
        description: "Failed to reject milestone",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleReleaseMilestone = async (milestoneId) => {
    setIsProcessing(true);
    try {
      const milestone = milestones.find(m => m.id === milestoneId);
      const updatedMilestones = milestones.map(m => {
        if (m.id === milestoneId) {
          return {
            ...m,
            status: 'released',
            released_at: new Date().toISOString()
          };
        }
        return m;
      });

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      // Create ledger entry
      await base44.entities.LedgerEntry.create({
        account_type: 'seller',
        account_owner_email: order.seller_email,
        order_id: order.id,
        amount_cents: milestone.amount_cents,
        entry_type: 'seller_payout',
        description: `Milestone payment released: ${milestone.title}`,
        reference_id: milestoneId,
        status: 'completed'
      });

      toast({
        title: "Funds Released ✅",
        description: `$${(milestone.amount_cents / 100).toFixed(2)} released to freelancer`,
      });

      await onRefresh();
    } catch (error) {
      console.error("Error releasing milestone:", error);
      toast({
        title: "Error",
        description: "Failed to release funds",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  return (
    <Card className="border-2 border-purple-200 bg-purple-50/30">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Job Milestones</span>
          <Badge className="bg-purple-100 text-purple-700">
            {completedMilestones} / {milestones.length} Completed
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-700">Overall Progress</span>
            <span className="font-bold text-purple-700">{progress.toFixed(0)}%</span>
          </div>
          <Progress value={progress} className="h-3" />
          <div className="flex justify-between text-xs text-slate-600 mt-2">
            <span>Released: ${(releasedAmount / 100).toFixed(2)}</span>
            <span>Total: ${(totalAmount / 100).toFixed(2)}</span>
          </div>
        </div>

        {/* Milestones List */}
        <div className="space-y-3">
          {milestones.map((milestone, idx) => {
            const statusConfig = getMilestoneStatusConfig(milestone.status);
            const StatusIcon = statusConfig.icon;

            return (
              <Card key={milestone.id} className="border-2">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-slate-900">{milestone.title}</h4>
                        <Badge className={statusConfig.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </div>
                      {milestone.description && (
                        <p className="text-sm text-slate-600 mb-2">{milestone.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-bold text-green-600">
                          ${(milestone.amount_cents / 100).toFixed(2)}
                        </span>
                        <span className="text-slate-600">
                          {milestone.percentage}% of total
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Deliverable Info */}
                  {milestone.deliverable_url && (
                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 mb-3">
                      <div className="flex items-start gap-2">
                        <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-blue-900 mb-1">Deliverable Submitted</p>
                          <a 
                            href={milestone.deliverable_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline break-all"
                          >
                            {milestone.deliverable_url}
                          </a>
                          {milestone.deliverable_notes && (
                            <p className="text-xs text-blue-700 mt-1">{milestone.deliverable_notes}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Rejection Reason */}
                  {milestone.status === 'rejected' && milestone.rejection_reason && (
                    <div className="p-3 bg-red-50 rounded-lg border border-red-200 mb-3">
                      <p className="text-sm font-semibold text-red-900 mb-1">Rejected</p>
                      <p className="text-sm text-red-700">{milestone.rejection_reason}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    {/* Freelancer: Submit Deliverable */}
                    {isFreelancer && ['pending', 'in_progress', 'rejected'].includes(milestone.status) && (
                      <>
                        {selectedMilestone === milestone.id ? (
                          <div className="w-full space-y-2">
                            <Input
                              placeholder="Deliverable URL (e.g., Google Drive link)"
                              value={deliverableUrl}
                              onChange={(e) => setDeliverableUrl(e.target.value)}
                            />
                            <Textarea
                              placeholder="Notes about your work..."
                              value={deliverableNotes}
                              onChange={(e) => setDeliverableNotes(e.target.value)}
                              rows={2}
                            />
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSubmitDeliverable(milestone.id)}
                                disabled={isProcessing}
                                size="sm"
                                className="flex-1"
                              >
                                Submit
                              </Button>
                              <Button
                                onClick={() => {
                                  setSelectedMilestone(null);
                                  setDeliverableUrl("");
                                  setDeliverableNotes("");
                                }}
                                variant="outline"
                                size="sm"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            onClick={() => setSelectedMilestone(milestone.id)}
                            size="sm"
                            className="w-full"
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Submit Deliverable
                          </Button>
                        )}
                      </>
                    )}

                    {/* Client: Approve/Reject */}
                    {(isClient || isAdmin) && milestone.status === 'submitted' && (
                      <>
                        {selectedMilestone === milestone.id ? (
                          <div className="w-full space-y-2">
                            <Textarea
                              placeholder="Reason for rejection..."
                              value={rejectionReason}
                              onChange={(e) => setRejectionReason(e.target.value)}
                              rows={2}
                            />
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleRejectMilestone(milestone.id)}
                                disabled={isProcessing}
                                variant="destructive"
                                size="sm"
                                className="flex-1"
                              >
                                Reject
                              </Button>
                              <Button
                                onClick={() => {
                                  setSelectedMilestone(null);
                                  setRejectionReason("");
                                }}
                                variant="outline"
                                size="sm"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2 w-full">
                            <Button
                              onClick={() => handleApproveMilestone(milestone.id)}
                              disabled={isProcessing}
                              size="sm"
                              className="flex-1 bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Approve
                            </Button>
                            <Button
                              onClick={() => setSelectedMilestone(milestone.id)}
                              variant="destructive"
                              size="sm"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </>
                    )}

                    {/* Admin: Release Approved Milestone */}
                    {isAdmin && milestone.status === 'approved' && (
                      <Button
                        onClick={() => handleReleaseMilestone(milestone.id)}
                        disabled={isProcessing}
                        size="sm"
                        className="w-full bg-purple-600 hover:bg-purple-700"
                      >
                        Release ${(milestone.amount_cents / 100).toFixed(2)}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}