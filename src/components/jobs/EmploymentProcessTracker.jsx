
import React, { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Circle, Clock, Users, FileCheck, ChevronRight, Calendar, FileText, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";
import InterviewScheduler from "./InterviewScheduler";
import FinalizationDecisionPanel from "./FinalizationDecisionPanel";
import FreelanceSelectionPanel from "./FreelanceSelectionPanel";

const getProcessStepsForJobType = (jobType) => {
  const isFreelance = jobType === 'freelance' || jobType === 'contract';

  if (isFreelance) {
    return [
      {
        id: 1,
        name: "Screening Test",
        icon: FileCheck,
        description: "AI-powered resume analysis",
        action: "screening"
      },
      {
        id: 2,
        name: "Proposal Review",
        icon: FileText,
        description: "Review freelancer proposals",
        action: "proposal"
      },
      {
        id: 3,
        name: "Final Selection",
        icon: CheckCircle,
        description: "Choose freelancer & set milestones",
        action: "selection"
      }
    ];
  } else {
    return [
      {
        id: 1,
        name: "Screening Test",
        icon: FileCheck,
        description: "AI-powered resume analysis",
        action: "screening"
      },
      {
        id: 2,
        name: "Interview Rounds",
        icon: Users,
        description: "Schedule & conduct interviews",
        action: "interview"
      },
      {
        id: 3,
        name: "Final Decision",
        icon: Award,
        description: "Review all data & make offer",
        action: "finalization"
      }
    ];
  }
};

export default function EmploymentProcessTracker({
  job,
  currentStep = 1,
  applicationStatus,
  isApplicant = false,
  isJobOwner = false,
  onUpdate
}) {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const [showInterviewScheduler, setShowInterviewScheduler] = useState(false);
  const [showFinalization, setShowFinalization] = useState(false);
  const [showFreelanceSelection, setShowFreelanceSelection] = useState(false);

  const processSteps = job ? getProcessStepsForJobType(job.job_type) : [];
  const isFreelanceJob = job && (job.job_type === 'freelance' || job.job_type === 'contract');

  const notifyFreelancersForProposal = async (jobId, jobTitle) => {
    try {
      const users = await base44.entities.User.list();
      const applicants = job.applications || [];

      for (const app of applicants) {
        if (app.status === 'pending' || app.status === 'reviewing') {
          const freelancer = users.find(u => u.email === app.freelancer_email);

          if (freelancer) {
            await base44.integrations.Core.SendEmail({
              from_name: "TodayNews Jobs",
              to: app.freelancer_email,
              subject: `📝 Proposal Requested: ${jobTitle}`,
              body: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                    <h1 style="color: white; margin: 0;">📝 Proposal Requested!</h1>
                  </div>

                  <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    <p>Hi ${app.freelancer_name},</p>
                    <p>Great news! The client is interested in your application for <strong>${jobTitle}</strong>.</p>
                    <p>They've moved to the Proposal Review stage and would like you to submit a detailed proposal.</p>

                    <div style="background: #dbeafe; padding: 20px; border-radius: 12px; margin: 20px 0;">
                      <p style="margin: 0; color: #1e40af;"><strong>📋 What to Include:</strong></p>
                      <ul style="margin: 10px 0; color: #1e40af;">
                        <li>Your approach and methodology</li>
                        <li>Detailed timeline and milestones</li>
                        <li>Portfolio samples or relevant work</li>
                        <li>Why you're the best fit</li>
                      </ul>
                    </div>

                    <p>Log in to your account to submit your proposal!</p>
                  </div>
                </div>
              `
            });

            const notifications = freelancer.notifications || [];
            notifications.unshift({
              id: Date.now().toString() + Math.random(),
              type: "proposal_requested",
              title: "Proposal Requested",
              message: `The client wants your proposal for ${jobTitle}`,
              link: "/FreelancerJobsDashboard",
              created_at: new Date().toISOString(),
              read: false,
              metadata: { job_id: jobId }
            });

            await base44.entities.User.update(freelancer.id, {
              notifications: notifications.slice(0, 50)
            });
          }
        }
      }
    } catch (error) {
      console.error("Error notifying freelancers:", error);
    }
  };

  const handleProgressStep = async (newStep) => {
    if (!isJobOwner || !job || !onUpdate) return;

    // For traditional hiring, step 2 requires interview scheduling
    if (!isFreelanceJob && newStep === 2) {
      setShowInterviewScheduler(true);
      return;
    }

    // For traditional hiring, step 3 shows finalization panel
    if (!isFreelanceJob && newStep === 3) {
      setShowFinalization(true);
      return;
    }

    // For freelance step 2, notify freelancers to submit proposals
    if (isFreelanceJob && newStep === 2) {
      await notifyFreelancersForProposal(job.id, job.title);
    }

    // For freelance step 3, show selection panel
    if (isFreelanceJob && newStep === 3) {
      setShowFreelanceSelection(true);
      return;
    }

    // For freelance, allow direct progression
    setIsUpdating(true);
    try {
      await base44.entities.Job.update(job.id, {
        employment_process_step: newStep,
        employment_process_updated_at: new Date().toISOString()
      });

      toast({
        title: "Process Updated",
        description: `Moved to step ${newStep}: ${processSteps[newStep - 1].name}`
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error updating process:", error);
      toast({
        title: "Error",
        description: "Failed to update employment process",
        variant: "destructive"
      });
    }
    setIsUpdating(false);
  };

  const handleInterviewScheduled = async () => {
    setIsUpdating(true);
    try {
      await base44.entities.Job.update(job.id, {
        employment_process_step: 2,
        employment_process_updated_at: new Date().toISOString()
      });

      toast({
        title: "Interview Round Started",
        description: "Moved to Interview phase"
      });

      setShowInterviewScheduler(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: "Failed to update process",
        variant: "destructive"
      });
    }
    setIsUpdating(false);
  };

  const handleFinalizationComplete = async () => {
    setIsUpdating(true);
    try {
      await base44.entities.Job.update(job.id, {
        employment_process_step: 3,
        employment_process_updated_at: new Date().toISOString()
      });

      toast({
        title: "Moved to Final Decision",
        description: "Review all candidates to make your decision"
      });

      setShowFinalization(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: "Failed to update process",
        variant: "destructive"
      });
    }
    setIsUpdating(false);
  };

  const handleFreelanceSelectionComplete = async () => {
    setShowFreelanceSelection(false);
    if (onUpdate) onUpdate();
  };

  return (
    <>
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="w-5 h-5 text-indigo-600" />
              {isFreelanceJob ? 'Project Process' : 'Hiring Process'}
            </CardTitle>
            {isJobOwner && (
              <Badge className="bg-blue-100 text-blue-700">
                You can control this
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {processSteps.map((step, idx) => {
              const isCompleted = step.id < currentStep;
              const isCurrent = step.id === currentStep;
              const isUpcoming = step.id > currentStep;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className={`relative flex items-start gap-4 p-4 rounded-xl transition-all ${
                    isCurrent
                      ? 'bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200'
                      : isCompleted
                      ? 'bg-green-50 border-2 border-green-200'
                      : 'bg-slate-50 border-2 border-slate-200'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isCurrent
                      ? 'bg-gradient-to-br from-indigo-600 to-purple-600'
                      : isCompleted
                      ? 'bg-gradient-to-br from-green-600 to-emerald-600'
                      : 'bg-slate-300'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5 text-white" />
                    ) : isCurrent ? (
                      <step.icon className="w-5 h-5 text-white" />
                    ) : (
                      <Circle className="w-5 h-5 text-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`font-bold ${
                        isCurrent ? 'text-indigo-900' : isCompleted ? 'text-green-900' : 'text-slate-600'
                      }`}>
                        {step.name}
                      </h4>
                      {isCurrent && (
                        <Badge className="bg-indigo-600 text-white text-xs">In Progress</Badge>
                      )}
                      {isCompleted && (
                        <Badge className="bg-green-600 text-white text-xs">Completed</Badge>
                      )}
                    </div>
                    <p className={`text-sm ${
                      isCurrent ? 'text-indigo-700' : isCompleted ? 'text-green-700' : 'text-slate-500'
                    }`}>
                      {step.description}
                    </p>

                    {/* Job Owner Actions */}
                    {isJobOwner && isCurrent && step.id < 3 && (
                      <Button
                        onClick={() => handleProgressStep(step.id + 1)}
                        disabled={isUpdating}
                        size="sm"
                        className="mt-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                      >
                        {isUpdating ? 'Updating...' : (
                          <>
                            {!isFreelanceJob && step.id === 1 ? 'Schedule Interviews' : 'Move to Next Step'}
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </>
                        )}
                      </Button>
                    )}

                    {/* View Finalization Panel for Step 3 (traditional) */}
                    {isJobOwner && step.id === 3 && isCurrent && !isFreelanceJob && (
                      <Button
                        onClick={() => setShowFinalization(true)}
                        size="sm"
                        variant="outline"
                        className="mt-3 border-2 border-purple-300"
                      >
                        <Award className="w-4 h-4 mr-2" />
                        View Decision Panel
                      </Button>
                    )}
                    
                    {/* View Final Selection Panel for Step 3 (freelance) */}
                    {isJobOwner && step.id === 3 && isCurrent && isFreelanceJob && (
                      <Button
                        onClick={() => setShowFreelanceSelection(true)}
                        size="sm"
                        variant="outline"
                        className="mt-3 border-2 border-indigo-300"
                      >
                        <Award className="w-4 h-4 mr-2" />
                        Make Final Selection
                      </Button>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-slate-300">
                    {step.id}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {isApplicant && applicationStatus && (
            <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-200">
              <p className="text-sm font-semibold text-blue-900 mb-1">Your Current Status</p>
              <p className="text-lg font-bold text-blue-700">{applicationStatus}</p>
            </div>
          )}

          {isJobOwner && (
            <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border-2 border-purple-200">
              <p className="text-sm font-semibold text-purple-900 mb-1">
                💡 {isFreelanceJob ? 'Project Owner' : 'Hiring Manager'} Controls
              </p>
              <p className="text-xs text-purple-700">
                {isFreelanceJob
                  ? 'Progress through screening → proposal review → final selection with milestones'
                  : 'Schedule interviews in Step 2, then review all analysis in Step 3 to make final decision'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Interview Scheduler Modal */}
      {showInterviewScheduler && (
        <InterviewScheduler
          job={job}
          applications={job.applications || []}
          onClose={() => setShowInterviewScheduler(false)}
          onScheduled={handleInterviewScheduled}
        />
      )}

      {/* Finalization Decision Panel */}
      {showFinalization && (
        <FinalizationDecisionPanel
          job={job}
          applications={job.applications || []}
          onClose={() => setShowFinalization(false)}
          onComplete={handleFinalizationComplete}
        />
      )}

      {/* NEW: Freelance Selection Panel */}
      {showFreelanceSelection && (
        <FreelanceSelectionPanel
          job={job}
          applications={job.applications || []}
          onClose={() => setShowFreelanceSelection(false)}
          onHire={(applicant) => {
            setShowFreelanceSelection(false);
            // Trigger the parent to show milestone modal
            if (window.handleFreelanceHire) {
              window.handleFreelanceHire(applicant);
            }
          }}
        />
      )}
    </>
  );
}
