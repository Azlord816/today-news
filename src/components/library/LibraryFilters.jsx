import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Filter } from "lucide-react";

const CATEGORIES = ["all", "technology", "business", "crypto", "science", "health", "entertainment", "sports", "world", "cars", "lifestyle", "phones"];
const STATUSES = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "favorites", label: "Favorites" }
];
const SENTIMENTS = [
  { value: "all", label: "All Sentiments" },
  { value: "positive", label: "Positive" },
  { value: "neutral", label: "Neutral" },
  { value: "negative", label: "Negative" }
];

export default function LibraryFilters({ filters, setFilters }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6"
    >
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-indigo-600" />
          <h3 className="font-bold text-lg text-slate-900">Filters</h3>
        </div>

        <div className="space-y-4">
          {/* Reading Status and Sentiment - Same Line */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">Reading Status</p>
              <Tabs value={filters.status} onValueChange={(value) => setFilters({...filters, status: value})}>
                <TabsList className="bg-slate-100 grid grid-cols-4">
                  {STATUSES.map(status => (
                    <TabsTrigger key={status.value} value={status.value} className="text-xs">
                      {status.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-700 mb-2">Sentiment</p>
              <Tabs value={filters.sentiment} onValueChange={(value) => setFilters({...filters, sentiment: value})}>
                <TabsList className="bg-slate-100 grid grid-cols-4">
                  {SENTIMENTS.map(sentiment => (
                    <TabsTrigger key={sentiment.value} value={sentiment.value} className="text-xs">
                      {sentiment.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
          </div>

          {/* Category */}
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2">Category</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(category => (
                <button
                  key={category}
                  onClick={() => setFilters({...filters, category})}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                    filters.category === category
                      ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {category === "all" ? "All Categories" : category.charAt(0).toUpperCase() + category.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}