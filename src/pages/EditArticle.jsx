import React, { useState, useEffect } from "react";
import { Article } from "@/api/entities";
import { User } from "@/api/entities";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

import ArticleForm from "../components/addarticle/ArticleForm";

export default function EditArticle() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [article, setArticle] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadArticle();
  }, []);

  const loadArticle = async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      const urlParams = new URLSearchParams(window.location.search);
      const articleId = urlParams.get("id");

      if (!articleId) {
        navigate(createPageUrl("MyLibrary"));
        return;
      }

      const data = await Article.list();
      const foundArticle = data.find(a => a.id === articleId);

      if (!foundArticle) {
        toast({
          title: "Article not found",
          variant: "destructive"
        });
        navigate(createPageUrl("MyLibrary"));
        return;
      }

      if (foundArticle.created_by !== user.email && user.role !== 'admin') {
        toast({
          title: "Permission denied",
          description: "You don't have permission to edit this article",
          variant: "destructive"
        });
        navigate(createPageUrl("ArticleView") + "?id=" + articleId);
        return;
      }

      setArticle(foundArticle);
    } catch (error) {
      console.error("Error loading article:", error);
    }
    setIsLoading(false);
  };

  const handleSave = async (updatedData) => {
    setIsSaving(true);
    try {
      await Article.update(article.id, updatedData);
      toast({
        title: "Success!",
        description: "Article updated successfully"
      });
      navigate(createPageUrl("ArticleView") + "?id=" + article.id);
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "Failed to update",
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this article? This action cannot be undone.")) {
      return;
    }

    try {
      await Article.delete(article.id);
      toast({
        title: "Deleted",
        description: "Article deleted successfully"
      });
      navigate(createPageUrl("MyLibrary"));
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Failed to delete",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!article) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("ArticleView") + "?id=" + article.id)}
            className="mb-4 rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Article
          </Button>

          <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
            Edit Article
          </h1>
          <p className="text-slate-600 mt-1">Update your article content and details</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm mb-6">
            <CardContent className="p-8">
              <ArticleForm
                initialData={article}
                onSubmit={handleSave}
                isEditing={true}
              />

              <div className="flex gap-4 pt-6 mt-6 border-t">
                <Button
                  onClick={handleDelete}
                  variant="outline"
                  className="h-14 px-8 rounded-xl border-2 border-red-300 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-5 h-5 mr-2" />
                  Delete Article
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}