import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Briefcase, Trash2, Loader2, ArrowLeft } from "lucide-react";
import JobForm from "../components/jobs/JobForm";
import ProgramItemManager from "../components/seller/ProgramItemManager";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function EditJob() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    loadJob();
  }, []);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const jobId = urlParams.get("id");

      if (!jobId) {
        toast({
          title: "Error",
          description: "No job ID provided",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      const jobs = await base44.entities.Job.filter({ id: jobId });
      if (jobs.length === 0) {
        toast({
          title: "Not Found",
          description: "Job not found",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      const user = await base44.auth.me();
      if (jobs[0].created_by !== user.email && user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "You don't have permission to edit this job",
          variant: "destructive"
        });
        navigate(createPageUrl("JobsHub"));
        return;
      }

      setJob(jobs[0]);
    } catch (error) {
      console.error("Error loading job:", error);
      toast({
        title: "Error",
        description: "Failed to load job",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleSubmit = async (jobData) => {
    setIsSubmitting(true);
    try {
      await base44.entities.Job.update(job.id, jobData);

      toast({
        title: "Success!",
        description: "Job updated successfully"
      });

      navigate(createPageUrl("JobDetail") + "?id=" + job.id);
    } catch (error) {
      console.error("Error updating job:", error);
      toast({
        title: "Error",
        description: "Failed to update job",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    try {
      await base44.entities.Job.delete(job.id);
      
      toast({
        title: "Deleted",
        description: "Job deleted successfully"
      });

      navigate(createPageUrl("JobsHub"));
    } catch (error) {
      console.error("Error deleting job:", error);
      toast({
        title: "Error",
        description: "Failed to delete job",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-green-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("JobDetail") + "?id=" + job.id)}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Job
          </Button>

          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Briefcase className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Edit Job
              </h1>
              <p className="text-slate-600 mt-1">{job.title}</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Job Form */}
          <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-2xl">Job Details</CardTitle>
            </CardHeader>
            <CardContent>
              <JobForm 
                initialData={job}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
              />
            </CardContent>
          </Card>

          {/* Affiliate Programs Management */}
          {job && (
            <ProgramItemManager 
              currentItemId={job.id}
              currentItemType="job"
              onUpdate={loadJob}
            />
          )}

          {/* Delete Job */}
          <Card className="border-2 border-red-200 bg-red-50/50">
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-red-900 mb-1">Delete Job</h3>
                  <p className="text-sm text-red-700">
                    Permanently delete this job posting. This action cannot be undone.
                  </p>
                </div>
                <Button
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="destructive"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Job?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{job.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete Job
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}