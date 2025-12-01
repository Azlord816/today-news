import React from "react";
import { motion } from "framer-motion";
import { Filter, X, Package, GraduationCap, Briefcase, FileText, Calendar, DollarSign, Star, SlidersHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const contentTypeIcons = {
  product: Package,
  course: GraduationCap,
  job: Briefcase,
  article: FileText
};

export default function FilterPanel({ filters, onFilterChange, contentTypes = ['all', 'product', 'course', 'job', 'article'] }) {
  const [isOpen, setIsOpen] = React.useState(true);

  const activeFiltersCount = Object.values(filters).filter(v => v !== 'all' && v !== 'newest').length;

  const handleReset = () => {
    onFilterChange({
      contentType: "all",
      category: "all",
      status: "all",
      dateRange: "all",
      priceRange: { min: 0, max: 10000 },
      sortBy: "newest"
    });
  };

  return (
    <Card className="border-2 border-slate-200 shadow-lg">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <div className="p-4 flex items-center justify-between border-b border-slate-200">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 hover:bg-slate-50">
              <Filter className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-lg text-slate-900">Filters</h3>
              {activeFiltersCount > 0 && (
                <Badge className="bg-indigo-600 text-white">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </CollapsibleTrigger>
          
          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              <X className="w-4 h-4 mr-1" />
              Reset
            </Button>
          )}
        </div>

        <CollapsibleContent>
          <CardContent className="p-6 space-y-6">
            {/* Content Type Filter */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Content Type</h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {contentTypes.map(type => {
                  const Icon = type === 'all' ? SlidersHorizontal : contentTypeIcons[type];
                  return (
                    <button
                      key={type}
                      onClick={() => onFilterChange({ ...filters, contentType: type })}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                        filters.contentType === type
                          ? 'border-indigo-500 bg-indigo-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {Icon && <Icon className="w-5 h-5" />}
                      <span className="text-xs font-medium capitalize">{type}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Category</h4>
              <Select
                value={filters.category}
                onValueChange={(value) => onFilterChange({ ...filters, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="technology">Technology</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="programming">Programming</SelectItem>
                  <SelectItem value="health">Health</SelectItem>
                  <SelectItem value="science">Science</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3">Status</h4>
              <Select
                value={filters.status}
                onValueChange={(value) => onFilterChange({ ...filters, status: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range Filter */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date Range
              </h4>
              <div className="flex flex-wrap gap-2">
                {['all', 'today', 'week', 'month', 'year'].map(range => (
                  <button
                    key={range}
                    onClick={() => onFilterChange({ ...filters, dateRange: range })}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      filters.dateRange === range
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {range === 'all' ? 'All Time' : `Last ${range}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Price Range
              </h4>
              <div className="space-y-4">
                <Slider
                  value={[filters.priceRange.min, filters.priceRange.max]}
                  onValueChange={([min, max]) => onFilterChange({ ...filters, priceRange: { min, max } })}
                  min={0}
                  max={10000}
                  step={100}
                  className="w-full"
                />
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>${filters.priceRange.min}</span>
                  <span>${filters.priceRange.max}</span>
                </div>
              </div>
            </div>

            {/* Sort By */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <Star className="w-4 h-4" />
                Sort By
              </h4>
              <Select
                value={filters.sortBy}
                onValueChange={(value) => onFilterChange({ ...filters, sortBy: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                  <SelectItem value="price_low">Price: Low to High</SelectItem>
                  <SelectItem value="price_high">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="relevance">Most Relevant</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}