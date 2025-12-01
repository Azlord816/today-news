import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Link } from "react-router-dom"; // Link is still imported but not directly used in the related courses cards.
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { GraduationCap, Star, Users, Clock, TrendingUp } from "lucide-react";
import { trackImpression, trackClick } from "../shared/RecommendationTracker";

const categoryColors = {
  programming: "bg-blue-100 text-blue-700",
  business: "bg-emerald-100 text-emerald-700",
  design: "bg-purple-100 text-purple-700",
  marketing: "bg-pink-100 text-pink-700",
  data_science: "bg-indigo-100 text-indigo-700",
  language: "bg-amber-100 text-amber-700",
  music: "bg-rose-100 text-rose-700",
  photography: "bg-cyan-100 text-cyan-700",
  fitness: "bg-green-100 text-green-700",
  other: "bg-slate-100 text-slate-700"
};

export default function RelatedCourses({ currentCourse, currentUser = null }) {
  const [relatedCourses, setRelatedCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRelatedCourses();
  }, [currentCourse?.id]);

  const loadRelatedCourses = async () => {
    if (!currentCourse) return;

    setIsLoading(true);
    try {
      const allCourses = await base44.entities.Course.list();
      
      const filtered = allCourses.filter(c => 
        c.id !== currentCourse.id && 
        c.admin_approved === true &&
        c.status === 'published'
      );

      const scored = filtered.map(course => {
        let score = 0;
        
        if (course.category === currentCourse.category) score += 50;
        if (course.level === currentCourse.level) score += 20;
        if (course.instructor === currentCourse.instructor) score += 30;
        if (course.rating && course.rating >= 4.5) score += 25;
        if (course.enrolled_count && course.enrolled_count > 100) score += 15;
        
        return { ...course, score };
      });

      const sorted = scored.sort((a, b) => b.score - a.score).slice(0, 4);
      setRelatedCourses(sorted);

      // Track impressions
      if (currentUser && sorted.length > 0) {
        setTimeout(() => {
          const itemsToTrack = sorted.map(c => ({ ...c, type: 'course' }));
          trackImpression(currentUser.email, itemsToTrack, 'detail_related');
        }, 1000);
      }
    } catch (error) {
      console.error("Error loading related courses:", error);
    }
    setIsLoading(false);
  };

  const handleCourseClick = async (courseId) => {
    if (currentUser) {
      await trackClick(currentUser.email, courseId, 'course', 'detail_related');
    }
    window.location.href = createPageUrl("CourseDetail") + "?id=" + courseId;
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Related Courses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (relatedCourses.length === 0) {
    return null;
  }

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-cyan-600" />
          Related Courses
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {relatedCourses.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleCourseClick(course.id)}
              className="cursor-pointer"
            >
              <Card className="group border-2 border-slate-100 hover:border-cyan-300 hover:shadow-xl transition-all duration-300 h-full">
                <CardContent className="p-0">
                  {course.thumbnail_url ? (
                    <div className="h-40 overflow-hidden">
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                  ) : (
                    <div className="h-40 bg-gradient-to-br from-cyan-100 to-blue-100 flex items-center justify-center">
                      <GraduationCap className="w-16 h-16 text-cyan-400" />
                    </div>
                  )}
                  
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      {course.category && (
                        <Badge className={`${categoryColors[course.category]} text-xs`}>
                          {course.category.replace('_', ' ')}
                        </Badge>
                      )}
                      {course.level && (
                        <Badge variant="outline" className="text-xs">
                          {course.level}
                        </Badge>
                      )}
                    </div>
                    
                    <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2 group-hover:text-cyan-600 transition-colors">
                      {course.title}
                    </h3>
                    
                    <div 
                      className="text-sm text-slate-600 mb-3 line-clamp-2"
                      dangerouslySetInnerHTML={{ 
                        __html: course.description || '' 
                      }}
                    />
                    
                    <div className="flex items-center justify-between text-sm text-slate-500">
                      {course.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                          <span className="font-semibold">{course.rating}</span>
                        </div>
                      )}
                      {course.enrolled_count > 0 && (
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span>{course.enrolled_count}</span>
                        </div>
                      )}
                      {course.duration_hours && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{course.duration_hours}h</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <p className="text-2xl font-bold text-cyan-600">
                        {course.currency_symbol || '$'}{course.price || 0}
                      </p>
                      {currentUser && course.affiliate_enabled && course.affiliate_approved && (
                        <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs whitespace-nowrap">
                          <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                          {course.affiliate_commission_rate}%
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}