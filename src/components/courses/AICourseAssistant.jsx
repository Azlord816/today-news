
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "VND", symbol: "₫", name: "Vietnamese Dong" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "BTC", symbol: "₿", name: "Bitcoin" },
  { code: "ETH", symbol: "Ξ", name: "Ethereum" }
];

export default function AICourseAssistant({ onAssist, isProcessing, setIsProcessing }) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    title: "",
    overview: "",
    category: "",
    level: "",
    price: 0,
    currency: "USD",
    duration_hours: 0,
    status: "draft",
    thumbnail_url: ""
  });

  const handleAssist = async (e) => {
    e.preventDefault();

    const { title, category, level } = formData;
    // Placeholder for instructor as it is not in formData state, will be "TBD"
    const instructor = "";
    // Use formData.overview as additionalInfo for the prompt
    const additionalInfo = formData.overview;

    if (!title.trim()) {
      toast({
        title: "Course title required",
        description: "Please enter a course title to get AI assistance",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const prompt = `You are an educational course design expert. Create a comprehensive course structure for:

Course Title: ${title}
${category ? `Category: ${category}` : ''}
${level ? `Level: ${level}` : ''}
${instructor ? `Instructor: ${instructor}` : ''}
${additionalInfo ? `Additional Info: ${additionalInfo}` : ''}

Generate the following in proper HTML format for a rich text editor (use <h3>, <p>, <ul>, <li>, <strong> tags):

1. A detailed course description with proper HTML formatting:
   - Start with <h3>What You'll Learn</h3> followed by <ul><li> bullets
   - Add <h3>Course Overview</h3> with <p> paragraphs explaining the course
   - Include <h3>Who This Course Is For</h3> with bullet points
   - Use <strong> tags for emphasis on key points

2. A structured syllabus with 4-6 modules (each module should have 3-5 lessons)

3. 5-8 content suggestions for engaging students

Format the response as JSON:
{
  "description": "<h3>What You'll Learn</h3><ul><li>...</li></ul><h3>Course Overview</h3><p>...</p>...",
  "syllabus": [
    {
      "module_title": "Module name",
      "lessons": ["Lesson 1", "Lesson 2", ...]
    }
  ],
  "content_suggestions": ["suggestion1", "suggestion2", ...]
}`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            description: { type: "string" },
            syllabus: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  module_title: { type: "string" },
                  lessons: {
                    type: "array",
                    items: { type: "string" }
                  }
                }
              }
            },
            content_suggestions: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      const courseData = {
        title: title.trim(),
        instructor: instructor || "TBD",
        description: result.description || "",
        category: category || "other",
        level: level || "beginner",
        syllabus: result.syllabus || [],
        ai_content_suggestions: result.content_suggestions || [],
        status: "draft",
        admin_approved: false,
        price: formData.price
      };

      onAssist(courseData);

      toast({
        title: "AI assistance complete! ✨",
        description: "Course structure generated successfully with rich formatting"
      });
    } catch (error) {
      console.error("AI assistance error:", error);
      toast({
        title: "Error",
        description: "Failed to generate course details. Please try again.",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const selectedCurrency = CURRENCIES.find(c => c.code === formData.currency);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-cyan-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              AI Course Builder
            </h2>
            <p className="text-slate-600">
              Provide basic details and let AI create a comprehensive course structure with syllabus, quiz questions, and content suggestions
            </p>
          </div>

          {isProcessing ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-cyan-600 animate-spin mb-4" />
              <p className="text-slate-600 font-medium">AI is creating your course structure...</p>
              <p className="text-sm text-slate-500 mt-2">Generating syllabus, modules, and quiz questions</p>
            </div>
          ) : (
            <form onSubmit={handleAssist} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-sm font-semibold text-slate-700">
                  Course Title *
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Complete Web Development Bootcamp"
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="overview" className="text-sm font-semibold text-slate-700">
                  Course Overview * (AI will expand this)
                </Label>
                <Textarea
                  id="overview"
                  value={formData.overview}
                  onChange={(e) => setFormData({...formData, overview: e.target.value})}
                  placeholder="Brief description of what the course covers..."
                  className="min-h-24 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category" className="text-sm font-semibold text-slate-700">
                  Category *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({...formData, category: value})}
                  required
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="programming">Programming</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="design">Design</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="data_science">Data Science</SelectItem>
                    <SelectItem value="language">Language</SelectItem>
                    <SelectItem value="music">Music</SelectItem>
                    <SelectItem value="photography">Photography</SelectItem>
                    <SelectItem value="fitness">Fitness</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="level" className="text-sm font-semibold text-slate-700">
                    Level *
                  </Label>
                  <Select
                    value={formData.level}
                    onValueChange={(value) => setFormData({...formData, level: value})}
                    required
                  >
                    <SelectTrigger className="h-12 rounded-xl border-2">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency" className="text-sm font-semibold text-slate-700">
                    Currency *
                  </Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({...formData, currency: value})}
                    required
                  >
                    <SelectTrigger className="h-12 rounded-xl border-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map(curr => (
                        <SelectItem key={curr.code} value={curr.code}>
                          {curr.symbol} {curr.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price" className="text-sm font-semibold text-slate-700">
                    Price ({selectedCurrency.code}) *
                  </Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                    placeholder="0.00"
                    className="h-12 rounded-xl border-2"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration" className="text-sm font-semibold text-slate-700">
                  Duration (hours)
                </Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.duration_hours}
                  onChange={(e) => setFormData({...formData, duration_hours: parseFloat(e.target.value) || 0})}
                  placeholder="0"
                  className="h-12 rounded-xl border-2"
                />
              </div>

              <Button
                type="submit"
                disabled={!formData.title || !formData.overview || !formData.category}
                className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-xl shadow-lg"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Enhance with AI
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
