import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Sparkles, Link2, FileText, Globe, Loader2, Wand2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import ArticleForm from "../components/addarticle/ArticleForm";
import UrlExtractor from "../components/addarticle/UrlExtractor";
import AIArticleGenerator from "../components/addarticle/AIArticleGenerator";
import ProcessingStatus from "../components/addarticle/ProcessingStatus";

export default function AddArticle() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mode, setMode] = useState("ai_generate");
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [processingStage, setProcessingStage] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState("English");

  useEffect(() => {
    checkAuthorization();
  }, []);

  const checkAuthorization = async () => {
    setIsCheckingAuth(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin' && (user.user_type !== 'author' || !user.author_approved)) {
        toast({
          title: "Access Denied",
          description: "Only approved authors can create articles",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }
    } catch (error) {
      toast({
        title: "Please log in",
        description: "You need to be logged in as an author to create articles",
        variant: "destructive"
      });
      navigate(createPageUrl("Dashboard"));
    }
    setIsCheckingAuth(false);
  };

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

  const handleAIGenerate = async ({ ideas, category, detectedLanguage }) => {
    setIsProcessing(true);
    setProcessingStage("Creating full article from your ideas...");

    try {
      const articleResponse = await base44.integrations.Core.InvokeLLM({
        prompt: `Create a complete, professional article from these ideas:

${ideas}

Category: ${category}
Language: ${detectedLanguage}

Please provide a comprehensive article with:
1. An engaging title
2. A professional introduction
3. Main content organized into clear sections with headings
4. Include practical examples and insights
5. A strong conclusion
6. 2-3 image descriptions (what kind of images would fit in different sections)
7. A compelling 2-3 sentence summary
8. 5-8 relevant tags
9. Sentiment analysis
10. Estimated reading time
11. Author name (you can use "AI Assistant")
12. Source name (use "TodayNews AI")

IMPORTANT: Write the entire article in ${detectedLanguage}.
Make it engaging, well-structured, and modern.
Use headings (## for h2, ### for h3) to organize content.
Make paragraphs readable - not too long.`,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            content: { type: "string" },
            summary: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
            sentiment: { type: "string" },
            reading_time: { type: "number" },
            author: { type: "string" },
            source: { type: "string" },
            image_descriptions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  description: { type: "string" },
                  placement: { type: "string" }
                }
              }
            }
          }
        }
      });

      setProcessingStage("Generating images for your article...");

      const imagePromises = articleResponse.image_descriptions.slice(0, 3).map(async (imgDesc) => {
        try {
          const imageResult = await base44.integrations.Core.GenerateImage({
            prompt: `Professional, high-quality image: ${imgDesc.description}. Modern, clean, attractive style suitable for a news/blog article.`
          });
          return imageResult.url;
        } catch (error) {
          console.error("Image generation error:", error);
          return null;
        }
      });

      const generatedImages = (await Promise.all(imagePromises)).filter(url => url !== null);

      setProcessingStage("Formatting article with images...");

      let finalContent = articleResponse.content;
      const contentSections = finalContent.split('\n\n');
      
      if (generatedImages.length > 0) {
        if (contentSections.length > 2 && generatedImages[0]) {
          contentSections.splice(2, 0, `<div class="article-image"><img src="${generatedImages[0]}" alt="Article illustration" /></div>`);
        }
        
        if (contentSections.length > 5 && generatedImages[1]) {
          const midPoint = Math.floor(contentSections.length / 2);
          contentSections.splice(midPoint, 0, `<div class="article-image"><img src="${generatedImages[1]}" alt="Article illustration" /></div>`);
        }
        
        if (contentSections.length > 8 && generatedImages[2]) {
          contentSections.splice(contentSections.length - 2, 0, `<div class="article-image"><img src="${generatedImages[2]}" alt="Article illustration" /></div>`);
        }
      }

      finalContent = contentSections.join('\n\n');

      setDetectedLanguage(detectedLanguage);
      
      setExtractedData({
        title: articleResponse.title,
        content: finalContent,
        summary: articleResponse.summary,
        category: category,
        tags: articleResponse.tags,
        sentiment: articleResponse.sentiment,
        reading_time: articleResponse.reading_time,
        author: articleResponse.author,
        source: articleResponse.source,
        image_url: generatedImages[0] || "",
        published_date: new Date().toISOString(),
        is_read: false,
        is_favorite: false
      });

      setProcessingStage("Article created successfully!");
      toast({
        title: "Success!",
        description: `Full article generated in ${detectedLanguage} with ${generatedImages.length} images`
      });

    } catch (error) {
      console.error("Error generating article:", error);
      toast({
        title: "Generation failed",
        description: "Please try again or use manual entry",
        variant: "destructive"
      });
    }

    setIsProcessing(false);
  };

  const handleUrlExtract = async (url) => {
    setIsProcessing(true);
    setProcessingStage("Fetching article content...");

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Extract article information from this URL: ${url}
        
Please provide:
1. Article title
2. Author name (if available)
3. Source/publication name
4. Main content (full text with formatting)
5. A concise 2-3 sentence summary
6. Appropriate category from: technology, business, politics, science, health, entertainment, sports, world, opinion, lifestyle
7. 3-5 relevant topic tags
8. Sentiment (positive, neutral, or negative)
9. Estimated reading time in minutes
10. Featured image URL if available
11. Publication date

IMPORTANT: Respond in the same language as the article content.

Be thorough and accurate.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            author: { type: "string" },
            source: { type: "string" },
            content: { type: "string" },
            summary: { type: "string" },
            category: { type: "string" },
            tags: { type: "array", items: { type: "string" } },
            sentiment: { type: "string" },
            reading_time: { type: "number" },
            image_url: { type: "string" },
            published_date: { type: "string" }
          }
        }
      });

      const language = detectLanguage(response.title + " " + response.content);
      setDetectedLanguage(language);

      setExtractedData({
        ...response,
        url,
        is_read: false,
        is_favorite: false
      });
      
      setProcessingStage("Article extracted successfully!");
      toast({
        title: "Success!",
        description: `Article extracted in ${language}`
      });
      
    } catch (error) {
      console.error("Error extracting article:", error);
      toast({
        title: "Extraction failed",
        description: "Please try manual entry instead",
        variant: "destructive"
      });
    }
    
    setIsProcessing(false);
  };

  const handleManualSubmit = async (data, shouldEnhance = false) => {
    setIsProcessing(true);
    
    try {
      let finalData = { ...data };

      if (shouldEnhance) {
        setProcessingStage("Enhancing with AI...");
        
        const language = detectLanguage(data.title + " " + data.content);
        setDetectedLanguage(language);

        const aiResponse = await base44.integrations.Core.InvokeLLM({
          prompt: `Analyze and enhance this article:
Title: ${data.title}
Content: ${data.content}

Please provide (respond in ${language}):
1. An improved, engaging summary (2-3 sentences)
2. Appropriate category from: technology, business, politics, science, health, entertainment, sports, world, opinion, lifestyle
3. 5-8 relevant topic tags for better discoverability
4. Sentiment analysis (positive, neutral, or negative)
5. Estimated reading time in minutes
6. SEO-optimized meta description

Respond in the same language as the article content (${language}).`,
          response_json_schema: {
            type: "object",
            properties: {
              summary: { type: "string" },
              category: { type: "string" },
              tags: { type: "array", items: { type: "string" } },
              sentiment: { type: "string" },
              reading_time: { type: "number" },
              seo_description: { type: "string" }
            }
          }
        });

        finalData = {
          ...data,
          ...aiResponse,
          is_read: false,
          is_favorite: false
        };

        toast({
          title: "AI Enhancement Complete!",
          description: `Content enhanced in ${language}`
        });
      } else {
        finalData = {
          ...data,
          is_read: false,
          is_favorite: false
        };
      }

      setProcessingStage("Saving to library...");
      await base44.entities.Article.create(finalData);
      
      toast({
        title: "Article saved!",
        description: "Added to your library"
      });
      
      navigate(createPageUrl("MyLibrary"));
    } catch (error) {
      console.error("Error saving article:", error);
      toast({
        title: "Failed to save",
        description: "Please try again",
        variant: "destructive"
      });
    }

    setIsProcessing(false);
  };

  const handleExtractedDataSave = async (data) => {
    setIsProcessing(true);
    setProcessingStage("Saving to library...");

    try {
      await base44.entities.Article.create(data);
      toast({
        title: "Article saved!",
        description: "Added to your library"
      });
      navigate(createPageUrl("MyLibrary"));
    } catch (error) {
      console.error("Error saving article:", error);
      toast({
        title: "Failed to save",
        description: "Please try again",
        variant: "destructive"
      });
    }

    setIsProcessing(false);
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!currentUser || (currentUser.role !== 'admin' && (currentUser.user_type !== 'author' || !currentUser.author_approved))) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h2>
            <p className="text-slate-600 mb-6">
              Only approved authors can create articles. Please contact an administrator to request author access.
            </p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))}>
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Add New Article
              </h1>
              <p className="text-slate-600 mt-1">Let AI help you organize your reading</p>
            </div>
          </div>

          {detectedLanguage !== "English" && (
            <Badge className="mb-4 bg-green-100 text-green-700 border-green-300">
              <Globe className="w-3 h-3 mr-1" />
              Detected Language: {detectedLanguage}
            </Badge>
          )}

          <div className="flex gap-3 bg-white/80 backdrop-blur-sm p-2 rounded-2xl shadow-lg border border-slate-200">
            <button
              onClick={() => setMode("ai_generate")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all duration-300 ${
                mode === "ai_generate"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Wand2 className="w-5 h-5" />
              AI Generate
            </button>
            <button
              onClick={() => setMode("url")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all duration-300 ${
                mode === "url"
                  ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Link2 className="w-5 h-5" />
              Extract from URL
            </button>
            <button
              onClick={() => setMode("manual")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all duration-300 ${
                mode === "manual"
                  ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <FileText className="w-5 h-5" />
              Manual Entry
            </button>
          </div>
        </motion.div>

        {isProcessing && <ProcessingStatus stage={processingStage} />}

        {!isProcessing && !extractedData && mode === "ai_generate" && (
          <AIArticleGenerator onGenerate={handleAIGenerate} isProcessing={isProcessing} />
        )}

        {!isProcessing && !extractedData && mode === "url" && (
          <UrlExtractor onExtract={handleUrlExtract} />
        )}

        {!isProcessing && !extractedData && mode === "manual" && (
          <ArticleForm 
            onSubmit={handleManualSubmit}
            onLanguageDetected={setDetectedLanguage}
          />
        )}

        {extractedData && !isProcessing && (
          <ArticleForm 
            initialData={extractedData}
            onSubmit={handleExtractedDataSave}
            isEditing={true}
            onLanguageDetected={setDetectedLanguage}
          />
        )}
      </div>
    </div>
  );
}