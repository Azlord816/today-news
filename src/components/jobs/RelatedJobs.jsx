import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, TrendingUp, MapPin, DollarSign, Building2, Users } from "lucide-react";
import { createPageUrl } from "@/utils";
import { trackImpression, trackClick } from "../shared/RecommendationTracker";

const jobTypeColors = {
  freelance: "bg-green-100 text-green-700",
  full_time: "bg-blue-100 text-blue-700",
  part_time: "bg-amber-100 text-amber-700",
  contract: "bg-purple-100 text-purple-700",
  internship: "bg-rose-100 text-rose-700"
};

const categoryColors = {
  engineering: "bg-blue-100 text-blue-700 border-blue-200",
  marketing: "bg-purple-100 text-purple-700 border-purple-200",
  sales: "bg-green-100 text-green-700 border-green-200",
  design: "bg-pink-100 text-pink-700 border-pink-200",
  product: "bg-indigo-100 text-indigo-700 border-indigo-200",
  finance: "bg-emerald-100 text-emerald-700 border-emerald-200",
  operations: "bg-amber-100 text-amber-700 border-amber-200",
  hr: "bg-rose-100 text-rose-700 border-rose-200",
  customer_support: "bg-cyan-100 text-cyan-700 border-cyan-200",
  web_development: "bg-blue-100 text-blue-700 border-blue-200",
  mobile_development: "bg-indigo-100 text-indigo-700 border-indigo-200",
  writing: "bg-amber-100 text-amber-700 border-amber-200",
  video_editing: "bg-purple-100 text-purple-700 border-purple-200",
  data_entry: "bg-slate-100 text-slate-700 border-slate-200",
  consulting: "bg-emerald-100 text-emerald-700 border-emerald-200",
  other: "bg-slate-100 text-slate-700 border-slate-200"
};

export default function RelatedJobs({ currentJob, currentUser = null }) {
  const [relatedJobs, setRelatedJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (currentJob && currentJob.id && currentJob.category) {
      loadRelatedJobs();
    }
  }, [currentJob]);

  const loadRelatedJobs = async () => {
    setIsLoading(true);
    try {
      const allJobs = await base44.entities.Job.list();
      
      // Filter related jobs (same category or job_type, different job, approved only)
      const related = allJobs.filter(j => 
        j.id !== currentJob.id &&
        (j.category === currentJob.category || j.job_type === currentJob.job_type) &&
        j.status === "open" &&
        j.admin_approved === true
      );

      // Prioritize same category, then take top 6
      const sorted = related
        .sort((a, b) => {
          if (a.category === currentJob.category && b.category !== currentJob.category) return -1;
          if (b.category === currentJob.category && a.category !== currentJob.category) return 1;
          return new Date(b.created_date).getTime() - new Date(a.created_date).getTime();
        })
        .slice(0, 6);

      setRelatedJobs(sorted);

      // Track impressions
      if (currentUser && sorted.length > 0) {
        setTimeout(() => {
          const itemsToTrack = sorted.map(j => ({ ...j, type: 'job' }));
          trackImpression(currentUser.email, itemsToTrack, 'detail_related');
        }, 1000);
      }
    } catch (error) {
      console.error("Error loading related jobs:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
        <p className="text-center text-slate-600">Loading related jobs...</p>
      </Card>
    );
  }

  if (relatedJobs.length === 0) {
    return null; // Don't show section if no related jobs
  }

  const isFreelance = (job) => job.job_type === 'freelance';
  const isFullTime = (job) => ['full_time', 'part_time', 'contract', 'internship'].includes(job.job_type);

  const handleJobClick = async (jobId) => {
    if (currentUser) {
      await trackClick(currentUser.email, jobId, 'job', 'detail_related');
    }
    window.location.href = createPageUrl("JobDetail") + "?id=" + jobId;
  };

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-6 h-6 text-green-600" />
        <h2 className="text-2xl font-bold text-slate-900">Similar Opportunities</h2>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {relatedJobs.map((job, index) => (
          <motion.div
            key={job.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => handleJobClick(job.id)}
            className="cursor-pointer h-full" // Added h-full to motion.div to ensure consistent height
          >
            <Card className={`group border-2 hover:shadow-xl hover:border-green-300 transition-all h-full ${
              isFreelance(job) 
                ? 'bg-gradient-to-br from-green-50/50 to-emerald-50/50' 
                : 'bg-gradient-to-br from-blue-50/50 to-cyan-50/50'
            }`}>
              <CardContent className="p-5">
                {/* Job Type & Category Badges */}
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <Badge className={`${jobTypeColors[job.job_type]} font-semibold text-xs flex items-center gap-1`}>
                    {isFreelance(job) ? <Briefcase className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                    {job.job_type?.replace('_', ' ')}
                  </Badge>
                  {job.category && (
                    <Badge className={`${categoryColors[job.category]} border text-xs`}>
                      {job.category.replace('_', ' ')}
                    </Badge>
                  )}
                </div>

                {/* Company Name (Full-time only) */}
                {isFullTime(job) && job.company_name && (
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="w-4 h-4 text-slate-500" />
                    <p className="text-sm font-semibold text-slate-700">{job.company_name}</p>
                  </div>
                )}

                {/* Title */}
                <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2 group-hover:text-green-600 transition-colors">
                  {job.title}
                </h3>

                {/* Description Preview */}
                {job.description && (
                  <div 
                    className="text-sm text-slate-600 mb-3 line-clamp-2"
                    dangerouslySetInnerHTML={{ __html: job.description }}
                  />
                )}

                {/* Details */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  {/* Compensation */}
                  {isFreelance(job) && job.budget ? (
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-600 flex-shrink-0" />
                      <p className="text-sm font-bold text-green-600">
                        ${job.budget.toLocaleString()} • {job.payment_type === 'hourly' ? 'Hourly' : 'Fixed'}
                      </p>
                    </div>
                  ) : isFullTime(job) && job.salary_range && (job.salary_range.min > 0 || job.salary_range.max > 0) ? (
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <p className="text-sm font-bold text-blue-600">
                        ${job.salary_range.min?.toLocaleString()} - ${job.salary_range.max?.toLocaleString()}
                      </p>
                    </div>
                  ) : null}

                  {/* Location */}
                  {job.job_location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <p className="text-xs text-slate-600 truncate">{job.job_location}</p>
                    </div>
                  )}

                  {/* Applications */}
                  {job.applications && job.applications.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <Users className="w-4 h-4" />
                      {job.applications.length} applicant{job.applications.length !== 1 ? 's' : ''}
                    </div>
                  )}

                  {/* Featured/Urgent/Affiliate */}
                  <div className="flex gap-2 flex-wrap">
                    {job.is_featured && (
                      <Badge className="bg-amber-100 text-amber-700 text-xs">
                        ⭐ Featured
                      </Badge>
                    )}
                    {job.is_urgent && (
                      <Badge className="bg-red-100 text-red-700 text-xs">
                        🔥 Urgent
                      </Badge>
                    )}
                    {currentUser && job.affiliate_enabled && job.affiliate_approved && (
                      <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs">
                        <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                        {job.affiliate_commission_rate}%
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </Card>
  );
}