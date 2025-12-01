import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, GraduationCap, Briefcase, FileText, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const contentTypeIcons = {
  product: Package,
  course: GraduationCap,
  job: Briefcase,
  article: FileText
};

const contentTypeColors = {
  product: "from-pink-500 to-rose-600",
  course: "from-cyan-500 to-blue-600",
  job: "from-orange-500 to-amber-600",
  article: "from-indigo-500 to-purple-600"
};

const contentTypePages = {
  product: "ProductDetail",
  course: "CourseDetail",
  job: "JobDetail",
  article: "ArticleView"
};

export default function SearchResults({ query, filters, content, isLoading }) {
  // Apply search and filters
  const filteredContent = React.useMemo(() => {
    let results = [...content];

    // Search filter
    if (query.trim()) {
      const searchLower = query.toLowerCase();
      results = results.filter(item => {
        const searchableFields = [
          item.title,
          item.name,
          item.description,
          item.summary,
          item.company,
          item.author,
          item.instructor,
          ...(item.tags || [])
        ].filter(Boolean);

        return searchableFields.some(field => 
          field.toLowerCase().includes(searchLower)
        );
      });
    }

    // Content type filter
    if (filters.contentType !== 'all') {
      results = results.filter(item => item.contentType === filters.contentType);
    }

    // Category filter
    if (filters.category !== 'all') {
      results = results.filter(item => item.category === filters.category);
    }

    // Status filter
    if (filters.status !== 'all') {
      results = results.filter(item => item.status === filters.status);
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date();
      const ranges = {
        today: 1,
        week: 7,
        month: 30,
        year: 365
      };
      const days = ranges[filters.dateRange];
      if (days) {
        const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
        results = results.filter(item => new Date(item.created_date) >= cutoff);
      }
    }

    // Price range filter
    results = results.filter(item => {
      const price = item.price || 0;
      return price >= filters.priceRange.min && price <= filters.priceRange.max;
    });

    // Sorting
    switch (filters.sortBy) {
      case 'newest':
        results.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
        break;
      case 'oldest':
        results.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        break;
      case 'price_low':
        results.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price_high':
        results.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'rating':
        results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'popular':
        results.sort((a, b) => {
          const aPopularity = (a.reviews_count || 0) + (a.enrolled_count || 0);
          const bPopularity = (b.reviews_count || 0) + (b.enrolled_count || 0);
          return bPopularity - aPopularity;
        });
        break;
    }

    return results;
  }, [content, query, filters]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="border-2">
            <CardContent className="p-6">
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (filteredContent.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
          <Search className="w-10 h-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">No results found</h3>
        <p className="text-slate-600">Try adjusting your search or filters</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-600">
          Found <span className="font-bold text-slate-900">{filteredContent.length}</span> results
        </p>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredContent.map((item, index) => {
            const Icon = contentTypeIcons[item.contentType];
            const pageUrl = `${createPageUrl(contentTypePages[item.contentType])}?id=${item.id}`;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.02 }}
              >
                <Link to={pageUrl}>
                  <Card className="border-2 hover:shadow-xl hover:border-indigo-300 transition-all duration-300 cursor-pointer group">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 bg-gradient-to-br ${contentTypeColors[item.contentType]} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                              {item.title || item.name}
                            </h3>
                            <Badge variant="outline" className="capitalize flex-shrink-0">
                              {item.contentType}
                            </Badge>
                          </div>

                          {(item.description || item.summary) && (
                            <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                              {item.description || item.summary}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            {item.category && (
                              <Badge variant="outline" className="text-xs">{item.category}</Badge>
                            )}
                            {item.price !== undefined && (
                              <span className="font-semibold text-indigo-600">
                                ${item.price}
                              </span>
                            )}
                            {item.rating && (
                              <span className="flex items-center gap-1">
                                ⭐ {item.rating.toFixed(1)}
                              </span>
                            )}
                            {item.status && (
                              <Badge variant="outline" className="text-xs">{item.status}</Badge>
                            )}
                            {item.created_date && (
                              <span>
                                {new Date(item.created_date).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}