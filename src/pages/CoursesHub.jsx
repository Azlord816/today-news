import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { GraduationCap, BookOpen, Users, DollarSign, Eye, TrendingUp, PlusCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useToast } from "@/components/ui/use-toast";
import CourseStats from "../components/courses/CourseStats";
import CourseGrid from "../components/courses/CourseGrid";
import AdvancedSearchBar from "../components/search/AdvancedSearchBar";
import MobileBottomNav from "../components/shared/MobileBottomNav";
import { GridSkeleton } from "../components/shared/LoadingSkeletons";

export default function CoursesHub() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [courses, setCourses] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        console.log("User not logged in - loading as guest");
      }

      const allCourses = await base44.entities.Course.list();
      
      const visibleCourses = allCourses.filter(c => {
        if (!user) {
          return c.admin_approved === true;
        }
        const isOwner = c.created_by === user.email;
        const isAdmin = user.role === 'admin';
        const isApproved = c.admin_approved === true;
        
        return isAdmin || isOwner || isApproved;
      });
      
      setCourses(visibleCourses);

    } catch (error) {
      console.error("Error loading courses:", error);
      toast({
        title: "Error",
        description: "Failed to load courses",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleToggleLike = async (courseId) => {
    if (!currentUser) {
      toast({
        title: "Login Required",
        description: "Please log in to like courses.",
        variant: "default",
      });
      await base44.auth.redirectToLogin(window.location.href);
      return;
    }

    try {
      const courseToUpdate = courses.find(c => c.id === courseId);
      if (!courseToUpdate) return;

      const currentLikes = courseToUpdate.liked_by || [];
      const userEmail = currentUser.email;
      let updatedLikes;
      let action;

      if (currentLikes.includes(userEmail)) {
        updatedLikes = currentLikes.filter(email => email !== userEmail);
        action = "unliked";
      } else {
        updatedLikes = [...currentLikes, userEmail];
        action = "liked";
      }

      await base44.entities.Course.update(courseId, { liked_by: updatedLikes });

      setCourses(prevCourses =>
        prevCourses.map(c =>
          c.id === courseId ? { ...c, liked_by: updatedLikes } : c
        )
      );

      toast({
        title: "Success",
        description: `Course ${action} successfully!`,
      });
    } catch (error) {
      console.error("Error toggling like:", error);
      toast({
        title: "Error",
        description: "Failed to update like status.",
        variant: "destructive",
      });
    }
  };

  const userCourses = courses.filter(c => c.created_by === currentUser?.email);
  const approvedCourses = userCourses.filter(c => c.admin_approved === true);
  const pendingCourses = userCourses.filter(c => c.admin_approved !== true);

  const filteredCourses = courses.filter(c => {
    const matchesSearch = !searchTerm || 
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = categoryFilter === "all" || c.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  const stats = {
    total: userCourses.length,
    published: approvedCourses.length,
    totalEnrolled: userCourses.reduce((sum, c) => sum + ((c.enrolled_students && c.enrolled_students.length) || 0), 0),
    avgRating: userCourses.length > 0 
      ? userCourses.reduce((sum, c) => sum + (c.rating || 0), 0) / userCourses.length 
      : 0
  };

  const isInstructor = currentUser && (currentUser.user_type === 'seller' || currentUser.role === 'admin');
  const hasAffiliateCourses = courses.some(c => c.affiliate_enabled && c.affiliate_approved);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  const categoryOptions = ['all', 'programming', 'business', 'design', 'marketing', 'data_science', 'language', 'music', 'photography', 'fitness', 'other'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50 pb-20 lg:pb-0">
      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <GraduationCap className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    Courses Hub
                  </h1>
                  <p className="text-slate-600 mt-1">Learn new skills and advance your career</p>
                </div>
              </div>

              {isInstructor && (
                <Button
                  onClick={() => navigate(createPageUrl("CreateCourse"))}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 h-12 rounded-xl w-full md:w-auto"
                >
                  <PlusCircle className="w-5 h-5 mr-2" />
                  Create Course
                </Button>
              )}
            </div>

            {/* CTAs */}
            {!isInstructor && currentUser && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white mb-6">
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold mb-2">Want to Teach?</h3>
                  <p className="mb-4 text-white/90">
                    Become an instructor and share your knowledge with thousands of students
                  </p>
                  <Button
                    onClick={() => navigate(createPageUrl("BecomeSeller"))}
                    className="bg-white text-purple-600 hover:bg-white/90"
                  >
                    Become Instructor
                  </Button>
                </CardContent>
              </Card>
            )}

            {!currentUser && hasAffiliateCourses && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2">💰 Earn Money by Promoting Courses!</h3>
                        <p className="text-white/90 mb-4">
                          Many courses here offer affiliate commissions. Sign in to apply as an affiliate and earn money every time someone enrolls through your link!
                        </p>
                        <Button
                          onClick={async () => {
                            try {
                              await base44.auth.redirectToLogin(window.location.href);
                            } catch (error) {
                              console.error("Login error:", error);
                            }
                          }}
                          className="bg-white text-emerald-600 hover:bg-white/90 font-semibold"
                        >
                          Sign In to Start Earning
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>

          {/* Search and Category Filter */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8 space-y-4">
            <AdvancedSearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search courses by title, description..."
              showSuggestions={true}
            />

            <div>
              <label className="text-sm font-semibold text-slate-700 mb-2 block">Category</label>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map(category => {
                  const displayName = category === 'all' 
                    ? 'All Categories' 
                    : category.replace('_', ' ').charAt(0).toUpperCase() + category.replace('_', ' ').slice(1);
                  
                  return (
                    <button
                      key={category}
                      onClick={() => setCategoryFilter(category)}
                      className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                        categoryFilter === category
                          ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {displayName}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* REMOVED: Instructor Stats section */}
          {/* Pending Courses Warning */}
          {isInstructor && pendingCourses.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
              <Card className="border-2 border-amber-200 bg-amber-50">
                <CardContent className="p-4 flex items-center gap-3">
                  <Eye className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-900">
                      {pendingCourses.length} {pendingCourses.length === 1 ? 'course' : 'courses'} pending admin approval
                    </p>
                    <p className="text-sm text-amber-700">
                      Your courses will be visible once approved by admin
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Courses Grid */}
          {isLoading ? (
            <GridSkeleton count={8} type="course" />
          ) : (
            <CourseGrid
              courses={filteredCourses}
              currentUser={currentUser}
              onCourseUpdated={loadData}
              isLoading={false}
              onToggleLike={handleToggleLike}
            />
          )}
        </div>
      </div>

      <MobileBottomNav currentPage="CoursesHub" />
    </div>
  );
}