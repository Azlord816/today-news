import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, X, Loader2, CheckCircle, Download } from "lucide-react";
import { UploadFile } from "@/api/integrations";
import { format } from "date-fns";

export default function DeliverableSubmission({ 
  milestone, 
  onSubmit, 
  onApprove, 
  onRequestChanges,
  isOwner,
  existingDeliverable 
}) {
  const [files, setFiles] = useState(existingDeliverable?.files || []);
  const [description, setDescription] = useState(existingDeliverable?.description || "");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    if (uploadedFiles.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = uploadedFiles.map(file => UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setFiles([...files, ...urls]);
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload files");
    }
    setIsUploading(false);
  };

  const handleRemoveFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      alert("Please upload at least one file");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        deliverable_id: existingDeliverable?.deliverable_id || Date.now().toString(),
        milestone_id: milestone.milestone_id,
        files,
        description,
        submitted_date: new Date().toISOString(),
        status: "submitted"
      });
    } catch (error) {
      console.error("Submit error:", error);
      alert("Failed to submit deliverable");
    }
    setIsSubmitting(false);
  };

  const canSubmit = !isOwner && (milestone.status === "funded" || milestone.status === "in_progress" || milestone.status === "changes_requested");
  const canReview = isOwner && existingDeliverable?.status === "submitted";

  return (
    <Card className="border-2 border-purple-200 bg-purple-50/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Deliverable Submission</CardTitle>
          {existingDeliverable && (
            <Badge className={
              existingDeliverable.status === "approved" ? "bg-green-100 text-green-700" :
              existingDeliverable.status === "changes_requested" ? "bg-red-100 text-red-700" :
              "bg-purple-100 text-purple-700"
            }>
              {existingDeliverable.status.replace('_', ' ')}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Upload Section (Freelancer) */}
        {canSubmit && (
          <>
            <div className="space-y-2">
              <Label>Work Description *</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you've completed..."
                className="min-h-20"
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Upload Files *</Label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 transition-colors">
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  id="deliverable-upload"
                  disabled={isUploading}
                />
                <label
                  htmlFor="deliverable-upload"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                      <p className="text-sm text-slate-600">Uploading...</p>
                    </>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 text-indigo-600" />
                      <p className="text-sm font-medium text-slate-700">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-slate-500">
                        Any file type up to 50MB
                      </p>
                    </>
                  )}
                </label>
              </div>
            </div>

            {/* File List */}
            {files.length > 0 && (
              <div className="space-y-2">
                <Label>Uploaded Files ({files.length})</Label>
                {files.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-lg border-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <a 
                        href={file} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-indigo-600 hover:underline"
                      >
                        File {idx + 1}
                      </a>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveFile(idx)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || files.length === 0}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Submit Deliverable
                </>
              )}
            </Button>
          </>
        )}

        {/* Review Section (Client) */}
        {existingDeliverable && (
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Description</Label>
              <p className="text-sm text-slate-700 bg-white p-3 rounded-lg border">
                {existingDeliverable.description}
              </p>
            </div>

            <div>
              <Label className="mb-2 block">Files ({existingDeliverable.files.length})</Label>
              <div className="space-y-2">
                {existingDeliverable.files.map((file, idx) => (
                  <a
                    key={idx}
                    href={file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 bg-white rounded-lg border-2 hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <span className="text-sm font-medium text-slate-900">File {idx + 1}</span>
                    </div>
                    <Download className="w-4 h-4 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>

            {existingDeliverable.submitted_date && (
              <p className="text-xs text-slate-500">
                Submitted on {format(new Date(existingDeliverable.submitted_date), 'PPP')}
              </p>
            )}

            {existingDeliverable.client_feedback && (
              <div className="p-3 bg-amber-50 rounded-lg border-2 border-amber-200">
                <p className="text-sm font-semibold text-amber-900 mb-1">Client Feedback:</p>
                <p className="text-sm text-amber-700">{existingDeliverable.client_feedback}</p>
              </div>
            )}

            {/* Review Actions (Client) */}
            {canReview && (
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  onClick={() => onApprove(existingDeliverable.deliverable_id)}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve
                </Button>
                <Button
                  onClick={() => {
                    const feedback = prompt("What changes are needed?");
                    if (feedback) {
                      onRequestChanges(existingDeliverable.deliverable_id, feedback);
                    }
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Request Changes
                </Button>
              </div>
            )}

            {existingDeliverable.status === "approved" && (
              <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                <div className="flex items-center gap-2 text-green-900">
                  <CheckCircle className="w-5 h-5" />
                  <p className="font-semibold">Deliverable Approved</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Read-only view when not applicable */}
        {!canSubmit && !existingDeliverable && (
          <div className="text-center py-8 text-slate-600">
            <p className="text-sm">Waiting for milestone to be funded...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}