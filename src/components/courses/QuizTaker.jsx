import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, AlertCircle, Trophy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

export default function QuizTaker({ session, onSubmit, previousResult }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState(null);

  const questions = session.quiz_questions || [];

  if (questions.length === 0) {
    return (
      <Card className="border-dashed border-2">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="w-12 h-12 text-gray-400 mb-3" />
          <p className="text-gray-600 font-medium">No quiz available for this session yet</p>
        </CardContent>
      </Card>
    );
  }

  const handleAnswer = (questionIndex, answer) => {
    setAnswers({ ...answers, [questionIndex]: answer });
  };

  const handleSubmit = () => {
    let correct = 0;
    const detailedResults = questions.map((q, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === q.correct_answer;
      if (isCorrect) correct++;
      
      return {
        question: q.question,
        user_answer: userAnswer,
        correct_answer: q.correct_answer,
        is_correct: isCorrect,
        explanation: q.explanation
      };
    });

    const score = (correct / questions.length) * 100;
    const resultData = {
      session_id: session.session_id,
      score: Math.round(score),
      total_questions: questions.length,
      correct_answers: correct,
      answers: detailedResults,
      completed_date: new Date().toISOString()
    };

    setResults(resultData);
    setShowResults(true);
    onSubmit(resultData);
  };

  const retakeQuiz = () => {
    setAnswers({});
    setCurrentQuestion(0);
    setShowResults(false);
    setResults(null);
  };

  const renderMessageText = (text) => {
    return text;
  };

  if (showResults && results) {
    const passed = results.score >= 70;
    
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-6"
      >
        <Card className={`bg-gradient-to-br ${passed ? 'from-green-50 to-emerald-50' : 'from-red-50 to-orange-50'}`}>
          <CardHeader className="text-center pb-3">
            <div className="flex justify-center mb-4">
              {passed ? (
                <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
                  <Trophy className="w-10 h-10 text-white" />
                </div>
              ) : (
                <div className="w-20 h-20 bg-orange-500 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-10 h-10 text-white" />
                </div>
              )}
            </div>
            <CardTitle className="text-3xl font-bold">
              {passed ? 'Congratulations! 🎉' : 'Keep Learning! 💪'}
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Your Score: <span className="text-2xl font-bold">{results.score}%</span>
            </p>
            <p className="text-sm text-gray-600">
              {results.correct_answers} out of {results.total_questions} correct
            </p>
          </CardHeader>
        </Card>

        <div className="space-y-4">
          {results.answers.map((answer, index) => (
            <Card key={index} className={answer.is_correct ? 'border-green-300 bg-green-50/30' : 'border-red-300 bg-red-50/30'}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold text-gray-700">Q{index + 1}</span>
                      {answer.is_correct ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <p className="text-gray-900 font-medium">{answer.question}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-sm text-gray-600">Your Answer:</Label>
                  <p className={`font-medium ${answer.is_correct ? 'text-green-700' : 'text-red-700'}`}>
                    {answer.user_answer || "Not answered"}
                  </p>
                </div>
                {!answer.is_correct && (
                  <div>
                    <Label className="text-sm text-gray-600">Correct Answer:</Label>
                    <p className="font-medium text-green-700">{answer.correct_answer}</p>
                  </div>
                )}
                <div className="bg-white/60 p-3 rounded-lg border border-gray-200">
                  <Label className="text-sm text-gray-600">Explanation:</Label>
                  <p className="text-sm text-gray-700 mt-1">{answer.explanation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-center">
          <Button onClick={retakeQuiz} size="lg" className="bg-indigo-600 hover:bg-indigo-700">
            <RotateCcw className="w-4 h-4 mr-2" />
            Retake Quiz
          </Button>
        </div>
      </motion.div>
    );
  }

  const currentQ = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-600">
            Question {currentQuestion + 1} of {questions.length}
          </span>
          <span className="text-sm font-medium text-indigo-600">
            {Math.round(progress)}% Complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Card className="bg-gradient-to-br from-white to-indigo-50/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl">{currentQ.question}</CardTitle>
            <Badge className="bg-indigo-100 text-indigo-700">
              {currentQ.difficulty}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <RadioGroup 
            value={answers[currentQuestion] || ""}
            onValueChange={(value) => handleAnswer(currentQuestion, value)}
          >
            <div className="space-y-3">
              {currentQ.options.map((option, index) => (
                <div key={index} className="flex items-center space-x-3 p-4 rounded-lg border-2 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer">
                  <RadioGroupItem value={option} id={`option-${index}`} />
                  <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer font-medium">
                    {option}
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      <div className="flex justify-between gap-4">
        <Button
          onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
          disabled={currentQuestion === 0}
          variant="outline"
        >
          Previous
        </Button>
        
        {currentQuestion === questions.length - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={Object.keys(answers).length !== questions.length}
            className="bg-green-600 hover:bg-green-700"
          >
            Submit Quiz
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
            disabled={!answers[currentQuestion]}
          >
            Next Question
          </Button>
        )}
      </div>
    </div>
  );
}