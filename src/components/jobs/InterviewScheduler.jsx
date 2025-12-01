
import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, Calendar, Clock, Users, Send, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { createPageUrl } from "@/utils";

export default function InterviewScheduler({ job, applications, onClose, onScheduled }) {
  const { toast } = useToast();
  const [selectedApplicants, setSelectedApplicants] = useState([]);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [interviewLocation, setInterviewLocation] = useState("");
  const [interviewNotes, setInterviewNotes] = useState("");
  const [isScheduling, setIsScheduling] = useState(false);

  const pendingApplications = applications.filter(app => 
    app.status === 'pending' || app.status === 'reviewing'
  );

  const toggleApplicant = (email) => {
    if (selectedApplicants.includes(email)) {
      setSelectedApplicants(selectedApplicants.filter(e => e !== email));
    } else {
      setSelectedApplicants([...selectedApplicants, email]);
    }
  };

  const handleScheduleInterviews = async () => {
    if (selectedApplicants.length === 0) {
      toast({
        title: "No Applicants Selected",
        description: "Please select at least one applicant to interview",
        variant: "destructive"
      });
      return;
    }

    if (!interviewDate || !interviewTime) {
      toast({
        title: "Missing Information",
        description: "Please set interview date and time",
        variant: "destructive"
      });
      return;
    }

    setIsScheduling(true);
    try {
      const interviewDateTime = `${interviewDate}T${interviewTime}:00`;

      // Update job applications with interview info
      const updatedApplications = applications.map(app => {
        if (selectedApplicants.includes(app.freelancer_email)) {
          return {
            ...app,
            status: 'interview',
            interview_scheduled: true,
            interview_date: interviewDateTime,
            interview_location: interviewLocation,
            interview_notes: interviewNotes,
            interview_response: 'pending' // NEW: Track candidate response
          };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      // Send email + in-app notifications to selected applicants
      const users = await base44.entities.User.list(); // Fetch all users once to avoid multiple calls in loop
      
      for (const email of selectedApplicants) {
        const applicant = applications.find(app => app.freelancer_email === email);
        if (!applicant) continue;

        try {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: email,
            subject: `Interview Scheduled: ${job.title}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">📅 Interview Scheduled!</h1>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${applicant.freelancer_name},</p>
                  <p>Good news! The employer would like to interview you for the <strong>${job.title}</strong> position.</p>
                  
                  <div style="background: #eff6ff; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 5px 0; color: #1e40af;"><strong>📅 Date:</strong> ${format(new Date(interviewDateTime), 'PPP')}</p>
                    <p style="margin: 5px 0; color: #1e40af;"><strong>🕐 Time:</strong> ${format(new Date(interviewDateTime), 'p')}</p>
                    ${interviewLocation ? `<p style="margin: 5px 0; color: #1e40af;"><strong>📍 Location:</strong> ${interviewLocation}</p>` : ''}
                  </div>

                  ${interviewNotes ? `
                    <div style="background: #fef3c7; padding: 15px; border-radius: 12px; margin: 20px 0;">
                      <p style="margin: 0; color: #78350f;"><strong>📝 Additional Notes:</strong></p>
                      <p style="margin: 10px 0 0 0; color: #78350f;">${interviewNotes}</p>
                    </div>
                  ` : ''}

                  <p style="margin-top: 20px;">Please check your account to confirm your availability.</p>
                  <p style="color: #64748b;">Good luck!</p>
                </div>
              </div>
            `
          });

          // FIXED: Add in-app notification
          const candidate = users.find(u => u.email === applicant.freelancer_email);
          if (candidate) {
            // Ensure notifications array exists and is mutable
            const notifications = Array.isArray(candidate.notifications) ? [...candidate.notifications] : [];
            notifications.unshift({
              id: Date.now().toString() + Math.random(), // Generate a unique ID for the notification
              type: "interview_scheduled",
              title: "📅 Interview Scheduled",
              message: `Interview for ${job.title} on ${format(new Date(interviewDateTime), 'PPP')}`,
              link: createPageUrl("FreelancerJobsDashboard"),
              created_at: new Date().toISOString(),
              read: false,
              metadata: {
                job_id: job.id,
                job_title: job.title, // Add job title for more context
                interview_date: interviewDateTime,
                interview_location: interviewLocation
              }
            });

            await base44.entities.User.update(candidate.id, {
              notifications: notifications.slice(0, 50) // Keep the latest 50 notifications
            });
          }
        } catch (notificationError) {
          console.error("Error sending interview email or in-app notification:", notificationError);
        }
      }

      toast({
        title: "Interviews Scheduled ✅",
        description: `${selectedApplicants.length} applicants notified`
      });

      onScheduled();
    } catch (error) {
      console.error("Error scheduling interviews:", error);
      toast({
        title: "Error",
        description: "Failed to schedule interviews",
        variant: "destructive"
      });
    }
    setIsScheduling(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="border-b bg-gradient-to-r from-indigo-50 to-purple-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                  Schedule Interviews
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">
                  Select applicants and set interview details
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

          <CardContent className="p-6 space-y-6">
            {/* Select Applicants */}
            <div>
              <Label className="text-base font-semibold mb-3 block">
                Select Applicants to Interview ({selectedApplicants.length} selected)
              </Label>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {pendingApplications.length === 0 ? (
                  <p className="text-sm text-slate-600 text-center py-8">No pending applications</p>
                ) : (
                  pendingApplications.map((app, idx) => {
                    const isSelected = selectedApplicants.includes(app.freelancer_email);
                    const score = app.ai_analysis?.overall_score || 0;
                    
                    return (
                      <button
                        key={idx}
                        onClick={() => toggleApplicant(app.freelancer_email)}
                        className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                          isSelected 
                            ? 'bg-indigo-50 border-indigo-300' 
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-bold text-slate-900 mb-1">{app.freelancer_name}</h4>
                            <p className="text-xs text-slate-600">{app.freelancer_email}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={
                              score >= 80 ? "bg-green-100 text-green-700" :
                              score >= 60 ? "bg-blue-100 text-blue-700" :
                              "bg-amber-100 text-amber-700"
                            }>
                              {score}/100
                            </Badge>
                            {isSelected && (
                              <CheckCircle className="w-5 h-5 text-indigo-600" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Interview Details */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="interview-date">Interview Date *</Label>
                <Input
                  id="interview-date"
                  type="date"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="mt-2"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="interview-time">Interview Time *</Label>
                <Input
                  id="interview-time"
                  type="time"
                  value={interviewTime}
                  onChange={(e) => setInterviewTime(e.target.value)}
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="interview-location">Location / Meeting Link</Label>
              <Input
                id="interview-location"
                value={interviewLocation}
                onChange={(e) => setInterviewLocation(e.target.value)}
                placeholder="Office address or Zoom/Meet link"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="interview-notes">Additional Notes (Optional)</Label>
              <Textarea
                id="interview-notes"
                value={interviewNotes}
                onChange={(e) => setInterviewNotes(e.target.value)}
                placeholder="What to prepare, what to bring, etc."
                rows={3}
                className="mt-2"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1"
                disabled={isScheduling}
              >
                Cancel
              </Button>
              <Button
                onClick={handleScheduleInterviews}
                disabled={isScheduling || selectedApplicants.length === 0 || !interviewDate || !interviewTime}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {isScheduling ? 'Scheduling...' : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Schedule {selectedApplicants.length} Interview{selectedApplicants.length !== 1 ? 's' : ''}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
