
import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, Award, CheckCircle, XCircle, Star, FileText, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";

export default function FreelanceSelectionPanel({ job, applications, onClose, onHire }) {
  const { toast } = useToast();
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const proposalSubmitted = applications.filter(app => 
    app.status === 'proposal_submitted' || app.proposal
  );

  const handleReject = async (applicant) => {
    if (!confirm(`Reject ${applicant.freelancer_name}'s application?`)) return;

    setIsProcessing(true);
    try {
      const updatedApplications = applications.map(app => {
        if (app.freelancer_email === applicant.freelancer_email) {
          return { ...app, status: 'rejected', rejected_at: new Date().toISOString() };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      // Send notification
      try {
        const users = await base44.entities.User.list();
        const freelancer = users.find(u => u.email === applicant.freelancer_email);
        
        if (freelancer) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: applicant.freelancer_email,
            subject: `Application Update: ${job.title}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <p>Hi ${applicant.freelancer_name},</p>
                <p>Thank you for your interest in <strong>${job.title}</strong>.</p>
                <p>After careful review, we've decided to move forward with other candidates at this time.</p>
                <p>We appreciate your time and wish you the best in your job search!</p>
              </div>
            `
          });

          const notifications = freelancer.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "application_rejected",
            title: "Application Update",
            message: `Your application for ${job.title} was not selected`,
            link: "/FreelancerJobsDashboard",
            created_at: new Date().toISOString(),
            read: false
          });

          await base44.entities.User.update(freelancer.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (error) {
        console.error("Error sending rejection notification:", error);
      }

      toast({
        title: "Application Rejected",
        description: "Freelancer has been notified"
      });

      onClose();
    } catch (error) {
      console.error("Error rejecting:", error);
      toast({
        title: "Error",
        description: "Failed to reject application",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="border-b bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Award className="w-6 h-6 text-green-600" />
                  Final Selection - Choose Freelancer
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">
                  Review proposals and select the best freelancer for {job.title}
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-4">
            {proposalSubmitted.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No proposals submitted yet</p>
                <p className="text-sm text-slate-500 mt-2">
                  Freelancers will submit their proposals in step 2
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {proposalSubmitted.map((app, idx) => (
                  <Card key={idx} className="border-2 hover:shadow-lg transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-bold text-lg text-slate-900">
                              {app.freelancer_name}
                            </h4>
                            {app.ai_analysis && (
                              <Badge className={
                                app.ai_analysis.overall_score >= 80 ? "bg-green-100 text-green-700" :
                                app.ai_analysis.overall_score >= 60 ? "bg-blue-100 text-blue-700" :
                                "bg-amber-100 text-amber-700"
                              }>
                                AI Score: {app.ai_analysis.overall_score}/100
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mb-3">{app.freelancer_email}</p>

                          {/* Proposal Content */}
                          <div className="p-4 bg-slate-50 rounded-xl mb-4">
                            <h5 className="font-semibold text-slate-900 mb-2">Proposal:</h5>
                            <p className="text-sm text-slate-700 whitespace-pre-line">{app.proposal}</p>
                          </div>

                          {/* Attachments */}
                          {app.proposal_attachments && app.proposal_attachments.length > 0 && (
                            <div className="mb-4">
                              <h5 className="font-semibold text-slate-900 mb-2 text-sm">Attachments:</h5>
                              <div className="space-y-2">
                                {app.proposal_attachments.map((att, i) => (
                                  <a
                                    key={i}
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block p-2 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                                  >
                                    <p className="text-xs text-blue-900 underline">{att.name}</p>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* AI Analysis Summary */}
                          {app.ai_analysis?.key_strengths && (
                            <div className="p-3 bg-green-50 rounded-lg mb-3">
                              <p className="text-xs font-semibold text-green-700 mb-1">✅ Key Strengths:</p>
                              <ul className="space-y-1">
                                {app.ai_analysis.key_strengths.slice(0, 3).map((strength, i) => (
                                  <li key={i} className="text-xs text-green-800">
                                    • {strength}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <Button
                          onClick={() => onHire(app)}
                          className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                          disabled={isProcessing}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Select & Hire
                        </Button>
                        <Button
                          onClick={() => handleReject(app)}
                          variant="outline"
                          className="border-2 border-red-200 text-red-600 hover:bg-red-50"
                          disabled={isProcessing}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
