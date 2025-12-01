import React from "react";
import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Clock, Eye, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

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

export default function RecentArticles({ articles, isLoading, onRefresh }) {
  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex justify-between items-center">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
            Recent Articles
          </CardTitle>
          <button
            onClick={onRefresh}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Refresh
          </button>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="p-4 border border-slate-200 rounded-2xl">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Eye className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium mb-2">No articles yet</p>
            <p className="text-sm text-slate-500">Start by adding your first article</p>
          </div>
        ) : (
          <div className="space-y-4">
            {articles.map((article, index) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group p-5 border border-slate-200 rounded-2xl hover:shadow-lg hover:border-indigo-200 transition-all duration-300 bg-gradient-to-br from-white to-slate-50"
              >
                <div className="flex gap-4">
                  {article.image_url && (
                    <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                      <img 
                        src={article.image_url} 
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <Link 
                        to={createPageUrl(`ArticleView?id=${article.id}`)}
                        className="flex-1"
                      >
                        <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                          {article.title}
                        </h3>
                      </Link>
                      {article.is_favorite && (
                        <Star className="w-5 h-5 text-amber-500 fill-amber-500 flex-shrink-0" />
                      )}
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {article.category && (
                        <Badge className={`${categoryColors[article.category]} border text-xs`}>
                          {article.category}
                        </Badge>
                      )}
                      {article.source && (
                        <span className="text-xs text-slate-600 font-medium">{article.source}</span>
                      )}
                      {article.reading_time && (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3 h-3" />
                          {article.reading_time} min
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {formatDistanceToNow(new Date(article.created_date), { addSuffix: true })}
                      </span>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-700 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}