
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

import CourseForm from "../components/courses/CourseForm";
import AICourseAssistant from "../components/courses/AICourseAssistant";

export default function CreateCourse() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [courseData, setCourseData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkSellerAccess();
  }, []);

  const checkSellerAccess = async () => {
    setIsCheckingAccess(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role === 'admin' || (user.user_type === 'seller' && user.seller_approved)) {
        setIsCheckingAccess(false);
        return;
      }

      alert("You need to be an approved seller to create courses.");
      navigate(createPageUrl("CoursesHub"));
    } catch (error) {
      alert("Please log in to create courses.");
      navigate(createPageUrl("CoursesHub"));
    }
  };

  const handleAIAssist = async (aiGeneratedData) => {
    setCourseData(aiGeneratedData);
  };

  const handleSubmit = async (finalData) => {
    setIsSubmitting(true);
    try {
      await base44.entities.Course.create({
        ...finalData,
        status: 'draft',
        admin_approved: false,
        affiliate_enabled: false,
        affiliate_approved: false,
        affiliate_program_ids: [],
        affiliate_commission_rate: null,
        rating: 0,
        reviews: [],
        reviews_count: 0,
        enrolled_count: 0,
        enrolled_students: [],
        likes_count: 0,
        liked_by: [],
        shares_count: 0
      });

      alert("Course created successfully!");
      navigate(createPageUrl("CoursesHub"));
    } catch (error) {
      console.error("Error saving course:", error);
      alert("Failed to save course. Please try again.");
    }
    setIsSubmitting(false);
  };

  if (isCheckingAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8 flex items-center justify-center">
        <p className="text-slate-600">Checking access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("CoursesHub"))}
            className="mb-4 rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Courses
          </Button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Create New Course
              </h1>
              <p className="text-slate-600 mt-1">Create manually or use AI assistance</p>
            </div>
          </div>
        </motion.div>

        {currentUser && currentUser.user_type === 'seller' && !currentUser.seller_approved && (
          <Alert className="mb-6 border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              Your seller account is pending approval. Courses will be saved as drafts until approved.
            </AlertDescription>
          </Alert>
        )}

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
            {!courseData ? (
              <AICourseAssistant 
                onAssist={handleAIAssist} 
                isProcessing={isProcessing}
                setIsProcessing={setIsProcessing}
              />
            ) : (
              <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-2xl">Review & Finalize</CardTitle>
                </CardHeader>
                <CardContent>
                  <CourseForm initialData={courseData} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="manual">
            <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Course Details</CardTitle>
              </CardHeader>
              <CardContent>
                <CourseForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
