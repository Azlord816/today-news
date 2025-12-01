
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Sparkles, ArrowLeft, AlertCircle, Wand2, FileEdit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast"; // Added import

import JobForm from "../components/jobs/JobForm";
import AIJobAssistant from "../components/jobs/AIJobAssistant";

export default function PostJob() {
  const navigate = useNavigate();
  const { toast } = useToast(); // Added useToast hook
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [jobData, setJobData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    checkSellerAccess();
  }, []);

  const checkSellerAccess = async () => {
    setIsCheckingAccess(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      // Check for edit mode
      const urlParams = new URLSearchParams(window.location.search);
      const editId = urlParams.get("edit");
      
      if (editId) {
        setIsEditMode(true);
        setEditingJobId(editId);
        
        // Load the job to edit
        const jobs = await base44.entities.Job.list();
        const jobToEdit = jobs.find(j => j.id === editId);
        
        if (!jobToEdit) {
          toast({
            title: "Job not found",
            description: "The job you tried to edit does not exist.",
            variant: "destructive"
          });
          navigate(createPageUrl("JobsHub"));
          return;
        }
        
        if (jobToEdit.created_by !== user.email && user.role !== 'admin') {
          toast({
            title: "Permission Denied",
            description: "You don't have permission to edit this job.",
            variant: "destructive"
          });
          navigate(createPageUrl("JobsHub"));
          return;
        }
        
        setJobData(jobToEdit);
      }

      if (user.role === 'admin' || (user.user_type === 'seller' && user.seller_approved)) {
        setIsCheckingAccess(false);
        return;
      }

      toast({
        title: "Access Denied",
        description: "You need to be an approved seller to post jobs.",
        variant: "destructive"
      });
      navigate(createPageUrl("JobsHub"));
    } catch (error) {
      toast({
        title: "Authentication Required",
        description: "Please log in to post jobs.",
        variant: "destructive"
      });
      navigate(createPageUrl("JobsHub"));
    }
  };

  const handleAIAssist = async (aiGeneratedData) => {
    setJobData(aiGeneratedData);
  };

  const handleSubmit = async (finalData) => {
    setIsSubmitting(true);
    try {
      if (!currentUser) {
        toast({
          title: "Authentication Error",
          description: "Please log in again.",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }

      const jobToSave = {
        ...finalData,
        budget: parseFloat(finalData.budget) || 0,
        estimated_hours: finalData.estimated_hours ? parseFloat(finalData.estimated_hours) : null,
        view_count: finalData.view_count || 0,
        likes_count: finalData.likes_count || 0,
        liked_by: finalData.liked_by || [],
        applications: finalData.applications || [],
        shares_count: finalData.shares_count || 0,
        saved_by: finalData.saved_by || [],
        status: finalData.status || "open", // Added status from finalData or default to "open"
        // Auto-approve for admins, otherwise pending approval
        admin_approved: currentUser.role === 'admin' ? true : false, // Logic for admin_approved
        payment_status: "pending", // Default for new jobs, not specified for update, keep here to ensure it's always set
        affiliate_enabled: finalData.affiliate_enabled || false,
        affiliate_approved: finalData.affiliate_approved || false,
        affiliate_program_ids: finalData.affiliate_program_ids || [],
        affiliate_commission_rate: finalData.affiliate_commission_rate || null
      };

      if (isEditMode && editingJobId) {
        // Update existing job
        await base44.entities.Job.update(editingJobId, jobToSave);
        toast({
          title: "Success!",
          description: "Job updated successfully"
        });
      } else {
        // Create new job
        // Removed explicit setting of status, admin_approved, payment_status here as it's now in jobToSave object
        await base44.entities.Job.create(jobToSave);
        
        if (currentUser.role === 'admin') {
          toast({
            title: "Success!",
            description: "Job posted and approved automatically"
          });
        } else {
          toast({
            title: "Success!",
            description: "Job submitted for admin approval"
          });
        }
      }
      
      navigate(createPageUrl("JobsHub"));
    } catch (error) {
      console.error("Error saving job:", error);
      toast({
        title: "Error",
        description: "Failed to save job. Please try again.",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  if (isCheckingAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-4 md:p-8 flex items-center justify-center">
        <p className="text-slate-600">Checking access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("JobsHub"))}
            className="mb-4 rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Jobs
          </Button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                {isEditMode ? "Edit Job" : "Post New Job"}
              </h1>
              <p className="text-slate-600 mt-1">
                {isEditMode ? "Update your job posting" : "Create manually or use AI assistance"}
              </p>
            </div>
          </div>
        </motion.div>

        {currentUser && currentUser.user_type === 'seller' && !currentUser.seller_approved && (
          <Alert className="mb-6 border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              Your seller account is pending approval. Jobs will be saved as drafts until approved.
            </AlertDescription>
          </Alert>
        )}

        {isEditMode ? (
          <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-2xl">Edit Job Details</CardTitle>
            </CardHeader>
            <CardContent>
              <JobForm initialData={jobData} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="ai" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="ai" className="flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                AI Assistant
              </TabsTrigger>
              <TabsTrigger value="manual" className="flex items-center gap-2">
                <FileEdit className="w-4 h-4" />
                Manual Entry
              </TabsTrigger>
            </TabsList>

            <TabsContent value="ai">
              {!jobData ? (
                <AIJobAssistant onAssist={handleAIAssist} />
              ) : (
                <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-2xl">Review & Finalize</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <JobForm initialData={jobData} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="manual">
              <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-2xl">Job Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <JobForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
