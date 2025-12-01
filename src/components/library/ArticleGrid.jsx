import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Clock, ExternalLink, BookOpen, Eye, Hash, Edit2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatDistanceToNow } from "date-fns";
import { User } from "@/api/entities";

const categoryColors = {
  technology: "bg-blue-100 text-blue-700 border-blue-200",
  business: "bg-emerald-100 text-emerald-700 border-emerald-200",
  politics: "bg-red-100 text-red-700 border-red-200",
  science: "bg-purple-100 text-purple-700 border-purple-200",
  health: "bg-green-100 text-green-700 border-green-200",
  entertainment: "bg-pink-100 text-pink-700 border-pink-200",
  sports: "bg-orange-100 text-orange-700 border-orange-200",
  world: "bg-indigo-100 text-indigo-700 border-indigo-200",
  opinion: "bg-yellow-100 text-yellow-700 border-yellow-200",
  lifestyle: "bg-teal-100 text-teal-700 border-teal-200"
};

const sentimentEmojis = {
  positive: "😊",
  neutral: "😐",
  negative: "😔"
};

export default function ArticleGrid({ articles, isLoading, onToggleFavorite, onToggleRead }) {
  const [currentUser, setCurrentUser] = React.useState(null);

  React.useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
    } catch (error) {
      console.log("User not logged in or error fetching user:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="border-0 shadow-lg">
            <Skeleton className="h-48 w-full" />
            <CardContent className="p-6">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-full mb-4" />
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-20"
      >
        <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
          <BookOpen className="w-12 h-12 text-slate-400" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 mb-2">No articles found</h3>
        <p className="text-slate-600 mb-6">Try adjusting your filters or add new articles</p>
        <Link to={createPageUrl("AddArticle")}>
          <Button className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700">
            Add Your First Article
          </Button>
        </Link>
      </motion.div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      <AnimatePresence mode="popLayout">
        {articles.map((article, index) => {
          const isOwner = currentUser && article.created_by === currentUser.email;
          
          return (
            <motion.div
              key={article.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-300 bg-white/80 backdrop-blur-sm overflow-hidden h-full flex flex-col">
                {article.image_url && (
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    <div className="absolute top-3 right-3 flex gap-2">
                      <button
                        onClick={() => onToggleFavorite(article)}
                        className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                      >
                        <Star className={`w-5 h-5 ${article.is_favorite ? "fill-amber-500 text-amber-500" : "text-slate-600"}`} />
                      </button>
                    </div>
                  </div>
                )}

                <CardContent className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 mb-3">
                    {article.category && (
                      <Badge className={`${categoryColors[article.category]} border text-xs`}>
                        {article.category}
                      </Badge>
                    )}
                    {article.sentiment && (
                      <span className="text-lg" title={article.sentiment}>
                        {sentimentEmojis[article.sentiment]}
                      </span>
                    )}
                  </div>

                  <Link to={createPageUrl(`ArticleView?id=${article.id}`)}>
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors mb-2 line-clamp-2">
                      {article.title}
                    </h3>
                  </Link>

                  {article.summary && (
                    <p className="text-sm text-slate-600 mb-4 line-clamp-3 flex-1">
                      {article.summary}
                    </p>
                  )}

                  {article.tags && article.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {article.tags.slice(0, 3).map(tag => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          <Hash className="w-3 h-3 mr-1" />
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 mt-auto space-y-3">
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      {article.reading_time && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {article.reading_time}m
                        </div>
                      )}
                      <span>{formatDistanceToNow(new Date(article.created_date), { addSuffix: true })}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-slate-600">
                        <div className="flex items-center gap-1">
                          <Star className={`w-4 h-4 ${article.rating >= 4 ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                          <span className="font-semibold">{article.rating?.toFixed(1) || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          <span>{article.views_count || 0}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isOwner && (
                          <Link to={createPageUrl(`EditArticle?id=${article.id}`)}>
                            <button
                              className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                              title="Edit article"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </Link>
                        )}
                        <button
                          onClick={() => onToggleRead(article)}
                          className={`p-2 rounded-lg transition-colors ${
                            article.is_read
                              ? "bg-emerald-100 text-emerald-600"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                          title={article.is_read ? "Mark as unread" : "Mark as read"}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {article.url && (
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}