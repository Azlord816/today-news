import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Award, DollarSign, Calendar, MapPin } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { createPageUrl } from "@/utils";

export default function CandidateOfferCard({ job, myApplication, onUpdate }) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAcceptOffer = async () => {
    if (!confirm(`Accept the offer for ${job.title}?`)) return;

    setIsProcessing(true);
    try {
      const updatedApplications = (job.applications || []).map(app => {
        if (app.freelancer_email === myApplication.freelancer_email) {
          return {
            ...app,
            status: 'accepted',
            offer_accepted_at: new Date().toISOString()
          };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications,
        status: 'offer_accepted'
      });

      // Send notification to job owner
      try {
        const users = await base44.entities.User.list();
        const jobOwner = users.find(u => u.email === job.created_by);
        
        if (jobOwner) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: job.created_by,
            subject: `✅ Offer Accepted: ${job.title}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">✅ Offer Accepted!</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Great news!</p>
                  <p><strong>${myApplication.freelancer_name}</strong> has accepted your offer for the <strong>${job.title}</strong> position.</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 5px 0; color: #64748b;"><strong>Candidate:</strong> ${myApplication.freelancer_name}</p>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Email:</strong> ${myApplication.freelancer_email}</p>
                  </div>

                  <p>Next steps will be communicated shortly.</p>
                </div>
              </div>
            `
          });

          const notifications = jobOwner.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "offer_accepted",
            title: "✅ Offer Accepted!",
            message: `${myApplication.freelancer_name} accepted your offer for ${job.title}`,
            link: createPageUrl("JobDetail") + "?id=" + job.id,
            created_at: new Date().toISOString(),
            read: false,
            metadata: { job_id: job.id }
          });

          await base44.entities.User.update(jobOwner.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (error) {
        console.error("Error sending acceptance notification:", error);
      }

      toast({
        title: "Offer Accepted! 🎉",
        description: "The employer has been notified"
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error accepting offer:", error);
      toast({
        title: "Error",
        description: "Failed to accept offer",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleDeclineOffer = async () => {
    if (!confirm(`Decline the offer for ${job.title}?`)) return;

    setIsProcessing(true);
    try {
      const updatedApplications = (job.applications || []).map(app => {
        if (app.freelancer_email === myApplication.freelancer_email) {
          return {
            ...app,
            status: 'declined',
            offer_declined_at: new Date().toISOString()
          };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      // Send notification to job owner
      try {
        const users = await base44.entities.User.list();
        const jobOwner = users.find(u => u.email === job.created_by);
        
        if (jobOwner) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: job.created_by,
            subject: `Offer Declined: ${job.title}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <p>Unfortunately, <strong>${myApplication.freelancer_name}</strong> has declined your offer for the <strong>${job.title}</strong> position.</p>
                <p>You may want to consider making an offer to another candidate.</p>
              </div>
            `
          });

          const notifications = jobOwner.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "offer_declined",
            title: "Offer Declined",
            message: `${myApplication.freelancer_name} declined your offer for ${job.title}`,
            link: createPageUrl("JobDetail") + "?id=" + job.id,
            created_at: new Date().toISOString(),
            read: false,
            metadata: { job_id: job.id }
          });

          await base44.entities.User.update(jobOwner.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (error) {
        console.error("Error sending decline notification:", error);
      }

      toast({
        title: "Offer Declined",
        description: "The employer has been notified"
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error declining offer:", error);
      toast({
        title: "Error",
        description: "Failed to decline offer",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const isFullTimeJob = job && ["full_time", "part_time", "contract", "internship"].includes(job.job_type);

  return (
    <Card className="border-0 shadow-xl bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl">
          <Award className="w-6 h-6 text-green-600" />
          🎉 Job Offer Received!
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 bg-white rounded-xl">
          <h3 className="font-bold text-lg text-slate-900 mb-3">{job.title}</h3>
          
          {isFullTimeJob && job.salary_range && (
            <div className="mb-3">
              <p className="text-sm text-slate-600 mb-1">💰 Salary Range:</p>
              <p className="text-2xl font-bold text-green-600">
                ${job.salary_range.min?.toLocaleString()} - ${job.salary_range.max?.toLocaleString()}
              </p>
              <p className="text-xs text-slate-600 mt-1">Per {job.salary_range.period || 'year'}</p>
            </div>
          )}

          {job.company_name && (
            <div className="mb-3">
              <p className="text-sm text-slate-600 mb-1">🏢 Company:</p>
              <p className="font-semibold text-slate-900">{job.company_name}</p>
            </div>
          )}

          {job.job_location && (
            <div className="mb-3">
              <p className="text-sm text-slate-600 mb-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                Location:
              </p>
              <p className="font-semibold text-slate-900">{job.job_location}</p>
            </div>
          )}

          {job.work_schedule && (
            <div className="mb-3">
              <p className="text-sm text-slate-600 mb-1">📅 Schedule:</p>
              <p className="font-semibold text-slate-900">{job.work_schedule}</p>
            </div>
          )}

          <div className="p-3 bg-green-50 rounded-lg border border-green-200 mt-4">
            <p className="text-xs text-green-900">
              <strong>Offered on:</strong> {format(new Date(myApplication.offer_made_at), 'PPP')}
            </p>
          </div>
        </div>

        <div className="p-4 bg-amber-50 rounded-xl border-2 border-amber-200">
          <p className="text-sm font-semibold text-amber-900 mb-2">⏰ Action Required</p>
          <p className="text-sm text-amber-800">
            Please review the offer details and respond within 3-5 business days.
          </p>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleAcceptOffer}
            disabled={isProcessing}
            className="flex-1 h-14 text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
          >
            {isProcessing ? 'Processing...' : (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Accept Offer
              </>
            )}
          </Button>
          <Button
            onClick={handleDeclineOffer}
            disabled={isProcessing}
            variant="outline"
            className="flex-1 h-14 text-lg border-2 border-red-200 text-red-600 hover:bg-red-50"
          >
            {isProcessing ? 'Processing...' : (
              <>
                <XCircle className="w-5 h-5 mr-2" />
                Decline Offer
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}