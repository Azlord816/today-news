import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  ArrowLeft, User, Mail, Phone, Calendar, Briefcase, 
  FileText, Download, CheckCircle, XCircle, Clock,
  MessageSquare, Star, TrendingUp, Award, MapPin, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";

export default function ApplicantDetail() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [application, setApplication] = useState(null);
  const [job, setJob] = useState(null);
  const [applicant, setApplicant] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [interviewNote, setInterviewNote] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const urlParams = new URLSearchParams(window.location.search);
      const jobId = urlParams.get("jobId");
      const applicantEmail = urlParams.get("applicant");

      if (!jobId || !applicantEmail) {
        toast({
          title: "Invalid URL",
          description: "Job ID and applicant email required",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      // Load job
      const jobs = await base44.entities.Job.list();
      const foundJob = jobs.find(j => j.id === jobId);
      
      if (!foundJob) {
        toast({
          title: "Job not found",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      // Check if user is job owner
      if (foundJob.created_by !== user.email && user.role !== 'admin') {
        toast({
          title: "Access denied",
          description: "You don't have permission to view this application",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      setJob(foundJob);

      // Find application
      const foundApplication = foundJob.applications?.find(
        app => app.freelancer_email === applicantEmail
      );

      if (!foundApplication) {
        toast({
          title: "Application not found",
          variant: "destructive"
        });
        navigate(createPageUrl("JobDetail") + "?id=" + jobId);
        return;
      }

      setApplication(foundApplication);

      // Load applicant profile
      const users = await base44.entities.User.list();
      const foundApplicant = users.find(u => u.email === applicantEmail);
      setApplicant(foundApplicant);

    } catch (error) {
      console.error("Error loading applicant:", error);
      toast({
        title: "Error",
        description: "Failed to load applicant details",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      const updatedApplications = job.applications.map(app =>
        app.freelancer_email === application.freelancer_email
          ? { ...app, status: newStatus, status_updated_at: new Date().toISOString() }
          : app
      );

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      toast({
        title: "Status updated",
        description: `Application marked as ${newStatus}`
      });

      // Send notification to applicant
      if (applicant) {
        const currentNotifications = applicant.notifications || [];
        currentNotifications.unshift({
          id: Date.now().toString(),
          type: "job_application_status",
          title: "Application Status Update",
          message: `Your application for "${job.title}" has been ${newStatus}`,
          link: createPageUrl("JobDetail") + "?id=" + job.id,
          read: false,
          created_at: new Date().toISOString()
        });

        await base44.entities.User.update(applicant.id, {
          notifications: currentNotifications.slice(0, 50)
        });
      }

      loadData();
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    }
  };

  const handleAddNote = async () => {
    if (!interviewNote.trim()) return;

    try {
      const updatedApplications = job.applications.map(app =>
        app.freelancer_email === application.freelancer_email
          ? {
              ...app,
              employer_notes: [...(app.employer_notes || []), {
                note: interviewNote,
                added_by: currentUser.full_name,
                added_at: new Date().toISOString()
              }]
            }
          : app
      );

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      toast({ title: "Note added successfully" });
      setInterviewNote("");
      loadData();
    } catch (error) {
      console.error("Error adding note:", error);
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!application || !job) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <Card>
          <CardContent className="p-8 text-center">
            <User className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">Application not found</p>
            <Button onClick={() => navigate(createPageUrl("JobsHub"))}>
              Back to Jobs
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'reviewing': return 'bg-blue-100 text-blue-700';
      case 'interview': return 'bg-purple-100 text-purple-700';
      case 'accepted': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <Button
          onClick={() => navigate(createPageUrl("JobDetail") + "?id=" + job.id)}
          variant="outline"
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Job
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content - Application Details (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Applicant Header */}
            <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
              <CardContent className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center">
                      {applicant?.profile_image_url ? (
                        <img 
                          src={applicant.profile_image_url} 
                          alt={application.freelancer_name}
                          className="w-20 h-20 rounded-2xl object-cover"
                        />
                      ) : (
                        <User className="w-10 h-10 text-white" />
                      )}
                    </div>
                    <div>
                      <h1 className="text-3xl font-bold text-slate-900 mb-1">
                        {application.freelancer_name}
                      </h1>
                      {applicant?.job_seeker_profile?.current_title && (
                        <p className="text-slate-600 text-lg">
                          {applicant.job_seeker_profile.current_title}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          {application.freelancer_email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Applied {format(new Date(application.applied_date), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge className={`${getStatusColor(application.status)} text-sm px-3 py-1`}>
                    {application.status}
                  </Badge>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-3 pt-6 border-t">
                  <Button
                    onClick={() => handleStatusUpdate('reviewing')}
                    variant="outline"
                    className="flex-1"
                    disabled={application.status === 'reviewing'}
                  >
                    <Clock className="w-4 h-4 mr-2" />
                    Mark Reviewing
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate('interview')}
                    variant="outline"
                    className="flex-1 border-purple-200 text-purple-700 hover:bg-purple-50"
                    disabled={application.status === 'interview'}
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Schedule Interview
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate('accepted')}
                    variant="outline"
                    className="flex-1 border-green-200 text-green-700 hover:bg-green-50"
                    disabled={application.status === 'accepted'}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Accept
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate('rejected')}
                    variant="outline"
                    className="flex-1 border-red-200 text-red-700 hover:bg-red-50"
                    disabled={application.status === 'rejected'}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* AI Analysis - ENHANCED */}
            {application.ai_analysis && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-50 to-indigo-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    AI Detailed Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Overall Score */}
                  <div>
                    <p className="text-sm font-semibold text-slate-700 mb-2">Overall Match Score</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-200 rounded-full h-4">
                        <div 
                          className={`h-4 rounded-full transition-all ${
                            application.ai_analysis.overall_score >= 80 
                              ? 'bg-gradient-to-r from-green-600 to-emerald-600'
                              : application.ai_analysis.overall_score >= 60 
                              ? 'bg-gradient-to-r from-blue-600 to-cyan-600'
                              : 'bg-gradient-to-r from-amber-600 to-orange-600'
                          }`}
                          style={{ width: `${application.ai_analysis.overall_score}%` }}
                        />
                      </div>
                      <span className="text-3xl font-bold text-purple-600">
                        {application.ai_analysis.overall_score}%
                      </span>
                    </div>
                  </div>

                  {/* Strengths */}
                  {application.ai_analysis.key_strengths && application.ai_analysis.key_strengths.length > 0 && (
                    <div className="p-4 bg-green-50 rounded-xl border-2 border-green-200">
                      <p className="text-sm font-bold text-green-900 mb-3 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        Key Strengths
                      </p>
                      <ul className="space-y-2">
                        {application.ai_analysis.key_strengths.map((strength, idx) => (
                          <li key={idx} className="text-sm text-green-800 flex items-start gap-2 bg-white p-3 rounded-lg">
                            <span className="text-green-600 text-lg font-bold mt-0.5">✓</span>
                            <span className="font-medium">{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Weaknesses */}
                  {application.ai_analysis.weaknesses && application.ai_analysis.weaknesses.length > 0 && (
                    <div className="p-4 bg-amber-50 rounded-xl border-2 border-amber-200">
                      <p className="text-sm font-bold text-amber-900 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Areas for Improvement / Weaknesses
                      </p>
                      <ul className="space-y-2">
                        {application.ai_analysis.weaknesses.map((weakness, idx) => (
                          <li key={idx} className="text-sm text-amber-800 flex items-start gap-2 bg-white p-3 rounded-lg">
                            <span className="text-amber-600 text-lg font-bold mt-0.5">!</span>
                            <span className="font-medium">{weakness}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Concerns */}
                  {application.ai_analysis.concerns && application.ai_analysis.concerns.length > 0 && (
                    <div className="p-4 bg-red-50 rounded-xl border-2 border-red-200">
                      <p className="text-sm font-bold text-red-900 mb-3 flex items-center gap-2">
                        <XCircle className="w-5 h-5" />
                        Critical Concerns
                      </p>
                      <ul className="space-y-2">
                        {application.ai_analysis.concerns.map((concern, idx) => (
                          <li key={idx} className="text-sm text-red-800 flex items-start gap-2 bg-white p-3 rounded-lg">
                            <span className="text-red-600 text-lg font-bold mt-0.5">✕</span>
                            <span className="font-medium">{concern}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Questions to Ask */}
                  {application.ai_analysis.areas_for_clarification && application.ai_analysis.areas_for_clarification.length > 0 && (
                    <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                      <p className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
                        <MessageSquare className="w-5 h-5" />
                        Recommended Interview Questions
                      </p>
                      <ul className="space-y-2">
                        {application.ai_analysis.areas_for_clarification.map((area, idx) => (
                          <li key={idx} className="text-sm text-blue-800 flex items-start gap-2 bg-white p-3 rounded-lg">
                            <span className="text-blue-600 font-bold mt-0.5">{idx + 1}.</span>
                            <span className="font-medium">{area}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendation */}
                  {application.ai_analysis.recommendation && (
                    <div className="pt-4 border-t-2 border-purple-200">
                      <p className="text-sm font-bold text-purple-900 mb-2 flex items-center gap-2">
                        <Star className="w-5 h-5" />
                        AI Recommendation
                      </p>
                      <div className="p-4 bg-white rounded-xl border-2 border-purple-200">
                        <p className="text-slate-800 font-medium">{application.ai_analysis.recommendation}</p>
                      </div>
                    </div>
                  )}

                  {/* Additional Metrics */}
                  {application.ai_analysis.experience_match && (
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="p-4 bg-white rounded-xl">
                        <p className="text-xs text-slate-600 mb-1">Experience Match</p>
                        <p className="text-2xl font-bold text-indigo-600">
                          {application.ai_analysis.experience_match}%
                        </p>
                      </div>
                      <div className="p-4 bg-white rounded-xl">
                        <p className="text-xs text-slate-600 mb-1">Skills Match</p>
                        <p className="text-2xl font-bold text-purple-600">
                          {application.ai_analysis.skills_match || application.ai_analysis.overall_score}%
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Interview Answers */}
            {application.interview_answers && application.interview_answers.length > 0 && (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                    Interview Questionnaire Responses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {application.interview_answers.map((qa, idx) => (
                    <div key={idx} className="pb-6 border-b border-slate-200 last:border-0 last:pb-0">
                      <p className="font-semibold text-slate-900 mb-2">
                        Q{idx + 1}: {qa.question}
                      </p>
                      <p className="text-slate-700 bg-slate-50 p-4 rounded-lg">
                        {qa.answer}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Employer Notes */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-slate-600" />
                  Internal Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {application.employer_notes && application.employer_notes.length > 0 && (
                  <div className="space-y-3 mb-4">
                    {application.employer_notes.map((note, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold text-sm text-slate-900">
                            {note.added_by}
                          </span>
                          <span className="text-xs text-slate-500">
                            {format(new Date(note.added_at), "MMM d, yyyy 'at' h:mm a")}
                          </span>
                        </div>
                        <p className="text-slate-700">{note.note}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <Textarea
                    placeholder="Add interview notes, observations, or next steps..."
                    value={interviewNote}
                    onChange={(e) => setInterviewNote(e.target.value)}
                    rows={4}
                  />
                  <Button onClick={handleAddNote} disabled={!interviewNote.trim()}>
                    Add Note
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Applicant Profile (1/3) */}
          <div className="lg:col-span-1 space-y-6">
            {/* Resume */}
            {applicant?.resume_url && (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-600" />
                    Resume
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <a
                    href={applicant.resume_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button className="w-full" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download Resume
                    </Button>
                  </a>
                </CardContent>
              </Card>
            )}

            {/* Skills */}
            {applicant?.job_seeker_profile?.skills && applicant.job_seeker_profile.skills.length > 0 && (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-600" />
                    Skills
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {applicant.job_seeker_profile.skills.map((skill, idx) => (
                      <Badge key={idx} variant="outline">{skill}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Experience */}
            {applicant?.job_seeker_profile?.years_experience && (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-indigo-600" />
                    Experience
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-indigo-600">
                    {applicant.job_seeker_profile.years_experience} years
                  </p>
                  {applicant.job_seeker_profile.current_title && (
                    <p className="text-slate-600 mt-2">
                      {applicant.job_seeker_profile.current_title}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Location & Availability */}
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-indigo-600" />
                  Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {applicant?.job_seeker_profile?.remote_preference && (
                  <div>
                    <p className="text-xs text-slate-600 mb-1">Work Preference</p>
                    <Badge variant="outline">
                      {applicant.job_seeker_profile.remote_preference.replace('_', ' ')}
                    </Badge>
                  </div>
                )}
                {applicant?.job_seeker_profile?.availability && (
                  <div>
                    <p className="text-xs text-slate-600 mb-1">Availability</p>
                    <Badge variant="outline">
                      {applicant.job_seeker_profile.availability.replace('_', ' ')}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contact */}
            <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
              <CardContent className="p-4">
                <Button
                  onClick={() => navigate(createPageUrl("MessagesCenter") + "?contact=" + application.freelancer_email)}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Message Applicant
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}