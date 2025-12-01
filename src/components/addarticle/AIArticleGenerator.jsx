import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Wand2, Globe, Image as ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const CATEGORIES = [
  "technology", "business", "politics", "science", "health",
  "entertainment", "sports", "world", "opinion", "lifestyle"
];

export default function AIArticleGenerator({ onGenerate, isProcessing }) {
  const [ideas, setIdeas] = useState("");
  const [category, setCategory] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState("English");

  const detectLanguage = (text) => {
    if (!text || text.length < 10) return "English";
    
    if (/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(text)) {
      return "Vietnamese";
    }
    if (/[\u4e00-\u9fff]/.test(text)) return "Chinese";
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(text)) return "Japanese";
    if (/[\uac00-\ud7af]/.test(text)) return "Korean";
    if (/[\u0600-\u06ff]/.test(text)) return "Arabic";
    if (/[\u0e00-\u0e7f]/.test(text)) return "Thai";
    if (/[áéíóúñü¿¡]/i.test(text)) return "Spanish";
    if (/[àâæçéèêëïîôùûüÿœ]/i.test(text)) return "French";
    if (/[äöüß]/i.test(text)) return "German";
    
    return "English";
  };

  const handleIdeasChange = (value) => {
    setIdeas(value);
    const detected = detectLanguage(value);
    setDetectedLanguage(detected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!ideas.trim()) {
      alert("Please provide your article ideas");
      return;
    }
    
    if (!category) {
      alert("Please select a category");
      return;
    }

    onGenerate({ ideas: ideas.trim(), category, detectedLanguage });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Wand2 className="w-10 h-10 text-purple-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              AI Article Generator
            </h2>
            <p className="text-slate-600">
              Just provide your main ideas - AI will create a complete article with images
            </p>
            
            {detectedLanguage !== "English" && (
              <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-xl">
                <Globe className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-700">
                  Writing in {detectedLanguage}
                </span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="ideas" className="text-sm font-semibold text-slate-700">
                Your Article Ideas *
              </Label>
              <Textarea
                id="ideas"
                value={ideas}
                onChange={(e) => handleIdeasChange(e.target.value)}
                placeholder="Share your main ideas, key points, or outline... AI will create a full professional article from this.

Example:
- Topic: Benefits of exercise
- Key points: Improves health, boosts mood, increases energy
- Target audience: Busy professionals"
                className="min-h-48 rounded-xl border-2 border-slate-200 focus:border-purple-500"
                rows={10}
              />
              <p className="text-xs text-slate-500">
                The more details you provide, the better the AI-generated article will be
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="text-sm font-semibold text-slate-700">
                Category *
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-12 rounded-xl border-2 border-slate-200">
                  <SelectValue placeholder="Select article category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={isProcessing}
              className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl shadow-lg"
            >
              {isProcessing ? (
                <>
                  <Sparkles className="w-5 h-5 mr-2 animate-spin" />
                  Generating Article...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate Full Article with AI
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 p-6 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl border-2 border-purple-100">
            <div className="flex items-start gap-3">
              <ImageIcon className="w-6 h-6 text-purple-600 mt-1" />
              <div className="flex-1">
                <h3 className="font-bold text-lg text-slate-900 mb-2">✨ What AI Will Create:</h3>
                <ul className="text-sm text-slate-700 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 font-bold">•</span>
                    <span><strong>Professional article</strong> with proper structure and formatting</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 font-bold">•</span>
                    <span><strong>2-3 high-quality images</strong> relevant to your content</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 font-bold">•</span>
                    <span><strong>Engaging summary</strong> for quick reading</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 font-bold">•</span>
                    <span><strong>Relevant tags</strong> for better discoverability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 font-bold">•</span>
                    <span><strong>Optimized layout</strong> with images interspersed in content</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}