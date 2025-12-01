
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  CheckCircle, 
  Clock, 
  Eye, 
  Star, 
  MessageSquare, 
  Calendar as CalendarIcon,
  Send,
  UserCheck,
  X,
  ThumbsUp,
  Sparkles // Added Sparkles import
} from "lucide-react";
import { format } from "date-fns";

const STATUS_CONFIG = {
  pending: { label: "Pending", icon: Clock, color: "bg-gray-100 text-gray-700", gradient: "from-gray-300 to-gray-400" }, // Added pending status
  submitted: { label: "Submitted", icon: Send, color: "bg-blue-100 text-blue-700", gradient: "from-blue-500 to-blue-600" },
  viewed: { label: "Viewed", icon: Eye, color: "bg-purple-100 text-purple-700", gradient: "from-purple-500 to-purple-600" },
  shortlisted: { label: "Shortlisted", icon: Star, color: "bg-amber-100 text-amber-700", gradient: "from-amber-500 to-amber-600" },
  interviewing: { label: "Interviewing", icon: MessageSquare, color: "bg-cyan-100 text-cyan-700", gradient: "from-cyan-500 to-cyan-600" },
  offer_sent: { label: "Offer Sent", icon: UserCheck, color: "bg-green-100 text-green-700", gradient: "from-green-500 to-green-600" },
  accepted: { label: "Accepted", icon: CheckCircle, color: "bg-emerald-100 text-emerald-700", gradient: "from-emerald-500 to-emerald-600" },
  rejected: { label: "Rejected", icon: X, color: "bg-red-100 text-red-700", gradient: "from-red-500 to-red-600" },
  withdrawn: { label: "Withdrawn", icon: X, color: "bg-gray-100 text-gray-700", gradient: "from-gray-500 to-gray-600" }
};

