import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, FileText, Loader2, CheckCircle, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { getErrorMessage } from "@/components/shared/ErrorHandler";

export default function ResumeUploadModal({ isOpen, onClose, onComplete, userEmail }) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [existingResume, setExistingResume] = useState(null);
  const [useExisting, setUseExisting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      checkExistingResume();
    }
  }, [isOpen]);

  const checkExistingResume = async () => {
    try {
      const user = await base44.auth.me();
      if (user.resume_url) {
        setExistingResume({
          url: user.resume_url,
          uploaded_at: user.resume_uploaded_at
        });
      }
    } catch (error) {
      console.log("No existing resume found");
    }
  };

  const handleUseExistingResume = () => {
    setUseExisting(true);
    setUploadedFile(existingResume);
    
    toast({
      title: "Using existing resume",
      description: "Your current resume will be used for this application"
    });

    setTimeout(() => {
      onComplete();
    }, 1500);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or Word document (.pdf, .doc, .docx)",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 5MB",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      // Update user profile with resume URL
      await base44.auth.updateMe({
        resume_url: file_url,
        resume_uploaded_at: new Date().toISOString()
      });

      setUploadedFile({ name: file.name, url: file_url });
      
      toast({
        title: "Resume uploaded successfully!",
        description: "You can now proceed with your application"
      });

      // Auto-proceed after a short delay
      setTimeout(() => {
        onComplete();
      }, 1500);

    } catch (error) {
      console.error("Error uploading resume:", error);
      const errorInfo = getErrorMessage(error, 'upload');
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  const handleSkip = () => {
    onComplete();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative z-10 w-full max-w-lg"
        >
          <Card className="border-0 shadow-2xl bg-white">
            <CardHeader className="border-b border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">Upload Your Resume</CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    Add your resume to strengthen your application
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              {!uploadedFile ? (
                <div className="space-y-6">
                  {/* Existing Resume Section */}
                  {existingResume && (
                    <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                          <FileText className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-900 mb-1">
                            ✅ Resume Found in Profile
                          </h3>
                          <p className="text-sm text-green-700 mb-1">
                            Last updated: {existingResume.uploaded_at 
                              ? format(new Date(existingResume.uploaded_at), 'MMM d, yyyy')
                              : 'Unknown'}
                          </p>
                          <div className="flex gap-2 mt-3">
                            <Button
                              onClick={handleUseExistingResume}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Use Current Resume
                            </Button>
                            <a
                              href={existingResume.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button size="sm" variant="outline" className="border-green-200">
                                <Download className="w-4 h-4 mr-2" />
                                Preview
                              </Button>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Upload New Resume */}
                  <div>
                    {existingResume && (
                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex-1 h-px bg-slate-200" />
                        <span className="text-sm text-slate-500 font-semibold">or upload a new version</span>
                        <div className="flex-1 h-px bg-slate-200" />
                      </div>
                    )}

                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-indigo-400 transition-colors">
                      <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Upload className="w-8 h-8 text-indigo-600" />
                      </div>
                      <h3 className="font-semibold text-slate-900 mb-2">
                        Upload New Resume/CV
                      </h3>
                      <p className="text-sm text-slate-600 mb-4">
                        PDF or Word document (Max 5MB)
                      </p>
                      <label htmlFor="resume-upload">
                        <Button
                          type="button"
                          disabled={isUploading}
                          className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                          onClick={() => document.getElementById('resume-upload').click()}
                        >
                          {isUploading ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              Choose File
                            </>
                          )}
                        </Button>
                      </label>
                      <input
                        id="resume-upload"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-slate-200" />
                    <span className="text-sm text-slate-500">or</span>
                    <div className="flex-1 h-px bg-slate-200" />
                  </div>

                  <Button
                    onClick={handleSkip}
                    variant="outline"
                    className="w-full border-2"
                  >
                    Skip for Now
                  </Button>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-900">
                      <strong>💡 Tip:</strong> Adding a resume increases your chances of getting noticed by employers
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-green-600 mb-1">
                      {useExisting ? 'Using Existing Resume!' : 'Resume Uploaded!'}
                    </h3>
                    <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                      <FileText className="w-4 h-4" />
                      <span>{uploadedFile.name || 'Your current resume'}</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    Proceeding to screening questions...
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}