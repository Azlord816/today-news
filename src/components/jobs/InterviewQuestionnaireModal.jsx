import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, CheckCircle, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";

export default function InterviewQuestionnaireModal({ isOpen, onClose, questions, onSubmit, jobTitle }) {
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    // Check all questions are answered
    const unanswered = questions.filter((_, idx) => !answers[idx]?.trim());
    if (unanswered.length > 0) {
      alert(`Please answer all ${questions.length} questions`);
      return;
    }

    setIsSubmitting(true);
    
    try {
      // AI Analysis of answers
      const analysisPrompt = `You are an expert recruiter analyzing a job application for: ${jobTitle}

Here are the interview questions and candidate answers:

${questions.map((q, idx) => `
Question ${idx + 1}: ${q}
Answer: ${answers[idx]}
`).join('\n')}

Provide a comprehensive analysis of this candidate with:
1. Overall Match Score (0-100) - How well do they fit this role?
2. Key Strengths (3-5 specific points about why they're a good fit)
3. Weaknesses (2-4 areas where they may lack experience or skills)
4. Critical Concerns (1-3 red flags or important questions that need clarification)
5. Areas for Clarification (3-5 specific interview questions to ask this candidate)
6. Experience Match Score (0-100) - Based on their demonstrated experience
7. Final Recommendation (one of: "Highly Recommended", "Recommended", "Consider with Reservations", "Not Recommended")

Be thorough, specific, and actionable in your analysis.`;

      const analysis = await base44.integrations.Core.InvokeLLM({
        prompt: analysisPrompt,
        response_json_schema: {
          type: "object",
          properties: {
            overall_score: { type: "number" },
            key_strengths: { type: "array", items: { type: "string" } },
            weaknesses: { type: "array", items: { type: "string" } },
            concerns: { type: "array", items: { type: "string" } },
            areas_for_clarification: { type: "array", items: { type: "string" } },
            experience_match: { type: "number" },
            recommendation: { type: "string" }
          }
        }
      });

      onSubmit({
        questions: questions.map((q, idx) => ({
          question: q,
          answer: answers[idx]
        })),
        ai_analysis: analysis,
        submitted_date: new Date().toISOString()
      });

      onClose();
    } catch (error) {
      console.error("Error submitting questionnaire:", error);
      alert("Failed to submit. Please try again.");
    }
    
    setIsSubmitting(false);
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
          className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto"
        >
          <Card className="border-0 shadow-2xl bg-white">
            <CardHeader className="border-b border-slate-200 sticky top-0 bg-white z-10">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">Screening Questions</CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    Answer all questions to complete your application • {questions.length} Questions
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

            <CardContent className="p-6 space-y-6">
              {questions.map((question, idx) => (
                <div key={idx} className="space-y-3">
                  <Label className="text-base font-semibold text-slate-900">
                    Question {idx + 1} of {questions.length}
                  </Label>
                  <p className="text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    {question}
                  </p>
                  <Textarea
                    value={answers[idx] || ""}
                    onChange={(e) => setAnswers({...answers, [idx]: e.target.value})}
                    placeholder="Type your answer here..."
                    className="min-h-32"
                    rows={4}
                  />
                  <div className="flex justify-end">
                    <Badge variant="outline" className="text-xs">
                      {answers[idx]?.trim() ? <CheckCircle className="w-3 h-3 mr-1 text-green-600" /> : null}
                      {answers[idx]?.trim() ? "Answered" : "Not answered yet"}
                    </Badge>
                  </div>
                </div>
              ))}

              <div className="pt-6 border-t border-slate-200">
                <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl border border-orange-200 mb-4">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-orange-900 mb-1">
                        AI-Powered Analysis
                      </p>
                      <p className="text-xs text-orange-700">
                        Your answers will be analyzed by AI to provide the employer with:
                        <br />• Detailed strengths and weaknesses assessment
                        <br />• Match score and experience evaluation
                        <br />• Specific areas for further discussion
                        <br />• Overall hiring recommendation
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || questions.some((_, idx) => !answers[idx]?.trim())}
                  className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 h-14 text-lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Analyzing & Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Submit Application
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}