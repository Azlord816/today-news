import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, Award, TrendingUp, AlertTriangle, CheckCircle, Star, Brain, Target, Users, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

export default function FinalizationDecisionPanel({ job, applications, onClose, onComplete }) {
  const [selectedTab, setSelectedTab] = useState("overview");
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const interviewedApplicants = applications.filter(app => app.status === 'interview' || app.interview_scheduled);
  
  const calculateFinalScore = (app) => {
    const aiScore = app.ai_analysis?.overall_score || 0;
    const experienceScore = app.ai_analysis?.experience_match || 0;
    return Math.round((aiScore * 0.6) + (experienceScore * 0.4));
  };

  const topCandidates = interviewedApplicants
    .map(app => ({ ...app, finalScore: calculateFinalScore(app) }))
    .sort((a, b) => b.finalScore - a.finalScore)
    .slice(0, 3);

  const sendCongratsMessageToChat = async (applicant, jobTitle, jobId) => {
    try {
      // Find or create conversation
      const allConversations = await base44.entities.Conversation.list();
      let conversation = allConversations.find(
        c => c.item_ref_id === jobId && 
             c.item_ref_type === 'job' &&
             c.visibility === 'public' &&
             c.channel_type === 'item_public'
      );

      if (!conversation) {
        conversation = await base44.entities.Conversation.create({
          channel_type: 'item_public',
          visibility: 'public',
          item_ref_type: 'job',
          item_ref_id: jobId,
          item_title: jobTitle,
          topic: `Discussion about ${jobTitle}`,
          state: 'open',
          participants: [],
          message_count: 0,
          last_message_at: new Date().toISOString()
        });
      }

      // Send congratulations message
      const congratsMessage = `🎉 **Congratulations ${applicant.freelancer_name}!** 🎉\n\nWe're excited to offer you the position for this role. Please check your notifications and email for offer details. Welcome to the team! 🚀`;

      await base44.entities.Message.create({
        conversation_id: conversation.id,
        sender_email: 'system@todaynews.com',
        sender_name: 'TodayNews System',
        item_id: jobId,
        item_type: 'job',
        item_title: jobTitle,
        message_text: congratsMessage,
        visibility: 'public'
      });

      // Update conversation
      await base44.entities.Conversation.update(conversation.id, {
        message_count: (conversation.message_count || 0) + 1,
        last_message_at: new Date().toISOString()
      });

      console.log("✅ Congrats message sent to live chat");
    } catch (error) {
      console.error("Error sending congrats message:", error);
      // Don't block the offer process if this fails
    }
  };

  const handleMakeOffer = async (applicant) => {
    if (!confirm(`Make an offer to ${applicant.freelancer_name}?`)) return;

    setIsProcessing(true);
    try {
      const updatedApplications = applications.map(app => {
        if (app.freelancer_email === applicant.freelancer_email) {
          return { 
            ...app, 
            status: 'offered',
            offer_made_at: new Date().toISOString()
          };
        } else if (app.status === 'interview') {
          return { ...app, status: 'rejected', rejected_at: new Date().toISOString() };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications,
        status: 'offer_made'
      });

      // Send offer email + notification
      try {
        const users = await base44.entities.User.list();
        const candidate = users.find(u => u.email === applicant.freelancer_email);
        
        if (candidate) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Jobs",
            to: applicant.freelancer_email,
            subject: `🎉 Job Offer: ${job.title}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0;">🎉 Congratulations!</h1>
                  <p style="color: white; margin: 10px 0 0 0; opacity: 0.9;">You've received a job offer</p>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                  <p>Hi ${applicant.freelancer_name},</p>
                  <p>We're excited to offer you the position for <strong>${job.title}</strong>!</p>
                  
                  <div style="background: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 5px 0; color: #64748b;"><strong>Position:</strong> ${job.title}</p>
                    <p style="margin: 5px 0; color: #64748b;"><strong>Company:</strong> ${job.company_name || 'TodayNews Client'}</p>
                    ${job.salary_range ? `<p style="margin: 5px 0; color: #64748b;"><strong>Salary:</strong> $${job.salary_range.min?.toLocaleString()} - $${job.salary_range.max?.toLocaleString()} per ${job.salary_range.period}</p>` : ''}
                  </div>

                  <p>Please log in to your account to review and respond to this offer.</p>
                </div>
              </div>
            `
          });

          const notifications = candidate.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "job_offer",
            title: "🎉 Job Offer Received!",
            message: `You received an offer for ${job.title}`,
            link: createPageUrl("JobDetail") + "?id=" + job.id,
            created_at: new Date().toISOString(),
            read: false,
            metadata: { job_id: job.id }
          });

          await base44.entities.User.update(candidate.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (error) {
        console.error("Error sending offer notification:", error);
      }

      // NEW: Send congrats message to live chat
      await sendCongratsMessageToChat(applicant, job.title, job.id);

      toast({
        title: "Offer Sent! 🎉",
        description: `Job offer sent to ${applicant.freelancer_name}`
      });

      onComplete();
      onClose();
    } catch (error) {
      console.error("Error making offer:", error);
      toast({
        title: "Error",
        description: "Failed to make offer",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleReject = async (applicant) => {
    if (!confirm(`Reject ${applicant.freelancer_name}?`)) return;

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

      // Send rejection notification
      try {
        const users = await base44.entities.User.list();
        const candidate = users.find(u => u.email === applicant.freelancer_email);
        
        if (candidate) {
          const notifications = candidate.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "application_rejected",
            title: "Application Update",
            message: `Your application for ${job.title} was not selected`,
            link: createPageUrl("JobDetail") + "?id=" + job.id,
            created_at: new Date().toISOString(),
            read: false
          });

          await base44.entities.User.update(candidate.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (error) {
        console.error("Error sending rejection:", error);
      }

      toast({
        title: "Candidate Rejected",
        description: "Notification sent"
      });

      onComplete();
      onClose();
    } catch (error) {
      console.error("Error rejecting:", error);
      toast({
        title: "Error",
        description: "Failed to reject candidate",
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
        className="w-full max-w-6xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="border-b bg-gradient-to-r from-purple-50 to-pink-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Award className="w-6 h-6 text-purple-600" />
                  Final Decision Panel
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">
                  Comprehensive analysis of all candidates for {job.title}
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

          <CardContent className="p-6">
            <Tabs value={selectedTab} onValueChange={setSelectedTab}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="comparison">Side-by-Side</TabsTrigger>
                <TabsTrigger value="recommendations">AI Insights</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200">
                    <CardContent className="p-4 text-center">
                      <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-blue-900">{interviewedApplicants.length}</p>
                      <p className="text-xs text-blue-700">Interviewed</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200">
                    <CardContent className="p-4 text-center">
                      <Star className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-green-900">
                        {topCandidates.length > 0 ? topCandidates[0].finalScore : 0}
                      </p>
                      <p className="text-xs text-green-700">Top Score</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200">
                    <CardContent className="p-4 text-center">
                      <Target className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-purple-900">
                        {interviewedApplicants.filter(app => calculateFinalScore(app) >= 75).length}
                      </p>
                      <p className="text-xs text-purple-700">Strong Matches</p>
                    </CardContent>
                  </Card>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-4">🏆 Top 3 Candidates</h3>
                  <div className="space-y-4">
                    {topCandidates.map((app, idx) => (
                      <Card key={idx} className="border-2 hover:shadow-lg transition-all">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <Badge className={
                                  idx === 0 ? "bg-gradient-to-r from-amber-500 to-yellow-600 text-white" :
                                  idx === 1 ? "bg-gradient-to-r from-slate-400 to-slate-500 text-white" :
                                  "bg-gradient-to-r from-orange-400 to-orange-500 text-white"
                                }>
                                  #{idx + 1}
                                </Badge>
                                <h4 className="font-bold text-lg text-slate-900">
                                  {app.freelancer_name}
                                </h4>
                              </div>
                              <p className="text-sm text-slate-600 mb-3">{app.freelancer_email}</p>

                              {/* AI Analysis Summary */}
                              <div className="grid grid-cols-2 gap-3 mb-4">
                                <div className="p-3 bg-green-50 rounded-lg">
                                  <p className="text-xs text-green-600 mb-1">Overall Match</p>
                                  <p className="text-2xl font-bold text-green-900">
                                    {app.ai_analysis?.overall_score || 0}
                                  </p>
                                </div>
                                <div className="p-3 bg-blue-50 rounded-lg">
                                  <p className="text-xs text-blue-600 mb-1">Experience</p>
                                  <p className="text-2xl font-bold text-blue-900">
                                    {app.ai_analysis?.experience_match || 0}
                                  </p>
                                </div>
                                <div className="p-3 bg-purple-50 rounded-lg col-span-2">
                                  <p className="text-xs text-purple-600 mb-1">Final Score (Weighted)</p>
                                  <p className="text-3xl font-bold text-purple-900">
                                    {app.finalScore}
                                  </p>
                                </div>
                              </div>

                              {/* Key Strengths */}
                              {app.ai_analysis?.key_strengths && app.ai_analysis.key_strengths.length > 0 && (
                                <div className="mb-3">
                                  <p className="text-xs font-semibold text-green-700 mb-2">✅ Key Strengths:</p>
                                  <ul className="space-y-1">
                                    {app.ai_analysis.key_strengths.slice(0, 3).map((strength, i) => (
                                      <li key={i} className="text-sm text-green-800 flex items-start gap-2">
                                        <span className="text-green-600">•</span>
                                        <span>{strength}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Recommendation */}
                              {app.ai_analysis?.recommendation && (
                                <Badge className={
                                  app.ai_analysis.recommendation.includes("Highly") 
                                    ? "bg-green-100 text-green-700" 
                                    : app.ai_analysis.recommendation.includes("Recommended")
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-amber-100 text-amber-700"
                                }>
                                  {app.ai_analysis.recommendation}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Decision Buttons */}
                          <div className="flex gap-3 pt-4 border-t">
                            <Button
                              onClick={() => handleMakeOffer(app)}
                              disabled={isProcessing}
                              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Make Offer
                            </Button>
                            <Button
                              onClick={() => handleReject(app)}
                              disabled={isProcessing}
                              variant="outline"
                              className="border-2 border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    {topCandidates.length === 0 && (
                      <Card className="border-dashed border-2">
                        <CardContent className="p-12 text-center">
                          <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                          <p className="text-slate-600">No interviewed candidates yet</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="comparison" className="space-y-6">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-slate-200">
                        <th className="text-left p-3 text-sm font-bold text-slate-900">Candidate</th>
                        <th className="text-center p-3 text-sm font-bold text-slate-900">Match Score</th>
                        <th className="text-center p-3 text-sm font-bold text-slate-900">Experience</th>
                        <th className="text-center p-3 text-sm font-bold text-slate-900">Final Score</th>
                        <th className="text-left p-3 text-sm font-bold text-slate-900">Recommendation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interviewedApplicants.map((app, idx) => {
                        const finalScore = calculateFinalScore(app);
                        return (
                          <tr key={idx} className="border-b hover:bg-slate-50">
                            <td className="p-3">
                              <p className="font-semibold text-slate-900">{app.freelancer_name}</p>
                              <p className="text-xs text-slate-600">{app.freelancer_email}</p>
                            </td>
                            <td className="p-3 text-center">
                              <Badge className="bg-green-100 text-green-700">
                                {app.ai_analysis?.overall_score || 0}
                              </Badge>
                            </td>
                            <td className="p-3 text-center">
                              <Badge className="bg-blue-100 text-blue-700">
                                {app.ai_analysis?.experience_match || 0}
                              </Badge>
                            </td>
                            <td className="p-3 text-center">
                              <Badge className={
                                finalScore >= 80 ? "bg-purple-600 text-white" :
                                finalScore >= 60 ? "bg-indigo-100 text-indigo-700" :
                                "bg-slate-100 text-slate-700"
                              }>
                                {finalScore}
                              </Badge>
                            </td>
                            <td className="p-3">
                              <p className="text-sm text-slate-700">
                                {app.ai_analysis?.recommendation || 'Pending'}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="recommendations" className="space-y-4">
                <Card className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-3 mb-4">
                      <Brain className="w-8 h-8 text-purple-600 flex-shrink-0" />
                      <div>
                        <h3 className="font-bold text-xl text-purple-900 mb-2">AI Final Analysis</h3>
                        {topCandidates.length > 0 ? (
                          <div className="space-y-4">
                            <div className="p-4 bg-white rounded-xl">
                              <p className="text-sm font-semibold text-purple-900 mb-3">
                                🎯 Recommended Hiring Decision:
                              </p>
                              <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-2 border-green-200">
                                <p className="font-bold text-lg text-green-900 mb-2">
                                  Hire: {topCandidates[0].freelancer_name}
                                </p>
                                <p className="text-sm text-green-800 mb-3">
                                  Strongest match with {topCandidates[0].finalScore}/100 overall score
                                </p>
                                {topCandidates[0].ai_analysis?.key_strengths && (
                                  <div className="space-y-1">
                                    {topCandidates[0].ai_analysis.key_strengths.map((strength, i) => (
                                      <p key={i} className="text-xs text-green-700">
                                        ✓ {strength}
                                      </p>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {topCandidates.length > 1 && (
                              <div className="p-4 bg-white rounded-xl">
                                <p className="text-sm font-semibold text-slate-700 mb-2">
                                  Alternative Options:
                                </p>
                                {topCandidates.slice(1).map((app, idx) => (
                                  <div key={idx} className="p-3 bg-slate-50 rounded-lg mb-2">
                                    <p className="font-semibold text-sm text-slate-900">
                                      {app.freelancer_name} - Score: {app.finalScore}
                                    </p>
                                    <p className="text-xs text-slate-600">
                                      {app.ai_analysis?.recommendation}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-purple-700">Complete interviews to see AI recommendations</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="flex gap-3 mt-6 pt-6 border-t">
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1"
              >
                Close
              </Button>
              <Button
                onClick={onComplete}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Mark Process as Complete
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}