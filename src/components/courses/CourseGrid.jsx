import React from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, Star, Users, Clock, Heart, Share2, MessageSquare, Eye, TrendingUp, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { usePagination } from "@/components/shared/PaginatedList";

const categoryColors = {
  programming: "bg-blue-100 text-blue-700 border-blue-200",
  business: "bg-emerald-100 text-emerald-700 border-emerald-200",
  design: "bg-purple-100 text-purple-700 border-purple-200",
  marketing: "bg-pink-100 text-pink-700 border-pink-200",
  data_science: "bg-indigo-100 text-indigo-700 border-indigo-200",
  language: "bg-amber-100 text-amber-700 border-amber-200",
  music: "bg-rose-100 text-rose-700 border-rose-200",
  photography: "bg-cyan-100 text-cyan-700 border-cyan-200",
  fitness: "bg-green-100 text-green-700 border-green-200",
  other: "bg-slate-100 text-slate-700 border-slate-200"
};

const levelColors = {
  beginner: "bg-green-100 text-green-700",
  intermediate: "bg-yellow-100 text-yellow-700",
  advanced: "bg-red-100 text-red-700"
};

export default function CourseGrid({ courses, isLoading, currentUser, itemsPerPage = 12 }) {
  const [affiliatePrograms, setAffiliatePrograms] = React.useState([]);

  // Pagination
  const {
    currentPage,
    totalPages,
    paginatedItems,
    goToPage,
    hasNextPage,
    hasPrevPage
  } = usePagination(courses, itemsPerPage);

  React.useEffect(() => {
    loadAffiliateData();
  }, []);

  const loadAffiliateData = async () => {
    try {
      const allPrograms = await base44.entities.AffiliateProgram.list();
      const activePrograms = allPrograms.filter(p => p.status === 'active');
      setAffiliatePrograms(activePrograms);
    } catch (error) {
      console.error("Error loading affiliate programs:", error);
    }
  };

  // FIXED: Show badge on ALL courses with active affiliate programs
  const shouldShowAffiliateBadge = (course) => {
    if (!course.affiliate_enabled || !course.affiliate_approved) {
      return false;
    }

    if (course.affiliate_program_ids && course.affiliate_program_ids.length > 0) {
      const hasActiveProgram = affiliatePrograms.some(p => 
        course.affiliate_program_ids.includes(p.id) && 
        p.status === 'active'
      );
      return hasActiveProgram;
    }

    return false;
  };

  const getCommissionRate = (course) => {
    if (course.affiliate_commission_rate) {
      return course.affiliate_commission_rate;
    }

    if (course.affiliate_program_ids && course.affiliate_program_ids.length > 0) {
      const programId = course.affiliate_program_ids[0];
      const program = affiliatePrograms.find(p => p.id === programId);
      if (program && program.commission_rate_percent) {
        return program.commission_rate_percent;
      }
    }

    return 10;
  };

  if (isLoading) {
    return null; // Loading handled by parent
  }

  if (courses.length === 0) {
    return (
      <div className="text-center py-12">
        <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <p className="text-slate-600 font-medium">No courses found</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {paginatedItems.map((course, index) => {
        const showAffiliateBadge = shouldShowAffiliateBadge(course);
        
        return (
          <motion.div
            key={course.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-300 bg-white/80 backdrop-blur-sm overflow-hidden">
              <CardContent className="p-0">
                <Link to={createPageUrl("CourseDetail") + "?id=" + course.id}>
                  <div className="relative">
                    {course.thumbnail_url ? (
                      <div className="relative h-64 overflow-hidden bg-slate-100">
                        <img
                          src={course.thumbnail_url}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        {/* Affiliate Badge - only show for logged-in users */}
                        {currentUser && showAffiliateBadge && (
                          <div className="absolute top-3 right-3">
                            <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-3 py-1.5 shadow-lg">
                              <TrendingUp className="w-4 h-4 mr-1" />
                              Earn {getCommissionRate(course)}%
                            </Badge>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-64 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                        <GraduationCap className="w-16 h-16 text-slate-400" />
                      </div>
                    )}
                  </div>
                </Link>

                <div className="p-6">
                  <Link to={createPageUrl("CourseDetail") + "?id=" + course.id}>
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        {course.category && (
                          <Badge className={`${categoryColors[course.category]} border text-xs`}>
                            {course.category}
                          </Badge>
                        )}
                        {course.level && (
                          <Badge className={`${levelColors[course.level]} text-xs`}>
                            {course.level}
                          </Badge>
                        )}
                      </div>
                      
                      <h3 className="font-bold text-xl text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-slate-600 text-sm mb-2">By {course.instructor}</p>
                      <p className="text-slate-600 text-sm line-clamp-2 mb-3">
                        {course.description?.replace(/<[^>]*>/g, '').substring(0, 100)}...
                      </p>
                      
                      <div className="flex items-center justify-between">
                      <div>
                        {course.price && course.price > 0 ? (
                          <p className="text-3xl font-bold text-indigo-600">
                            {formatPrice(course.price, course.currency, course.currency_symbol)}
                          </p>
                        ) : (
                          <p className="text-3xl font-bold text-green-600">Free</p>
                        )}
                      </div>
                      {course.duration_hours && (
                        <div className="flex items-center gap-1 text-slate-600">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{course.duration_hours}h</span>
                        </div>
                      )}
                      </div>
                    </div>
                  </Link>

                  {/* Engagement Stats */}
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>{course.enrolled_students?.length || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      <span>{course.view_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="w-4 h-4" />
                      <span>{course.likes_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MessageSquare className="w-4 h-4" />
                      <span>{course.reviews_count || 0}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200">
          <p className="text-sm text-slate-600">
            Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, courses.length)} of {courses.length} courses
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={!hasPrevPage}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <span className="px-3 text-sm text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={!hasNextPage}
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}