export default function ApplicationWorkflow({ application, onUpdateStatus, isOwner, freelancerProfile }) {
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState(application.shortlist_notes || "");
  const [interviewDate, setInterviewDate] = useState(
    application.interview_scheduled ? new Date(application.interview_scheduled) : null
  );
  const [showInterviewSchedule, setShowInterviewSchedule] = useState(false);

  const currentStatus = application.status || "pending"; // Changed default status to "pending"
  const StatusIcon = STATUS_CONFIG[currentStatus]?.icon || Clock;

  const handleShortlist = () => {
    setShowNotes(true);
  };

  const handleSaveShortlist = () => {
    onUpdateStatus(application.application_id, "shortlisted", { shortlist_notes: notes });
    setShowNotes(false);
  };

  const handleScheduleInterview = () => {
    if (!interviewDate) {
      alert("Please select a date");
      return;
    }
    onUpdateStatus(application.application_id, "interviewing", { 
      interview_scheduled: interviewDate.toISOString() 
    });
    setShowInterviewSchedule(false);
  };

  const handleSendOffer = () => {
    if (confirm("Send offer to this freelancer?")) {
      onUpdateStatus(application.application_id, "offer_sent");
    }
  };

  const handleAccept = () => {
    if (confirm("Accept this offer and start the project?")) {
      onUpdateStatus(application.application_id, "accepted");
    }
  };

  const handleReject = () => {
    if (confirm("Are you sure you want to reject this application?")) {
      onUpdateStatus(application.application_id, "rejected");
    }
  };

  const handleMarkAsViewed = () => {
    if (currentStatus === "pending") {
      onUpdateStatus(application.application_id, "viewed");
    }
  };

  // Auto-mark as viewed when owner opens the application
  useEffect(() => {
    if (isOwner && currentStatus === "pending") {
      // Delay to avoid immediate update in case of rapid navigation or rendering
      const timer = setTimeout(() => {
        handleMarkAsViewed();
      }, 2000); // Wait 2 seconds before marking as viewed
      return () => clearTimeout(timer);
    }
  }, [isOwner, currentStatus, onUpdateStatus, application.application_id]); // Added dependencies

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              {freelancerProfile?.profile_image_url ? (
                <AvatarImage src={freelancerProfile.profile_image_url} alt={application.freelancer_name} />
              ) : (
                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                  {application.freelancer_name?.charAt(0) || 'F'}
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <CardTitle className="text-lg">{application.freelancer_name}</CardTitle>
              <p className="text-sm text-slate-600">{application.freelancer_email}</p>
              {freelancerProfile?.freelancer_profile?.average_rating > 0 && (
                <div className="flex items-center gap-1 mt-1">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="text-sm font-semibold">
                    {freelancerProfile.freelancer_profile.average_rating.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-500">
                    ({freelancerProfile.freelancer_profile.total_jobs_completed} jobs)
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <Badge className={`${STATUS_CONFIG[currentStatus]?.color} flex items-center gap-2 text-sm px-3 py-1`}>
            <StatusIcon className="w-4 h-4" />
            {STATUS_CONFIG[currentStatus]?.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Brief Introduction and Application Details */}
        <div className="space-y-3">
          {/* Brief Introduction */}
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2">Brief Introduction:</p>
            <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
              {application.cover_letter}
            </p>
          </div>

          {/* Interview Q&A Answers */}
          {application.questionnaire_answers && application.questionnaire_answers.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-sm font-semibold text-slate-700 mb-3">📋 Interview Q&A Answers:</p>
              <div className="space-y-3">
                {application.questionnaire_answers.map((qa, idx) => (
                  <Card key={idx} className="bg-slate-50 border">
                    <CardContent className="p-3">
                      <p className="text-xs font-semibold text-slate-600 mb-1">
                        Q{idx + 1}. {qa.question}
                      </p>
                      <p className="text-sm text-slate-700">
                        {qa.answer || <em className="text-slate-400">No answer provided</em>}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* AI Analysis Button for Owner */}
              {isOwner && application.questionnaire_answers.some(qa => qa.answer) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full border-2 border-purple-300 text-purple-700 hover:bg-purple-50"
                  onClick={() => {
                    // Placeholder for future AI analysis feature
                    alert("AI Analysis coming soon! This will analyze all answers and provide insights on the candidate's fit.");
                  }}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Analyze Answers with AI
                </Button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 pt-3 border-t">
            <div>
              <p className="text-xs text-slate-600">Proposed Budget</p>
              <p className="text-lg font-bold text-green-600">
                ${application.proposed_budget?.toLocaleString() || 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-600">Estimated Delivery</p>
              <p className="text-sm font-semibold text-slate-900">
                {application.estimated_delivery}
              </p>
            </div>
          </div>

          {application.portfolio_links && application.portfolio_links.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-sm font-semibold text-slate-700 mb-2">Portfolio:</p>
              <div className="flex flex-wrap gap-2">
                {application.portfolio_links.map((link, idx) => (
                  <a
                    key={idx}
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Sample {idx + 1}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Workflow Actions (Client Only) */}
        {isOwner && currentStatus !== "rejected" && currentStatus !== "withdrawn" && currentStatus !== "accepted" && (
          <div className="space-y-3 pt-4 border-t">
            {/* Pending/Viewed → Shortlist or Reject */}
            {(currentStatus === "pending" || currentStatus === "viewed") && (
              <>
                {!showNotes ? (
                  <div className="flex gap-2">
                    <Button
                      onClick={handleShortlist}
                      className="flex-1 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                    >
                      <ThumbsUp className="w-4 h-4 mr-2" />
                      Shortlist
                    </Button>
                    <Button
                      onClick={handleReject}
                      variant="outline"
                      className="flex-1 text-red-600 border-red-300 hover:bg-red-50"
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label>Shortlist Notes</Label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Why are you shortlisting this candidate?"
                      className="min-h-20"
                    />
                    <div className="flex gap-2">
                      <Button onClick={handleSaveShortlist} className="flex-1">
                        Save & Shortlist
                      </Button>
                      <Button onClick={() => setShowNotes(false)} variant="outline">
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Shortlisted → Schedule Interview OR Send Offer Directly */}
            {currentStatus === "shortlisted" && (
              <div className="space-y-3">
                {!showInterviewSchedule ? (
                  <>
                    <Button
                      onClick={() => setShowInterviewSchedule(true)}
                      className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
                    >
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      Schedule Interview
                    </Button>
                    
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-white px-2 text-slate-500">or</span>
                      </div>
                    </div>

                    <Button
                      onClick={handleSendOffer}
                      className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send Job Offer Directly
                    </Button>
                  </>
                ) : (
                  <div className="space-y-3">
                    <Label>Interview Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start">
                          <CalendarIcon className="w-4 h-4 mr-2" />
                          {interviewDate ? format(interviewDate, 'PPP') : 'Pick a date'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={interviewDate}
                          onSelect={setInterviewDate}
                        />
                      </PopoverContent>
                    </Popover>
                    <div className="flex gap-2">
                      <Button onClick={handleScheduleInterview} className="flex-1">
                        Confirm Interview
                      </Button>
                      <Button onClick={() => setShowInterviewSchedule(false)} variant="outline">
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Interviewing → Send Offer */}
            {currentStatus === "interviewing" && (
              <Button
                onClick={handleSendOffer}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Job Offer
              </Button>
            )}

            {/* Interview Info */}
            {application.interview_scheduled && currentStatus === "interviewing" && (
              <div className="p-3 bg-cyan-50 rounded-lg border-2 border-cyan-200">
                <p className="text-sm font-semibold text-cyan-900">
                  Interview Scheduled
                </p>
                <p className="text-sm text-cyan-700">
                  {format(new Date(application.interview_scheduled), 'PPP')}
                </p>
              </div>
            )}

            {/* Shortlist Notes Display */}
            {application.shortlist_notes && currentStatus !== "pending" && currentStatus !== "viewed" && (
              <div className="p-3 bg-amber-50 rounded-lg border-2 border-amber-200">
                <p className="text-sm font-semibold text-amber-900">Shortlist Notes:</p>
                <p className="text-sm text-amber-700 mt-1">{application.shortlist_notes}</p>
              </div>
            )}
          </div>
        )}

        {/* Accept Offer (Freelancer Side) */}
        {!isOwner && currentStatus === "offer_sent" && (
          <div className="pt-4 border-t">
            <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200 mb-3">
              <p className="font-semibold text-green-900 mb-1">🎉 You've received a job offer!</p>
              <p className="text-sm text-green-700">
                The client wants to hire you for this project.
              </p>
            </div>
            <Button
              onClick={handleAccept}
              className="w-full h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              <CheckCircle className="w-5 h-5 mr-2" />
              Accept Offer & Start Project
            </Button>
          </div>
        )}

        {/* Applied Date */}
        <p className="text-xs text-slate-500 pt-2 border-t">
          Applied {format(new Date(application.applied_date), 'PPP')}
        </p>
      </CardContent>
    </Card>
  );
}
