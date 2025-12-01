
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea"; // Still imported but not used for description
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // CardHeader and CardTitle still needed for syllabus card
import { Badge } from "@/components/ui/badge"; // New import
import { base44 } from "@/api/base44Client";
import { Upload, Loader2, Save, X, Plus, Trash2, Sparkles, Video } from "lucide-react"; // Updated lucide-react imports
import ReactQuill from 'react-quill'; // New import
import 'react-quill/dist/quill.snow.css'; // New import

const CATEGORIES = ["programming", "business", "design", "marketing", "data_science", "language", "music", "photography", "fitness", "other"];
const LEVELS = ["beginner", "intermediate", "advanced"];

const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "VND", symbol: "₫", name: "Vietnamese Dong" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "BTC", symbol: "₿", name: "Bitcoin" },
  { code: "ETH", symbol: "Ξ", name: "Ethereum" }
];

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'indent': '-1'}, { 'indent': '+1' }],
    ['link'],
    [{ 'align': [] }],
    ['clean']
  ]
};

const quillFormats = [
  'header', 'bold', 'italic', 'underline', 'strike',
  'list', 'bullet', 'indent', 'link', 'align'
];

export default function CourseForm({ initialData, onSubmit, isSubmitting, isEditing }) {
  const [formData, setFormData] = useState(initialData || {
    title: "",
    description: "",
    instructor: "",
    price: 0,
    currency: "USD", // Default currency
    category: "programming",
    level: "beginner",
    duration_hours: 0,
    thumbnail_url: "",
    video_url: "",
    status: "draft",
    syllabus: [] // Ensure syllabus is initialized if not present
  });
  const [isUploading, setIsUploading] = useState(false);

  // Ensure formData is updated if initialData changes (e.g., when editing)
  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e, field) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({...prev, [field]: result.file_url}));
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Course Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instructor">Instructor Name *</Label>
                <Input
                  id="instructor"
                  value={formData.instructor}
                  onChange={(e) => handleChange("instructor", e.target.value)}
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-semibold text-slate-700">
                Description * <span className="text-xs text-slate-500">(Rich Text Editor)</span>
              </Label>
              <div className="border-2 border-slate-200 rounded-xl overflow-hidden focus-within:border-cyan-500 transition-colors">
                <ReactQuill
                  theme="snow"
                  value={formData.description}
                  onChange={(value) => handleChange("description", value)}
                  modules={quillModules}
                  formats={quillFormats}
                  placeholder="What will students learn in this course? Use formatting for better presentation..."
                  className="bg-white"
                  style={{ minHeight: '200px' }} // Adjusted for ReactQuill's internal structure
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                💡 Tip: Include key learning outcomes, prerequisites, and what makes your course unique!
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => handleChange("category", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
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
                  value={formData.level}
                  onValueChange={(value) => handleChange("level", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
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
                <Label htmlFor="duration">Duration (hours)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.duration_hours}
                  onChange={(e) => handleChange("duration_hours", parseFloat(e.target.value) || 0)}
                  className="h-12 rounded-xl border-2"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4"> {/* Changed to 3 cols to accommodate currency */}
              <div className="space-y-2">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => handleChange("price", parseFloat(e.target.value) || 0)}
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={formData.currency}
                  onValueChange={(value) => handleChange("currency", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue placeholder="Select a currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.symbol} {c.code} - {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleChange("status", value)}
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

            {/* File Uploads */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Thumbnail Image</Label>
                <div className="border-2 border-dashed rounded-xl p-4 text-center">
                  <input
                    type="file"
                    id="thumbnail-upload"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'thumbnail_url')}
                    className="hidden"
                  />
                  <label htmlFor="thumbnail-upload" className="cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="w-8 h-8 mx-auto text-cyan-600 animate-spin" />
                    ) : formData.thumbnail_url ? (
                      <div className="relative">
                        <img src={formData.thumbnail_url} className="w-full h-32 object-cover rounded-lg" alt="Thumbnail" />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.preventDefault();
                            handleChange("thumbnail_url", "");
                          }}
                          className="absolute top-2 right-2"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-8 h-8 mx-auto text-cyan-600 mb-2" />
                        <p className="text-sm text-slate-600">Upload Thumbnail</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Intro Video</Label>
                <div className="border-2 border-dashed rounded-xl p-4 text-center">
                  <input
                    type="file"
                    id="video-upload"
                    accept="video/*"
                    onChange={(e) => handleFileUpload(e, 'video_url')}
                    className="hidden"
                  />
                  <label htmlFor="video-upload" className="cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="w-8 h-8 mx-auto text-cyan-600 animate-spin" />
                    ) : formData.video_url ? (
                      <div className="relative">
                        <video src={formData.video_url} className="w-full h-32 object-cover rounded-lg" controls />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.preventDefault();
                            handleChange("video_url", "");
                          }}
                          className="absolute top-2 right-2"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-8 h-8 mx-auto text-cyan-600 mb-2" />
                        <p className="text-sm text-slate-600">Upload Video</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            </div>

            {/* AI Generated Content */}
            {formData.syllabus && formData.syllabus.length > 0 && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
                <CardHeader>
                  <CardTitle>AI-Generated Syllabus</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {formData.syllabus.map((module, idx) => (
                      <div key={idx} className="p-4 bg-white rounded-lg">
                        <h4 className="font-bold text-slate-900 mb-2">
                          Module {idx + 1}: {module.module_title}
                        </h4>
                        <ul className="space-y-1 ml-4">
                          {module.lessons.map((lesson, lessonIdx) => (
                            <li key={lessonIdx} className="text-sm text-slate-700">
                              • {lesson}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-xl shadow-lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Save Course
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
