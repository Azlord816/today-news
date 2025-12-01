import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Hash } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function TrendingTopics({ articles, isLoading }) {
  const getTrendingTags = () => {
    const tagCounts = {};
    articles.forEach(article => {
      article.tags?.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    return Object.entries(tagCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 8);
  };

  const trendingTags = getTrendingTags();

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <CardTitle className="text-xl font-bold flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-rose-500 to-pink-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          Trending Topics
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full rounded-lg" />
            ))}
          </div>
        ) : trendingTags.length === 0 ? (
          <div className="text-center py-8">
            <Hash className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No trending topics yet</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {trendingTags.map(([tag, count], index) => (
              <Badge
                key={tag}
                variant="outline"
                className="px-3 py-2 text-sm font-medium border-2 hover:bg-slate-50 transition-colors cursor-pointer"
                style={{
                  borderColor: `hsl(${(index * 40) % 360}, 70%, 60%)`,
                  color: `hsl(${(index * 40) % 360}, 70%, 40%)`
                }}
              >
                <Hash className="w-3 h-3 mr-1" />
                {tag}
                <span className="ml-2 text-xs opacity-60">({count})</span>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}