import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FileText, Send, CheckCircle, Clock, Upload } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function FreelancerProposalManager({ job, myApplication, onUpdate }) {
  const { toast } = useToast();
  const [proposalText, setProposalText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachments, setAttachments] = useState([]);

  useEffect(() => {
    if (myApplication?.proposal) {
      setProposalText(myApplication.proposal);
      setAttachments(myApplication.proposal_attachments || []);
    }
  }, [myApplication]);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    try {
      const uploadPromises = files.map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => ({
        url: r.file_url,
        name: files[results.indexOf(r)].name
      }));

      setAttachments([...attachments, ...urls]);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload files",
        variant: "destructive"
      });
    }
  };

  const handleSubmitProposal = async () => {
    if (!proposalText.trim()) {
      toast({
        title: "Proposal Required",
        description: "Please write your proposal before submitting",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedApplications = (job.applications || []).map(app => {
        if (app.freelancer_email === myApplication.freelancer_email) {
          return {
            ...app,
            proposal: proposalText,
            proposal_attachments: attachments,
            proposal_submitted_at: new Date().toISOString(),
            status: 'proposal_submitted'
          };
        }
        return app;
      });

      await base44.entities.Job.update(job.id, {
        applications: updatedApplications
      });

      toast({
        title: "Proposal Submitted! ✅",
        description: "The client will review your proposal"
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error submitting proposal:", error);
      toast({
        title: "Error",
        description: "Failed to submit proposal",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const proposalStatus = myApplication?.status;
  const hasSubmitted = proposalStatus === 'proposal_submitted' || myApplication?.proposal;

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          Your Proposal
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasSubmitted ? (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 rounded-xl border-2 border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <p className="font-semibold text-green-900">Proposal Submitted</p>
              </div>
              <p className="text-sm text-green-700">
                The client is reviewing your proposal. You'll be notified of their decision.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl">
              <h4 className="font-semibold text-slate-900 mb-2">Your Proposal:</h4>
              <p className="text-sm text-slate-700 whitespace-pre-line">{myApplication.proposal}</p>
            </div>

            {myApplication.proposal_attachments && myApplication.proposal_attachments.length > 0 && (
              <div>
                <h4 className="font-semibold text-slate-900 mb-2">Attachments:</h4>
                <div className="space-y-2">
                  {myApplication.proposal_attachments.map((att, idx) => (
                    <a
                      key={idx}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <p className="text-sm text-blue-900 underline">{att.name}</p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-blue-600" />
                <p className="font-semibold text-blue-900">Action Required</p>
              </div>
              <p className="text-sm text-blue-700">
                The client has moved to the Proposal Review stage. Please submit your detailed proposal.
              </p>
            </div>

            <div>
              <Label htmlFor="proposal">Proposal *</Label>
              <Textarea
                id="proposal"
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                placeholder="Describe your approach, timeline, deliverables, and why you're the best fit for this project..."
                rows={8}
                className="mt-2"
              />
            </div>

            <div>
              <Label>Attachments (Optional)</Label>
              <div className="mt-2 space-y-2">
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  id="proposal-files"
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('proposal-files').click()}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Files (Portfolio, Resume, etc.)
                </Button>
                
                {attachments.length > 0 && (
                  <div className="space-y-2">
                    {attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                        <p className="text-sm text-slate-700">{att.name}</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Button
              onClick={handleSubmitProposal}
              disabled={isSubmitting || !proposalText.trim()}
              className="w-full h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              {isSubmitting ? 'Submitting...' : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Proposal
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}