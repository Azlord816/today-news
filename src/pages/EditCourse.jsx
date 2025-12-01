
import React, { useState, useEffect } from "react";
import { Course } from "@/api/entities";
import { User } from "@/api/entities";
import { UploadFile, InvokeLLM } from "@/api/integrations";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Trash2, Upload, X, Loader2, Plus, Minus, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProgramItemManager from "../components/seller/ProgramItemManager";

const CATEGORIES = ["programming", "business", "design", "marketing", "data_science", "language", "music", "photography", "fitness", "other"];
const LEVELS = ["beginner", "intermediate", "advanced"];

// CourseForm component definition - encapsulating the core form logic
const CourseForm = ({ initialData, onSubmit, isSubmitting }) => {
  const [courseFormData, setCourseFormData] = useState(initialData);
  const [selectedSessionForQuiz, setSelectedSessionForQuiz] = useState(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isUploadingPresentation, setIsUploadingPresentation] = useState(false);
  const [isUploadingRecording, setIsUploadingRecording] = useState(false);

  useEffect(() => {
    if (initialData) {
      setCourseFormData(initialData);
      // Set first session as selected if available and not already selected
      if (initialData.live_sessions && initialData.live_sessions.length > 0 && selectedSessionForQuiz === null) {
        setSelectedSessionForQuiz(0);
      } else if (!initialData.live_sessions || initialData.live_sessions.length === 0) {
        setSelectedSessionForQuiz(null); // Clear selection if no sessions
      }
    }
  }, [initialData]);

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file");
      return;
    }

    setIsUploadingThumbnail(true);
    try {
      const { file_url } = await UploadFile({ file });
      setCourseFormData({...courseFormData, thumbnail_url: file_url});
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload thumbnail");
    }
    setIsUploadingThumbnail(false);
  };

  const handlePresentationUpload = async (e, sessionIndex) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.includes('pdf') && !file.type.includes('presentation') && !file.type.includes('powerpoint')) {
      alert("Please upload a PDF or presentation file");
      return;
    }

    setIsUploadingPresentation(true);
    try {
      const { file_url } = await UploadFile({ file });
      const sessions = [...courseFormData.live_sessions];
      sessions[sessionIndex].presentation_url = file_url;
      setCourseFormData({...courseFormData, live_sessions: sessions});
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload presentation");
    }
    setIsUploadingPresentation(false);
  };

  const handleRecordingUpload = async (e, sessionIndex) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      alert("Please upload a video file");
      return;
    }

    setIsUploadingRecording(true);
    try {
      const { file_url } = await UploadFile({ file });
      const sessions = [...courseFormData.live_sessions];
      sessions[sessionIndex].recording_url = file_url;
      setCourseFormData({...courseFormData, live_sessions: sessions});
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload recording");
    }
    setIsUploadingRecording(false);
  };

  const addSyllabusModule = () => {
    const syllabus = courseFormData.syllabus ? [...courseFormData.syllabus] : [];
    syllabus.push({
      module_title: "",
      lessons: [""]
    });
    setCourseFormData({...courseFormData, syllabus});
  };

  const removeSyllabusModule = (index) => {
    const syllabus = [...courseFormData.syllabus];
    syllabus.splice(index, 1);
    setCourseFormData({...courseFormData, syllabus});
  };

  const updateSyllabusModule = (index, field, value) => {
    const syllabus = [...courseFormData.syllabus];
    syllabus[index][field] = value;
    setCourseFormData({...courseFormData, syllabus});
  };

  const addLesson = (moduleIndex) => {
    const syllabus = [...courseFormData.syllabus];
    syllabus[moduleIndex].lessons.push("");
    setCourseFormData({...courseFormData, syllabus});
  };

  const removeLesson = (moduleIndex, lessonIndex) => {
    const syllabus = [...courseFormData.syllabus];
    syllabus[moduleIndex].lessons.splice(lessonIndex, 1);
    setCourseFormData({...courseFormData, syllabus});
  };

  const updateLesson = (moduleIndex, lessonIndex, value) => {
    const syllabus = [...courseFormData.syllabus];
    syllabus[moduleIndex].lessons[lessonIndex] = value;
    setCourseFormData({...courseFormData, syllabus});
  };

  const addLiveSession = () => {
    const sessions = courseFormData.live_sessions ? [...courseFormData.live_sessions] : [];
    const sessionId = `session-${Date.now()}`;
    sessions.push({
      session_id: sessionId,
      title: "",
      scheduled_date: "",
      duration_minutes: 60,
      meeting_link: "",
      presentation_url: null,
      recording_url: null,
      quiz_questions: []
    });
    setCourseFormData({...courseFormData, live_sessions: sessions});
    setSelectedSessionForQuiz(sessions.length - 1);
  };

  const removeLiveSession = (index) => {
    const sessions = [...courseFormData.live_sessions];
    sessions.splice(index, 1);
    setCourseFormData({...courseFormData, live_sessions: sessions});
    if (selectedSessionForQuiz !== null && selectedSessionForQuiz >= sessions.length) {
      setSelectedSessionForQuiz(Math.max(0, sessions.length - 1));
    } else if (sessions.length === 0) {
      setSelectedSessionForQuiz(null);
    }
  };

  const updateLiveSession = (index, field, value) => {
    const sessions = [...courseFormData.live_sessions];
    sessions[index][field] = value;
    setCourseFormData({...courseFormData, live_sessions: sessions});
  };

  const addQuizQuestion = () => {
    if (selectedSessionForQuiz === null || !courseFormData.live_sessions[selectedSessionForQuiz]) {
      alert("Please create and select a session first");
      return;
    }

    const sessions = [...courseFormData.live_sessions];
    const questions = sessions[selectedSessionForQuiz].quiz_questions || [];
    questions.push({
      question: "",
      options: ["", "", "", ""],
      correct_answer: "",
      explanation: "",
      difficulty: "medium"
    });
    sessions[selectedSessionForQuiz].quiz_questions = questions;
    setCourseFormData({...courseFormData, live_sessions: sessions});
  };

  const removeQuizQuestion = (questionIndex) => {
    const sessions = [...courseFormData.live_sessions];
    const questions = [...sessions[selectedSessionForQuiz].quiz_questions];
    questions.splice(questionIndex, 1);
    sessions[selectedSessionForQuiz].quiz_questions = questions;
    setCourseFormData({...courseFormData, live_sessions: sessions});
  };

  const updateQuizQuestion = (questionIndex, field, value) => {
    const sessions = [...courseFormData.live_sessions];
    const questions = [...sessions[selectedSessionForQuiz].quiz_questions];
    questions[questionIndex][field] = value;
    sessions[selectedSessionForQuiz].quiz_questions = questions;
    setCourseFormData({...courseFormData, live_sessions: sessions});
  };

  const updateQuizOption = (questionIndex, optionIndex, value) => {
    const sessions = [...courseFormData.live_sessions];
    const questions = [...sessions[selectedSessionForQuiz].quiz_questions];
    questions[questionIndex].options[optionIndex] = value;
    sessions[selectedSessionForQuiz].quiz_questions = questions;
    setCourseFormData({...courseFormData, live_sessions: sessions});
  };

  const generateQuizWithAI = async () => {
    if (selectedSessionForQuiz === null || !courseFormData.live_sessions[selectedSessionForQuiz]) {
      alert("Please select a session first");
      return;
    }

    const session = courseFormData.live_sessions[selectedSessionForQuiz];
    if (!session.title) {
      alert("Please add a session title first");
      return;
    }

    setIsGeneratingQuiz(true);
    try {
      const prompt = `Generate 5 multiple choice quiz questions for a live course session titled "${session.title}" in the "${courseFormData.title}" course. 
      Each question should test understanding of the topic with 4 options (A, B, C, D).
      Include the correct answer and a brief explanation for why it's correct.
      Make the questions progressive in difficulty. The explanation should be concise, ideally 1-2 sentences.`;

      const result = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  options: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 4,
                    maxItems: 4
                  },
                  correct_answer: { type: "string" },
                  explanation: { type: "string" },
                  difficulty: { 
                    type: "string",
                    enum: ["easy", "medium", "hard"]
                  }
                },
                required: ["question", "options", "correct_answer", "explanation", "difficulty"]
              }
            }
          },
          required: ["questions"]
        }
      });

      const sessions = [...courseFormData.live_sessions];
      sessions[selectedSessionForQuiz].quiz_questions = result.questions.map(q => ({
        ...q,
        // Ensure correct answer is one of the options, otherwise default to first option
        correct_answer: q.options.includes(q.correct_answer) ? q.correct_answer : q.options[0]
      }));
      setCourseFormData({...courseFormData, live_sessions: sessions});
      
      alert("Quiz questions generated successfully!");
    } catch (error) {
      console.error("AI generation error:", error);
      alert("Failed to generate quiz questions. Please check the session title and try again.");
    }
    setIsGeneratingQuiz(false);
  };

  const addContentSuggestion = () => {
    const suggestions = courseFormData.ai_content_suggestions ? [...courseFormData.ai_content_suggestions] : [];
    suggestions.push("");
    setCourseFormData({...courseFormData, ai_content_suggestions: suggestions});
  };

  const removeContentSuggestion = (index) => {
    const suggestions = [...courseFormData.ai_content_suggestions];
    suggestions.splice(index, 1);
    setCourseFormData({...courseFormData, ai_content_suggestions: suggestions});
  };

  const updateContentSuggestion = (index, value) => {
    const suggestions = [...courseFormData.ai_content_suggestions];
    suggestions[index] = value;
    setCourseFormData({...courseFormData, ai_content_suggestions: suggestions});
  };

  const handleInternalSave = () => {
    if (!courseFormData.title || !courseFormData.instructor) {
      alert("Please fill in required fields: Title and Instructor");
      return;
    }
    onSubmit(courseFormData);
  };

  const selectedSession = selectedSessionForQuiz !== null && courseFormData.live_sessions ? courseFormData.live_sessions[selectedSessionForQuiz] : null;
  const selectedQuestions = selectedSession?.quiz_questions || [];

  return (
    <Tabs defaultValue="basic" className="w-full">
      <TabsList className="grid w-full grid-cols-5 mb-6">
        <TabsTrigger value="basic">Basic Info</TabsTrigger>
        <TabsTrigger value="syllabus">Syllabus</TabsTrigger>
        <TabsTrigger value="sessions">Live Sessions</TabsTrigger>
        <TabsTrigger value="quiz">
          Quiz
          {selectedSession && selectedQuestions.length > 0 && (
            <Badge className="ml-2 bg-purple-100 text-purple-700">
              {selectedQuestions.length}
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="content">Content Tips</TabsTrigger>
      </TabsList>

      {/* BASIC INFO TAB */}
      <TabsContent value="basic" className="space-y-6">
        
        <div className="space-y-2">
          <Label className="text-sm font-semibold text-slate-700">
            Course Thumbnail
          </Label>
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-cyan-400 transition-colors">
            <input
              type="file"
              id="thumbnail-upload"
              accept="image/*"
              onChange={handleThumbnailUpload}
              className="hidden"
            />
            <label htmlFor="thumbnail-upload" className="cursor-pointer">
              {courseFormData.thumbnail_url ? (
                <div className="relative inline-block">
                  <img
                    src={courseFormData.thumbnail_url}
                    alt="Course thumbnail"
                    className="w-full max-w-md h-48 object-cover rounded-lg"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                    <p className="text-white font-medium">Click to change</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center">
                    {isUploadingThumbnail ? (
                      <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
                    ) : (
                      <Upload className="w-8 h-8 text-cyan-600" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {isUploadingThumbnail ? "Uploading..." : "Click to upload thumbnail"}
                  </p>
                </div>
              )}
            </label>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="title">Course Title *</Label>
            <Input
              id="title"
              value={courseFormData.title || ""}
              onChange={(e) => setCourseFormData({...courseFormData, title: e.target.value})}
              className="h-12 rounded-xl border-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructor">Instructor Name *</Label>
            <Input
              id="instructor"
              value={courseFormData.instructor || ""}
              onChange={(e) => setCourseFormData({...courseFormData, instructor: e.target.value})}
              className="h-12 rounded-xl border-2"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={courseFormData.description || ""}
            onChange={(e) => setCourseFormData({...courseFormData, description: e.target.value})}
            className="min-h-32 rounded-xl border-2"
            rows={6}
          />
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={courseFormData.category || ""}
              onValueChange={(value) => setCourseFormData({...courseFormData, category: value})}
            >
              <SelectTrigger className="h-12 rounded-xl border-2">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>
                    {cat.replace('_', ' ').charAt(0).toUpperCase() + cat.replace('_', ' ').slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="level">Level</Label>
            <Select
              value={courseFormData.level || ""}
              onValueChange={(value) => setCourseFormData({...courseFormData, level: value})}
            >
              <SelectTrigger className="h-12 rounded-xl border-2">
                <SelectValue placeholder="Select level" />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map(level => (
                  <SelectItem key={level} value={level}>
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={courseFormData.status || "draft"}
              onValueChange={(value) => setCourseFormData({...courseFormData, status: value})}
            >
              <SelectTrigger className="h-12 rounded-xl border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="price">Price ($)</Label>
            <Input
              id="price"
              type="number"
              min="0"
              step="0.01"
              value={courseFormData.price || 0}
              onChange={(e) => setCourseFormData({...courseFormData, price: parseFloat(e.target.value) || 0})}
              className="h-12 rounded-xl border-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Duration (hours)</Label>
            <Input
              id="duration"
              type="number"
              min="0"
              step="0.5"
              value={courseFormData.duration_hours || 0}
              onChange={(e) => setCourseFormData({...courseFormData, duration_hours: parseFloat(e.target.value) || 0})}
              className="h-12 rounded-xl border-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Input
              id="currency"
              value={courseFormData.currency || "USD"}
              onChange={(e) => setCourseFormData({...courseFormData, currency: e.target.value})}
              className="h-12 rounded-xl border-2"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="video_url">Intro Video URL (Optional)</Label>
          <Input
            id="video_url"
            type="url"
            value={courseFormData.video_url || ""}
            onChange={(e) => setCourseFormData({...courseFormData, video_url: e.target.value})}
            placeholder="https://youtube.com/watch?v=..."
            className="h-12 rounded-xl border-2"
          />
        </div>
      </TabsContent>

      {/* SYLLABUS TAB */}
      <TabsContent value="syllabus" className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-600">Add modules and lessons to your course</p>
          <Button
            type="button"
            onClick={addSyllabusModule}
            size="sm"
            className="bg-cyan-600 hover:bg-cyan-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Module
          </Button>
        </div>

        {(!courseFormData.syllabus || courseFormData.syllabus.length === 0) ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-600">No modules yet. Click "Add Module" to get started.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {courseFormData.syllabus.map((module, moduleIndex) => (
              <Card key={moduleIndex} className="border-2">
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <Label className="text-xs text-slate-500 mb-2 block">
                        Module {moduleIndex + 1}
                      </Label>
                      <Input
                        value={module.module_title || ""}
                        onChange={(e) => updateSyllabusModule(moduleIndex, 'module_title', e.target.value)}
                        placeholder="Module title..."
                        className="font-semibold"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSyllabusModule(moduleIndex)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {module.lessons.map((lesson, lessonIndex) => (
                    <div key={lessonIndex} className="flex items-center gap-2">
                      <Input
                        value={lesson || ""}
                        onChange={(e) => updateLesson(moduleIndex, lessonIndex, e.target.value)}
                        placeholder={`Lesson ${lessonIndex + 1}...`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLesson(moduleIndex, lessonIndex)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addLesson(moduleIndex)}
                    className="w-full border-2"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Lesson
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* LIVE SESSIONS TAB */}
      <TabsContent value="sessions" className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-slate-600">Schedule live sessions for your course</p>
            <p className="text-xs text-slate-500 mt-1">💡 Tip: Use Zoom or Google Meet for screen sharing and recording</p>
          </div>
          <Button
            type="button"
            onClick={addLiveSession}
            size="sm"
            className="bg-cyan-600 hover:bg-cyan-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Session
          </Button>
        </div>

        {(!courseFormData.live_sessions || courseFormData.live_sessions.length === 0) ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-600">No sessions yet. Click "Add Session" to schedule one.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {courseFormData.live_sessions.map((session, index) => (
              <Card key={index} className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <Badge variant="outline">Session {index + 1}</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLiveSession(index)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm mb-2 block">Session Title</Label>
                      <Input
                        value={session.title || ""}
                        onChange={(e) => updateLiveSession(index, 'title', e.target.value)}
                        placeholder="e.g., Introduction to React Hooks"
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm mb-2 block">Scheduled Date & Time</Label>
                        <Input
                          type="datetime-local"
                          value={session.scheduled_date ? new Date(session.scheduled_date).toISOString().slice(0, 16) : ""}
                          onChange={(e) => updateLiveSession(index, 'scheduled_date', new Date(e.target.value).toISOString())}
                        />
                      </div>

                      <div>
                        <Label className="text-sm mb-2 block">Duration (minutes)</Label>
                        <Input
                          type="number"
                          min="15"
                          step="15"
                          value={session.duration_minutes || 60}
                          onChange={(e) => updateLiveSession(index, 'duration_minutes', parseInt(e.target.value))}
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm mb-2 block">Meeting Link (Zoom, Google Meet, etc.)</Label>
                      <Input
                        type="url"
                        value={session.meeting_link || ""}
                        onChange={(e) => updateLiveSession(index, 'meeting_link', e.target.value)}
                        placeholder="https://zoom.us/j/..."
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        💡 Enable screen sharing and recording in your meeting platform to present slides
                      </p>
                    </div>

                    {/* Presentation Upload */}
                    <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200">
                      <Label className="text-sm mb-2 block font-semibold">
                        📊 Presentation Slides (Optional)
                      </Label>
                      <p className="text-xs text-slate-600 mb-3">Upload your slides/PDF that you'll share during the live session</p>
                      
                      {session.presentation_url ? (
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <a 
                            href={session.presentation_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-indigo-600 hover:underline flex items-center gap-2"
                          >
                            <span>📄</span>
                            View Presentation
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const sessions = [...courseFormData.live_sessions];
                              sessions[index].presentation_url = null;
                              setCourseFormData({...courseFormData, live_sessions: sessions});
                            }}
                            className="text-red-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <input
                            type="file"
                            id={`presentation-upload-${index}`}
                            accept=".pdf,.ppt,.pptx"
                            onChange={(e) => handlePresentationUpload(e, index)}
                            className="hidden"
                          />
                          <label htmlFor={`presentation-upload-${index}`}>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isUploadingPresentation}
                              className="w-full"
                              onClick={(e) => {
                                e.preventDefault(); // Prevent default form submission
                                document.getElementById(`presentation-upload-${index}`).click();
                              }}
                            >
                              {isUploadingPresentation ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  Upload Slides (PDF/PPT)
                                </>
                              )}
                            </Button>
                          </label>
                        </>
                      )}
                    </div>

                    {/* Recording Upload */}
                    <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                      <Label className="text-sm mb-2 block font-semibold">
                        🎥 Session Recording (After Live Session)
                      </Label>
                      <p className="text-xs text-slate-600 mb-3">Upload the recorded session video for students who missed the live class</p>
                      
                      {session.recording_url ? (
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <a 
                            href={session.recording_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-red-600 hover:underline flex items-center gap-2"
                          >
                            <span>🎬</span>
                            View Recording
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const sessions = [...courseFormData.live_sessions];
                              sessions[index].recording_url = null;
                              setCourseFormData({...courseFormData, live_sessions: sessions});
                            }}
                            className="text-red-600"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <input
                            type="file"
                            id={`recording-upload-${index}`}
                            accept="video/*"
                            onChange={(e) => handleRecordingUpload(e, index)}
                            className="hidden"
                          />
                          <label htmlFor={`recording-upload-${index}`}>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isUploadingRecording}
                              className="w-full"
                              onClick={(e) => {
                                e.preventDefault(); // Prevent default form submission
                                document.getElementById(`recording-upload-${index}`).click();
                              }}
                            >
                              {isUploadingRecording ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  Upload Recording
                                </>
                              )}
                            </Button>
                          </label>
                        </>
                      )}
                    </div>

                    {session.quiz_questions && session.quiz_questions.length > 0 && (
                      <Badge className="bg-purple-100 text-purple-700">
                        {session.quiz_questions.length} Quiz Questions
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>

      {/* QUIZ TAB - ENHANCED */}
      <TabsContent value="quiz" className="space-y-4">
        {/* Session Selector */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 p-4 bg-purple-50 rounded-xl border-2 border-purple-200">
          <div className="flex-1 w-full sm:w-auto mb-4 sm:mb-0">
            <Label className="text-sm font-semibold text-slate-700 mb-2 block">
              Select Session to Add Quiz Questions
            </Label>
            <Select
              value={selectedSessionForQuiz !== null ? selectedSessionForQuiz.toString() : ""}
              onValueChange={(value) => setSelectedSessionForQuiz(parseInt(value))}
            >
              <SelectTrigger className="h-12 rounded-xl border-2 bg-white">
                <SelectValue placeholder="Choose a session..." />
              </SelectTrigger>
              <SelectContent>
                {courseFormData.live_sessions && courseFormData.live_sessions.length > 0 ? (
                  courseFormData.live_sessions.map((session, idx) => (
                    <SelectItem key={idx} value={idx.toString()}>
                      Session {idx + 1}: {session.title || "Untitled"}
                      {session.quiz_questions && session.quiz_questions.length > 0 && (
                        <Badge className="ml-2 bg-purple-100 text-purple-700">
                          {session.quiz_questions.length} Q
                        </Badge>
                      )}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="none" disabled>No sessions available</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex gap-2 ml-0 sm:ml-4 w-full sm:w-auto">
            <Button
              onClick={generateQuizWithAI}
              disabled={isGeneratingQuiz || selectedSessionForQuiz === null || !courseFormData.live_sessions[selectedSessionForQuiz]?.title}
              variant="outline"
              className="border-purple-300 text-purple-600 hover:bg-purple-50 w-full sm:w-auto"
            >
              {isGeneratingQuiz ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Generate
                </>
              )}
            </Button>
            <Button
              onClick={addQuizQuestion}
              disabled={selectedSessionForQuiz === null}
              className="bg-cyan-600 hover:bg-cyan-700 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Question
            </Button>
          </div>
        </div>

        {selectedSession ? (
          <>
            {selectedQuestions.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-purple-300 rounded-xl bg-purple-50/30">
                <Sparkles className="w-16 h-16 text-purple-300 mx-auto mb-4" />
                <p className="text-slate-600 font-medium mb-2">No questions yet for this session</p>
                <p className="text-sm text-slate-500">Click "Add Question" or "AI Generate" to create questions</p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedQuestions.map((q, qIndex) => (
                  <Card key={qIndex} className="border-2 bg-gradient-to-br from-white to-purple-50/30">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <Badge className="bg-purple-100 text-purple-700">
                          Question {qIndex + 1}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeQuizQuestion(qIndex)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <Label className="text-sm mb-2 block">Question</Label>
                          <Textarea
                            value={q.question || ""}
                            onChange={(e) => updateQuizQuestion(qIndex, 'question', e.target.value)}
                            placeholder="Type your question here..."
                            rows={2}
                          />
                        </div>

                        <div className="grid md:grid-cols-2 gap-3">
                          {[0, 1, 2, 3].map(optIdx => (
                            <div key={optIdx}>
                              <Label className="text-xs mb-1 block">Option {String.fromCharCode(65 + optIdx)}</Label>
                              <Input
                                value={q.options?.[optIdx] || ""}
                                onChange={(e) => updateQuizOption(qIndex, optIdx, e.target.value)}
                                placeholder={`Option ${String.fromCharCode(65 + optIdx)}...`}
                              />
                            </div>
                          ))}
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm mb-2 block">Correct Answer</Label>
                            <Select
                              value={q.correct_answer || ""}
                              onValueChange={(value) => updateQuizQuestion(qIndex, 'correct_answer', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select correct answer" />
                              </SelectTrigger>
                              <SelectContent>
                                {q.options?.map((opt, idx) => opt && (
                                  <SelectItem key={idx} value={opt}>
                                    {String.fromCharCode(65 + idx)}: {opt}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label className="text-sm mb-2 block">Difficulty</Label>
                            <Select
                              value={q.difficulty || "medium"}
                              onValueChange={(value) => updateQuizQuestion(qIndex, 'difficulty', value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="easy">Easy</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="hard">Hard</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <Label className="text-sm mb-2 block">Explanation (Why this answer is correct)</Label>
                          <Textarea
                            value={q.explanation || ""}
                            onChange={(e) => updateQuizQuestion(qIndex, 'explanation', e.target.value)}
                            placeholder="Explain why this is the correct answer..."
                            rows={2}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl">
            <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 font-medium">Please select a session first</p>
            <p className="text-sm text-slate-500 mt-2">Choose a session from the dropdown above to add quiz questions</p>
          </div>
        )}
      </TabsContent>

      {/* CONTENT TIPS TAB */}
      <TabsContent value="content" className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-600">Add content tips and suggestions for your course</p>
          <Button
            type="button"
            onClick={addContentSuggestion}
            size="sm"
            className="bg-cyan-600 hover:bg-cyan-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Tip
          </Button>
        </div>

        {(!courseFormData.ai_content_suggestions || courseFormData.ai_content_suggestions.length === 0) ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-600">No tips yet. Click "Add Tip" to create one.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {courseFormData.ai_content_suggestions.map((suggestion, index) => (
              <div key={index} className="flex items-start gap-2 p-4 bg-cyan-50 rounded-lg border border-cyan-100">
                <span className="text-cyan-600 mt-1">✓</span>
                <Input
                  value={suggestion || ""}
                  onChange={(e) => updateContentSuggestion(index, e.target.value)}
                  placeholder="Add a content tip..."
                  className="flex-1 bg-white"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeContentSuggestion(index)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      {/* Action Buttons for CourseForm */}
      <div className="flex gap-4 pt-6 border-t mt-8">
        <Button
          onClick={handleInternalSave}
          disabled={isSubmitting}
          className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-lg"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </Tabs>
  );
};
// End CourseForm component definition


export default function EditCourse() {
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false); // This will be passed as isSubmitting to CourseForm

  useEffect(() => {
    loadCourse();
  }, []);

  const loadCourse = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      const urlParams = new URLSearchParams(window.location.search);
      const courseId = urlParams.get("id");

      if (!courseId) {
        navigate(createPageUrl("CoursesHub"));
        return;
      }

      const data = await Course.list();
      const foundCourse = data.find(c => c.id === courseId);

      if (!foundCourse) {
        alert("Course not found");
        navigate(createPageUrl("CoursesHub"));
        return;
      }

      if (foundCourse.created_by !== user.email && user.role !== 'admin') {
        alert("You don't have permission to edit this course");
        navigate(createPageUrl("CourseDetail") + "?id=" + courseId);
        return;
      }

      setCourse(foundCourse);
      
    } catch (error) {
      console.error("Error loading course:", error);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (updatedCourseData) => {
    setIsSaving(true);
    try {
      await Course.update(updatedCourseData.id, updatedCourseData);
      alert("Course updated successfully!");
      // Optionally navigate back to detail page or refresh data
      navigate(createPageUrl("CourseDetail") + "?id=" + updatedCourseData.id);
      loadCourse(); // Reload course data to reflect changes and update ProgramItemManager if needed
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to update course");
    }
    setIsSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this course? This action cannot be undone.")) {
      return;
    }

    try {
      await Course.delete(course.id);
      alert("Course deleted successfully");
      navigate(createPageUrl("CoursesHub"));
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete course");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-cyan-600 animate-spin" />
      </div>
    );
  }

  if (!course) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <Button
          variant="outline"
          onClick={() => navigate(createPageUrl("CourseDetail") + "?id=" + course.id)}
          className="mb-4 rounded-xl border-2"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Course
        </Button>

        <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
          Edit Course
        </h1>
        <p className="text-slate-600 mt-1">Update your course details, syllabus, and content</p>
      </motion.div>

      <div className="max-w-5xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-2xl">Course Details</CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <CourseForm 
                initialData={course}
                onSubmit={handleSubmit}
                isSubmitting={isSaving}
              />
            </CardContent>
          </Card>
        </motion.div>

        {/* Affiliate Programs Management */}
        {course && (
          <ProgramItemManager 
            currentItemId={course.id}
            currentItemType="course"
            onUpdate={loadCourse}
          />
        )}

        {/* Delete Button, now outside CourseForm but within the main content area */}
        <Button
          onClick={handleDelete}
          variant="outline"
          className="h-14 px-8 rounded-xl border-2 border-red-300 text-red-600 hover:bg-red-50 w-full md:w-auto mt-6"
        >
          <Trash2 className="w-5 h-5 mr-2" />
          Delete Course
        </Button>
      </div>
    </div>
  );
}
