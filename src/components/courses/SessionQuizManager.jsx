import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Sparkles, Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { InvokeLLM } from "@/api/integrations";

export default function SessionQuizManager({ session, onUpdate }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const questions = session.quiz_questions || [];

  const addQuestion = () => {
    const newQuestion = {
      question: "",
      options: ["", "", "", ""],
      correct_answer: "",
      explanation: "",
      difficulty: "medium"
    };
    const updatedQuestions = [...questions, newQuestion];
    onUpdate({ ...session, quiz_questions: updatedQuestions });
  };

  const removeQuestion = (index) => {
    const updatedQuestions = questions.filter((_, i) => i !== index);
    onUpdate({ ...session, quiz_questions: updatedQuestions });
  };

  const updateQuestion = (index, field, value) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index][field] = value;
    onUpdate({ ...session, quiz_questions: updatedQuestions });
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updatedQuestions = [...questions];
    updatedQuestions[qIndex].options[optIndex] = value;
    onUpdate({ ...session, quiz_questions: updatedQuestions });
  };

  const generateQuizWithAI = async () => {
    if (!session.title) {
      alert("Please add a session title first");
      return;
    }

    setIsGenerating(true);
    try {
      const prompt = `Generate 5 quiz questions for a live course session titled "${session.title}". 
      Each question should test understanding of the topic with 4 multiple choice options.
      Include the correct answer and a brief explanation.`;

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
                    items: { type: "string" }
                  },
                  correct_answer: { type: "string" },
                  explanation: { type: "string" },
                  difficulty: { 
                    type: "string",
                    enum: ["easy", "medium", "hard"]
                  }
                }
              }
            }
          }
        }
      });

      onUpdate({ ...session, quiz_questions: result.questions });
    } catch (error) {
      console.error("AI generation error:", error);
      alert("Failed to generate quiz questions");
    }
    setIsGenerating(false);
  };

  const difficultyColors = {
    easy: "bg-green-100 text-green-700",
    medium: "bg-yellow-100 text-yellow-700",
    hard: "bg-red-100 text-red-700"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Quiz Questions</h3>
          <p className="text-sm text-gray-600">Create quiz questions for this session</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={generateQuizWithAI}
            disabled={isGenerating}
            variant="outline"
            className="border-purple-200 text-purple-600 hover:bg-purple-50"
          >
            {isGenerating ? (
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
          <Button onClick={addQuestion}>
            <Plus className="w-4 h-4 mr-2" />
            Add Question
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {questions.map((q, qIndex) => (
          <motion.div
            key={qIndex}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="bg-gradient-to-br from-white to-purple-50/30">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-purple-600">Q{qIndex + 1}</span>
                    <Badge className={difficultyColors[q.difficulty]}>
                      {q.difficulty}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeQuestion(qIndex)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Question</Label>
                  <Textarea
                    value={q.question}
                    onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                    placeholder="Enter your question..."
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Difficulty</Label>
                  <Select
                    value={q.difficulty}
                    onValueChange={(value) => updateQuestion(qIndex, 'difficulty', value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Options</Label>
                  <div className="space-y-2 mt-1">
                    {q.options.map((option, optIndex) => (
                      <div key={optIndex} className="flex gap-2 items-center">
                        <span className="text-sm font-medium text-gray-600 w-6">
                          {String.fromCharCode(65 + optIndex)}.
                        </span>
                        <Input
                          value={option}
                          onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Correct Answer</Label>
                  <Input
                    value={q.correct_answer}
                    onChange={(e) => updateQuestion(qIndex, 'correct_answer', e.target.value)}
                    placeholder="Enter the correct answer exactly as written above"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Explanation</Label>
                  <Textarea
                    value={q.explanation}
                    onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value)}
                    placeholder="Explain why this is the correct answer..."
                    className="mt-1"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {questions.length === 0 && (
        <Card className="border-dashed border-2 border-gray-300">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-gray-400 mb-3" />
            <p className="text-gray-600 font-medium mb-2">No quiz questions yet</p>
            <p className="text-sm text-gray-500 mb-4">Add questions manually or use AI to generate them</p>
            <div className="flex gap-2">
              <Button onClick={generateQuizWithAI} disabled={isGenerating} variant="outline">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Generate
              </Button>
              <Button onClick={addQuestion}>
                <Plus className="w-4 h-4 mr-2" />
                Add Manually
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}