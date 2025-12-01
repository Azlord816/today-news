import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Library, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

import LibraryFilters from "../components/library/LibraryFilters";
import ArticleGrid from "../components/library/ArticleGrid";
import MobileBottomNav from "../components/shared/MobileBottomNav";
import { GridSkeleton } from "../components/shared/LoadingSkeletons";

export default function MyLibrary() {
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [filters, setFilters] = useState({
    category: "all",
    status: "all",
    sentiment: "all"
  });
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadArticles();
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
    } catch (error) {
      console.log("User not logged in");
    }
  };

  const loadArticles = async () => {
    setIsLoading(true);
    try {
      const data = await base44.entities.Article.list("-created_date");
      setArticles(data || []);
    } catch (error) {
      console.error("Error loading articles:", error);
      setArticles([]);
    }
    setIsLoading(false);
  };

  const handleToggleFavorite = async (article) => {
    try {
      await base44.entities.Article.update(article.id, { is_favorite: !article.is_favorite });
      loadArticles();
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  const handleToggleRead = async (article) => {
    try {
      await base44.entities.Article.update(article.id, { is_read: !article.is_read });
      loadArticles();
    } catch (error) {
      console.error("Error toggling read:", error);
    }
  };

  const filteredArticles = articles.filter(article => {
    const isOwner = currentUser && article.created_by === currentUser.email;
    const isAdmin = currentUser && currentUser.role === 'admin';
    const isApproved = article.admin_approved;
    
    // Only show articles that are approved, or owned by the current user, or if the current user is an admin.
    if (!isOwner && !isAdmin && !isApproved) {
      return false;
    }

    const matchesCategory = filters.category === "all" || article.category === filters.category;
    const matchesStatus = filters.status === "all" || 
      (filters.status === "read" && article.is_read) ||
      (filters.status === "unread" && !article.is_read) ||
      (filters.status === "favorites" && article.is_favorite);
    const matchesSentiment = filters.sentiment === "all" || article.sentiment === filters.sentiment;
    const matchesSearch = !searchQuery || 
      article.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesStatus && matchesSentiment && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 pb-20 lg:pb-0">
      
      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Library className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                  News Hub
                </h1>
                <p className="text-slate-600 mt-1">
                  {filteredArticles.length} {filteredArticles.length === 1 ? "article" : "articles"} found
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="search"
                placeholder="Search articles by title, summary, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-14 pl-12 pr-4 rounded-xl border-2 border-slate-200 focus:border-indigo-500 bg-white/80 backdrop-blur-sm shadow-lg"
              />
            </div>
          </motion.div>

          <LibraryFilters filters={filters} setFilters={setFilters} />

          {isLoading ? (
            <GridSkeleton count={8} type="article" />
          ) : (
            <ArticleGrid
              articles={filteredArticles}
              isLoading={false}
              onToggleFavorite={handleToggleFavorite}
              onToggleRead={handleToggleRead}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav currentPage="MyLibrary" />
    </div>
  );
}