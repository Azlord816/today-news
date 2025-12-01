import React, { useState, useEffect } from "react";
import { Article } from "@/api/entities";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { motion } from "framer-motion";
import { Search, Filter, SlidersHorizontal, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import AdvancedSearchBar from "../components/search/AdvancedSearchBar";
import FilterPanel from "../components/search/FilterPanel";
import SearchResults from "../components/search/SearchResults";

export default function SearchFilterFeatures() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    contentType: "all",
    category: "all",
    status: "all",
    dateRange: "all",
    priceRange: { min: 0, max: 10000 },
    sortBy: "newest"
  });
  const [allContent, setAllContent] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAllContent();
  }, []);

  const loadAllContent = async () => {
    setIsLoading(true);
    try {
      const [articles, products, courses, jobs] = await Promise.all([
        Article.list(),
        Product.list(),
        Course.list(),
        Job.list()
      ]);

      const combined = [
        ...articles.map(a => ({ ...a, contentType: 'article' })),
        ...products.map(p => ({ ...p, contentType: 'product' })),
        ...courses.map(c => ({ ...c, contentType: 'course' })),
        ...jobs.map(j => ({ ...j, contentType: 'job' }))
      ];

      setAllContent(combined);
    } catch (error) {
      console.error("Error loading content:", error);
    }
    setIsLoading(false);
  };

  const features = [
    {
      title: "Full-Text Search",
      icon: Search,
      gradient: "from-blue-500 to-indigo-600",
      description: "Search across titles, descriptions, tags, and content",
      features: [
        "Real-time search",
        "Multi-field matching",
        "Fuzzy search",
        "Search highlighting",
        "Search history",
        "Search suggestions"
      ]
    },
    {
      title: "Advanced Filters",
      icon: Filter,
      gradient: "from-purple-500 to-fuchsia-600",
      description: "Powerful filtering options for precise results",
      features: [
        "Content type filter",
        "Category filter",
        "Status filter",
        "Date range filter",
        "Price range filter",
        "Multi-select filters"
      ]
    },
    {
      title: "Smart Sorting",
      icon: SlidersHorizontal,
      gradient: "from-emerald-500 to-teal-600",
      description: "Sort results by relevance and criteria",
      features: [
        "Sort by relevance",
        "Sort by date",
        "Sort by price",
        "Sort by rating",
        "Sort by popularity",
        "Custom sort options"
      ]
    },
    {
      title: "AI-Powered Search",
      icon: Sparkles,
      gradient: "from-amber-500 to-orange-600",
      description: "Intelligent search with natural language",
      features: [
        "Semantic search",
        "Intent recognition",
        "Auto-complete",
        "Related searches",
        "Personalized results",
        "Search analytics"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
              <Search className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Search & Filter System
              </h1>
              <p className="text-slate-600 mt-1">Advanced search with powerful filters</p>
            </div>
          </div>
        </motion.div>

        {/* Features Overview */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className={`w-12 h-12 bg-gradient-to-br ${feature.gradient} rounded-xl flex items-center justify-center`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">{feature.title}</h3>
                      <p className="text-sm text-slate-600 font-normal">{feature.description}</p>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {feature.features.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <div className="w-1.5 h-1.5 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Live Demo */}
        <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm mb-8">
          <CardHeader>
            <CardTitle className="text-2xl">Live Demo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <AdvancedSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search products, courses, jobs, articles..."
              />

              <FilterPanel
                filters={filters}
                onFilterChange={setFilters}
                contentTypes={['all', 'product', 'course', 'job', 'article']}
              />

              <SearchResults
                query={searchQuery}
                filters={filters}
                content={allContent}
                isLoading={isLoading}
              />
            </div>
          </CardContent>
        </Card>

        {/* Integration Examples */}
        <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Integration Examples
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { title: "Admin Dashboard", desc: "Filter users, content, and comments" },
                { title: "E-commerce Hub", desc: "Search and filter products" },
                { title: "Courses Hub", desc: "Find courses by category and level" },
                { title: "Jobs Board", desc: "Filter jobs by type and location" },
                { title: "News Library", desc: "Search articles by topic and date" },
                { title: "User Profiles", desc: "Search user activities" }
              ].map((example, idx) => (
                <div key={idx} className="p-4 bg-white rounded-xl border-2 border-indigo-100">
                  <h4 className="font-bold text-slate-900 mb-1">{example.title}</h4>
                  <p className="text-sm text-slate-600">{example.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}