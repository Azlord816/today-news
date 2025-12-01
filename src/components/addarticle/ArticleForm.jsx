import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Save, X, Sparkles, Loader2 } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const CATEGORIES = [
  "technology", "business", "politics", "science", "health",
  "entertainment", "sports", "world", "opinion", "lifestyle"
];

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'indent': '-1'}, { 'indent': '+1' }],
    ['link', 'image'],
    [{ 'align': [] }],
    ['clean']
  ]
};

const quillFormats = [
  'header', 'bold', 'italic', 'underline', 'strike',
  'list', 'bullet', 'indent', 'link', 'image', 'align'
];

export default function ArticleForm({ initialData, onSubmit, isEditing, onLanguageDetected }) {
  const [formData, setFormData] = useState(initialData || {
    title: "",
    url: "",
    source: "",
    author: "",
    content: "",
    summary: "",
    category: "",
    tags: [],
    image_url: "",
    published_date: "",
    reading_time: 0
  });

  const [tagInput, setTagInput] = useState("");
  const [isEnhancing, setIsEnhancing] = useState(false);

  // Initialize formData with safe defaults when initialData changes
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || "",
        url: initialData.url || "",
        source: initialData.source || "",
        author: initialData.author || "",
        content: initialData.content || "",
        summary: initialData.summary || "",
        category: initialData.category || "",
        tags: Array.isArray(initialData.tags) ? initialData.tags : [],
        image_url: initialData.image_url || "",
        published_date: initialData.published_date || "",
        reading_time: initialData.reading_time || 0
      });
    }
  }, [initialData]);

  useEffect(() => {
    // Detect language when title or content changes
    if (onLanguageDetected && (formData.title || formData.content)) {
      const text = formData.title + " " + (formData.content || "");
      const detected = detectLanguage(text);
      onLanguageDetected(detected);
    }
  }, [formData.title, formData.content]);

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

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      handleChange("tags", [...formData.tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove) => {
    handleChange("tags", formData.tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmitBasic = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.content) {
      alert("Title and content are required");
      return;
    }
    onSubmit(formData, false);
  };

  const handleSubmitWithAI = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.content) {
      alert("Title and content are required");
      return;
    }
    setIsEnhancing(true);
    onSubmit(formData, true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <form className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-semibold text-slate-700">
                Article Title *
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                placeholder="Enter article title in any language..."
                className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                required
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="url" className="text-sm font-semibold text-slate-700">
                  Article URL <span className="text-slate-400 text-xs">(Optional)</span>
                </Label>
                <Input
                  id="url"
                  type="url"
                  value={formData.url}
                  onChange={(e) => handleChange("url", e.target.value)}
                  placeholder="https://... (optional)"
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="source" className="text-sm font-semibold text-slate-700">
                  Source
                </Label>
                <Input
                  id="source"
                  value={formData.source}
                  onChange={(e) => handleChange("source", e.target.value)}
                  placeholder="Publication name"
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="author" className="text-sm font-semibold text-slate-700">
                  Author
                </Label>
                <Input
                  id="author"
                  value={formData.author}
                  onChange={(e) => handleChange("author", e.target.value)}
                  placeholder="Author name"
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category" className="text-sm font-semibold text-slate-700">
                  Category
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => handleChange("category", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2 border-slate-200">
                    <SelectValue placeholder="Select category" />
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="content" className="text-sm font-semibold text-slate-700">
                Content * <span className="text-xs text-slate-500">(Rich Text Editor)</span>
              </Label>
              <div className="border-2 border-slate-200 rounded-xl overflow-hidden focus-within:border-indigo-500 transition-colors">
                <ReactQuill
                  theme="snow"
                  value={formData.content}
                  onChange={(value) => handleChange("content", value)}
                  modules={quillModules}
                  formats={quillFormats}
                  placeholder="Write or paste your article content here... Supports formatting, links, and images"
                  className="bg-white"
                  style={{ minHeight: '300px' }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="summary" className="text-sm font-semibold text-slate-700">
                Summary <span className="text-xs text-slate-500">(AI can generate this)</span>
              </Label>
              <Textarea
                id="summary"
                value={formData.summary}
                onChange={(e) => handleChange("summary", e.target.value)}
                placeholder="Brief summary (or let AI generate it)..."
                className="min-h-24 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-700">Tags</Label>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  placeholder="Add a tag..."
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
                <Button
                  type="button"
                  onClick={addTag}
                  variant="outline"
                  className="h-12 px-6 rounded-xl border-2"
                >
                  Add
                </Button>
              </div>
              {formData.tags && formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {formData.tags.map(tag => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="px-3 py-1.5 text-sm font-medium bg-indigo-100 text-indigo-700 border border-indigo-200"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-2 hover:text-indigo-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="image_url" className="text-sm font-semibold text-slate-700">
                  Image URL
                </Label>
                <Input
                  id="image_url"
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => handleChange("image_url", e.target.value)}
                  placeholder="https://..."
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reading_time" className="text-sm font-semibold text-slate-700">
                  Reading Time (minutes)
                </Label>
                <Input
                  id="reading_time"
                  type="number"
                  min="0"
                  value={formData.reading_time}
                  onChange={(e) => handleChange("reading_time", parseInt(e.target.value) || 0)}
                  placeholder="5"
                  className="h-12 rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-6">
              <Button
                type="button"
                onClick={handleSubmitBasic}
                className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Save className="w-5 h-5 mr-2" />
                {isEditing ? "Save to Library" : "Add Article"}
              </Button>

              {!isEditing && (
                <Button
                  type="button"
                  onClick={handleSubmitWithAI}
                  disabled={isEnhancing}
                  className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  {isEnhancing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enhancing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Enhance with AI
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-100">
              <p className="text-sm text-slate-700 mb-2">
                <strong>🎨 Modern Article Tips:</strong>
              </p>
              <ul className="text-sm text-slate-600 space-y-1 ml-4">
                <li>• Use <strong>"Enhance with AI"</strong> to auto-generate summary, tags, and metadata</li>
                <li>• Rich text editor supports headings, lists, bold, italic, and links</li>
                <li>• Break content into sections with headings for easy scanning</li>
                <li>• Add bullet points for key takeaways</li>
                <li>• Include relevant tags for better recommendations</li>
              </ul>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}