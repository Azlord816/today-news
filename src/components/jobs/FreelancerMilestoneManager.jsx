import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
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
  CheckCircle, Clock, Upload, FileText, DollarSign,
  AlertCircle, XCircle, Send, Loader2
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
    icon: Send,
    label: "Submitted"
  },
  approved: {
    color: "bg-green-100 text-green-700 border-green-200",
    icon: CheckCircle,
    label: "Approved"
  },
  rejected: {
    color: "bg-red-100 text-red-700 border-red-200",
    icon: XCircle,
    label: "Needs Revision"
  },
  released: {
    color: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: DollarSign,
    label: "Paid"
  }
};

export default function FreelancerMilestoneManager({ order, onUpdate }) {
  const { toast } = useToast();
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deliverableUrl, setDeliverableUrl] = useState("");
  const [deliverableNotes, setDeliverableNotes] = useState("");

  const milestones = order.milestones || [];
  const completedMilestones = milestones.filter(m => m.status === 'released').length;
  const progressPercentage = milestones.length > 0 ? (completedMilestones / milestones.length) * 100 : 0;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setDeliverableUrl(file_url);
      toast({
        title: "File Uploaded",
        description: "Your deliverable has been uploaded successfully"
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload file. Please try again.",
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  const handleSubmitDeliverable = async () => {
    if (!deliverableUrl.trim() && !deliverableNotes.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide either a deliverable file or notes",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedMilestones = order.milestones.map(m =>
        m.id === selectedMilestone.id
          ? {
              ...m,
              status: 'submitted',
              deliverable_url: deliverableUrl,
              deliverable_notes: deliverableNotes,
              submitted_at: new Date().toISOString()
            }
          : m
      );

      await base44.entities.Order.update(order.id, {
        milestones: updatedMilestones
      });

      // Notify client
      try {
        const users = await base44.entities.User.list();
        const client = users.find(u => u.email === order.buyer_email);
        
        if (client) {
          const notifications = client.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "milestone_submitted",
            title: "Milestone Submitted for Review",
            message: `${order.seller_name} submitted ${selectedMilestone.title} for ${order.item_name}`,
            link: `/OrderManagement?orderId=${order.id}`,
            created_at: new Date().toISOString(),
            read: false,
            metadata: {
              order_id: order.id,
              milestone_id: selectedMilestone.id
            }
          });

          await base44.entities.User.update(client.id, {
            notifications: notifications.slice(0, 50)
          });

          // Send email
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: order.buyer_email,
            subject: `Milestone Submitted - ${order.item_name}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">📦 Milestone Submitted</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${order.buyer_name},</p>
                  <p>${order.seller_name} has submitted a milestone for your review:</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <h3 style="margin: 0 0 10px 0; color: #1e293b;">${selectedMilestone.title}</h3>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Job:</strong> ${order.item_name}</p>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Amount:</strong> $${((selectedMilestone.amount_cents || 0) / 100).toFixed(2)}</p>
                    ${deliverableNotes ? `<p style="margin: 10px 0 0 0; color: #64748b;"><strong>Notes:</strong><br/>${deliverableNotes}</p>` : ''}
                  </div>

                  <div style="text-align: center; margin-top: 30px;">
                    <p style="color: #64748b; font-size: 14px;">Please review and approve or request changes</p>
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
        title: "Milestone Submitted! 🎉",
        description: "The client will review your work"
      });

      setShowSubmitModal(false);
      setSelectedMilestone(null);
      setDeliverableUrl("");
      setDeliverableNotes("");
      onUpdate();
    } catch (error) {
      console.error("Submit error:", error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit deliverable. Please try again.",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-indigo-900 text-lg">Overall Progress</h3>
              <p className="text-sm text-indigo-700">
                {completedMilestones} of {milestones.length} milestones completed
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-indigo-600">
                {progressPercentage.toFixed(0)}%
              </p>
              <p className="text-xs text-indigo-700">Complete</p>
            </div>
          </div>
          <Progress value={progressPercentage} className="h-3" />
        </CardContent>
      </Card>

      {/* Milestones List */}
      <div className="space-y-4">
        {milestones.map((milestone, idx) => {
          const config = statusConfig[milestone.status] || statusConfig.pending;
          const StatusIcon = config.icon;
          const canSubmit = milestone.status === 'pending' || milestone.status === 'in_progress' || milestone.status === 'rejected';

          return (
            <motion.div
              key={milestone.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className={`border-2 ${config.color}`}>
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
                      </div>

                      {milestone.description && (
                        <p className="text-slate-600 text-sm mb-3">{milestone.description}</p>
                      )}

                      <div className="flex items-center gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1 font-semibold">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          ${((milestone.amount_cents || 0) / 100).toFixed(2)}
                        </span>
                        <span className="text-slate-500">
                          ({milestone.percentage}% of total)
                        </span>
                      </div>

                      {/* Rejection Reason */}
                      {milestone.status === 'rejected' && milestone.rejection_reason && (
                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex gap-2">
                            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm font-semibold text-red-900">Changes Requested:</p>
                              <p className="text-sm text-red-700 mt-1">{milestone.rejection_reason}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Submitted Info */}
                      {milestone.status === 'submitted' && (
                        <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                          <p className="text-sm text-purple-700">
                            ⏳ Waiting for client review...
                          </p>
                        </div>
                      )}

                      {/* Approved Info */}
                      {milestone.status === 'approved' && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-700">
                            ✅ Approved! Payment will be released soon.
                          </p>
                        </div>
                      )}

                      {/* Released Info */}
                      {milestone.status === 'released' && (
                        <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                          <p className="text-sm text-emerald-700 font-semibold">
                            💰 Payment Released!
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {canSubmit && (
                    <Button
                      onClick={() => {
                        setSelectedMilestone(milestone);
                        setDeliverableUrl(milestone.deliverable_url || "");
                        setDeliverableNotes(milestone.deliverable_notes || "");
                        setShowSubmitModal(true);
                      }}
                      className="w-full md:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {milestone.status === 'rejected' ? 'Resubmit Work' : 'Submit Deliverable'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Submit Deliverable Modal */}
      <Dialog open={showSubmitModal} onOpenChange={setShowSubmitModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Submit Deliverable</DialogTitle>
            <DialogDescription>
              {selectedMilestone?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            <div className="p-4 bg-indigo-50 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-indigo-900">Milestone Payment:</span>
                <span className="text-2xl font-bold text-indigo-600">
                  ${((selectedMilestone?.amount_cents || 0) / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor="file-upload">Upload Deliverable File</Label>
              <div className="mt-2">
                <Input
                  id="file-upload"
                  type="file"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="cursor-pointer"
                />
                {isUploading && (
                  <div className="flex items-center gap-2 mt-2 text-sm text-slate-600">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </div>
                )}
                {deliverableUrl && !isUploading && (
                  <div className="flex items-center gap-2 mt-2 text-sm text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    File uploaded successfully
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Deliverable Notes *</Label>
              <Textarea
                id="notes"
                value={deliverableNotes}
                onChange={(e) => setDeliverableNotes(e.target.value)}
                placeholder="Describe what you've completed, any notes for the client..."
                rows={5}
                className="mt-2"
              />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800">
                  The client will review your work. Payment will be released once approved.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSubmitModal(false);
                setSelectedMilestone(null);
                setDeliverableUrl("");
                setDeliverableNotes("");
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitDeliverable}
              disabled={isSubmitting || isUploading}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit for Review
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}