import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Briefcase, PlusCircle, Eye, TrendingUp, FileText, Bookmark 
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import JobStats from "../components/jobs/JobStats"; 
import JobGrid from "../components/jobs/JobGrid";
import AdvancedSearchBar from "../components/search/AdvancedSearchBar";
import MobileBottomNav from "../components/shared/MobileBottomNav";
import AIJobMatcher from "../components/jobs/AIJobMatcher";
import AICandidateMatcher from "../components/jobs/AICandidateMatcher";
import { GridSkeleton } from "../components/shared/LoadingSkeletons";

export default function JobsHub() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [locationTypeFilter, setLocationTypeFilter] = useState("all");
  const [activeJobType, setActiveJobType] = useState("all");
  const [showAIJobMatcher, setShowAIJobMatcher] = useState(false);
  const [showAICandidateMatcher, setShowAICandidateMatcher] = useState(false);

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

      const allJobs = await base44.entities.Job.list();
      
      const visibleJobs = allJobs.filter(j => {
        if (!user) {
          return j.admin_approved === true;
        }
        return j.admin_approved === true || j.created_by === user.email;
      });
      
      setJobs(visibleJobs);

    } catch (error) {
      console.error("Error loading jobs:", error);
      setJobs([]);
    }
    setIsLoading(false);
  };

  const handleToggleSaveJob = async (jobId) => {
    if (!currentUser) {
      toast({
        title: "Login required",
        description: "Please login to save jobs",
        variant: "destructive"
      });
      return;
    }

    try {
      const savedJobs = currentUser.saved_jobs || [];
      const isSaved = savedJobs.includes(jobId);
      
      if (isSaved) {
        await base44.auth.updateMe({
          saved_jobs: savedJobs.filter(id => id !== jobId)
        });
        toast({ title: "Job removed from saved" });
      } else {
        await base44.auth.updateMe({
          saved_jobs: [...savedJobs, jobId]
        });
        toast({ title: "Job saved!" });
      }
      
      // Reload user data
      const updatedUser = await base44.auth.me();
      setCurrentUser(updatedUser);
    } catch (error) {
      console.error("Error saving job:", error);
      toast({
        title: "Error",
        description: "Failed to save job",
        variant: "destructive"
      });
    }
  };

  const filteredJobs = jobs.filter(j => {
    const matchesSearch = !searchTerm || 
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || j.category === categoryFilter;
    const matchesExperience = experienceFilter === "all" || j.experience_level === experienceFilter;
    const matchesLocationType = locationTypeFilter === "all" || j.location_type === locationTypeFilter;
    const matchesJobType = activeJobType === "all" || j.job_type === activeJobType;
    
    return matchesSearch && matchesCategory && matchesExperience && matchesLocationType && matchesJobType;
  });

  const savedJobsList = filteredJobs.filter(j => currentUser?.saved_jobs?.includes(j.id));

  const userJobs = jobs.filter(j => j.created_by === currentUser?.email);
  const approvedJobs = userJobs.filter(j => j.admin_approved === true);
  const pendingJobs = userJobs.filter(j => j.admin_approved !== true);

  const isClient = currentUser && (currentUser.user_type === 'seller' || currentUser.role === 'admin');
  const hasAffiliateJobs = jobs.some(j => j.affiliate_enabled && j.affiliate_approved);

  // Count jobs by type
  const jobTypeCounts = {
    all: filteredJobs.length,
    freelance: jobs.filter(j => j.job_type === 'freelance').length,
    full_time: jobs.filter(j => j.job_type === 'full_time').length,
    part_time: jobs.filter(j => j.job_type === 'part_time').length,
    contract: jobs.filter(j => j.job_type === 'contract').length,
    internship: jobs.filter(j => j.job_type === 'internship').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 pb-20 lg:pb-0">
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
                <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Briefcase className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    Jobs Hub
                  </h1>
                  <p className="text-slate-600 mt-1">Find your next opportunity or hire talent</p>
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                {/* AI Job Matching for Job Seekers */}
                {currentUser && !isClient && (
                  <Button
                    onClick={() => setShowAIJobMatcher(true)}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 h-12 rounded-xl"
                  >
                    <TrendingUp className="w-5 h-5 mr-2" />
                    AI Job Matching
                  </Button>
                )}

                {/* AI Candidate Matching for Clients */}
                {isClient && (
                  <Button
                    onClick={() => setShowAICandidateMatcher(true)}
                    className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 h-12 rounded-xl"
                  >
                    <TrendingUp className="w-5 h-5 mr-2" />
                    AI Candidate Matching
                  </Button>
                )}

                {currentUser && (
                  <Button
                    onClick={() => navigate(createPageUrl("UserProfile"))}
                    variant="outline"
                    className="h-12 rounded-xl border-2"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    My Resume
                  </Button>
                )}
                {isClient && (
                  <Button
                    onClick={() => navigate(createPageUrl("PostJob"))}
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 h-12 rounded-xl"
                  >
                    <PlusCircle className="w-5 h-5 mr-2" />
                    Post Job
                  </Button>
                )}
              </div>
            </div>

            {/* CTAs */}
            {!isClient && currentUser && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-cyan-700 text-white mb-6">
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold mb-2">Want to Post Jobs?</h3>
                  <p className="mb-4 text-white/90">
                    Become a client and hire talented freelancers or employees for your projects
                  </p>
                  <Button
                    onClick={() => navigate(createPageUrl("BecomeSeller"))}
                    className="bg-white text-blue-600 hover:bg-white/90"
                  >
                    Become a Client
                  </Button>
                </CardContent>
              </Card>
            )}

            {!currentUser && hasAffiliateJobs && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
                <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2">💰 Earn Money by Referring Talent!</h3>
                        <p className="text-white/90 mb-4">
                          Some job postings offer affiliate commissions. Sign in and earn when you refer successful hires!
                        </p>
                        <Button
                          onClick={async () => await base44.auth.redirectToLogin(window.location.href)}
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

          {/* Job Type Tabs */}
          <Tabs value={activeJobType} onValueChange={setActiveJobType} className="mb-6">
            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 h-auto gap-2 bg-transparent p-0">
              <TabsTrigger value="all" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                All Jobs <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.all}</span>
              </TabsTrigger>
              <TabsTrigger value="freelance" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                Freelance <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.freelance}</span>
              </TabsTrigger>
              <TabsTrigger value="full_time" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-cyan-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                Full-time <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.full_time}</span>
              </TabsTrigger>
              <TabsTrigger value="part_time" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                Part-time <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.part_time}</span>
              </TabsTrigger>
              <TabsTrigger value="contract" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                Contract <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.contract}</span>
              </TabsTrigger>
              <TabsTrigger value="internship" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-rose-600 data-[state=active]:to-red-600 data-[state=active]:text-white h-12 rounded-xl flex items-center gap-2">
                Internship <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{jobTypeCounts.internship}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Search and Filters */}
          <Card className="border-0 shadow-lg mb-8">
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-[200px]">
                  <AdvancedSearchBar
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder="Search jobs..."
                    showSuggestions={false}
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-40 h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 transition-all appearance-none cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  <option value="web_development">Web Development</option>
                  <option value="mobile_development">Mobile Development</option>
                  <option value="design">Design</option>
                  <option value="writing">Writing</option>
                  <option value="marketing">Marketing</option>
                  <option value="video_editing">Video Editing</option>
                  <option value="data_entry">Data Entry</option>
                  <option value="consulting">Consulting</option>
                  <option value="engineering">Engineering</option>
                  <option value="sales">Sales</option>
                  <option value="customer_support">Customer Support</option>
                  <option value="hr">HR</option>
                  <option value="finance">Finance</option>
                  <option value="operations">Operations</option>
                  <option value="product">Product</option>
                  <option value="other">Other</option>
                </select>
                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="w-36 h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 transition-all appearance-none cursor-pointer"
                >
                  <option value="all">All Levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert</option>
                </select>
                <select
                  value={locationTypeFilter}
                  onChange={(e) => setLocationTypeFilter(e.target.value)}
                  className="w-36 h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200 transition-all appearance-none cursor-pointer"
                >
                  <option value="all">All Locations</option>
                  <option value="remote">Remote</option>
                  <option value="on_site">On-site</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </CardContent>
          </Card>
          
          {/* Pending Jobs Warning for Clients */}
          {isClient && pendingJobs.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
              <Card className="border-2 border-amber-200 bg-amber-50">
                <CardContent className="p-4 flex items-center gap-3">
                  <Eye className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-900">
                      {pendingJobs.length} {pendingJobs.length === 1 ? 'job' : 'jobs'} pending admin approval
                    </p>
                    <p className="text-sm text-amber-700">
                      Your job postings will be visible once approved by admin
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Saved Jobs Section for Job Seekers */}
          {currentUser && savedJobsList.length > 0 && (
            <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-50 to-pink-50 mb-6">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Bookmark className="w-5 h-5 text-purple-600" />
                    <h3 className="text-xl font-bold text-purple-900">Saved Jobs ({savedJobsList.length})</h3>
                  </div>
                </div>
                <JobGrid
                  jobs={savedJobsList.slice(0, 3)}
                  currentUser={currentUser}
                  onJobUpdated={loadData}
                  isLoading={false}
                  onToggleSave={handleToggleSaveJob}
                  savedJobs={currentUser.saved_jobs || []}
                />
                {savedJobsList.length > 3 && (
                  <Button
                    onClick={() => {/* Could navigate to dedicated saved jobs page */}}
                    variant="outline"
                    className="w-full mt-4"
                  >
                    View All Saved Jobs
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Jobs Grid */}
          {isLoading ? (
            <GridSkeleton count={8} type="job" />
          ) : (
            <JobGrid
              jobs={filteredJobs}
              currentUser={currentUser}
              onJobUpdated={loadData}
              isLoading={false}
              onToggleSave={handleToggleSaveJob}
              savedJobs={currentUser?.saved_jobs || []}
            />
          )}
        </div>
      </div>

      <MobileBottomNav currentPage="JobsHub" />

      {/* AI Job Matcher Modal */}
      <AIJobMatcher
        isOpen={showAIJobMatcher}
        onClose={() => setShowAIJobMatcher(false)}
        currentUser={currentUser}
      />

      {/* AI Candidate Matcher Modal */}
      <AICandidateMatcher
        isOpen={showAICandidateMatcher}
        onClose={() => setShowAICandidateMatcher(false)}
        currentUser={currentUser}
      />
    </div>
  );
}