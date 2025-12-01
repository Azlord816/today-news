import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Briefcase, MapPin, DollarSign, Clock, Users, TrendingUp, 
  Building2, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight 
} from "lucide-react";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { usePagination } from "@/components/shared/PaginatedList";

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

const jobTypeColors = {
  freelance: "bg-green-100 text-green-700",
  full_time: "bg-blue-100 text-blue-700",
  part_time: "bg-amber-100 text-amber-700",
  contract: "bg-purple-100 text-purple-700",
  internship: "bg-rose-100 text-rose-700"
};

const locationTypeIcons = {
  remote: "🌍",
  on_site: "🏢",
  hybrid: "🔀"
};

export default function JobGrid({ jobs, isLoading, currentUser, onToggleSave, savedJobs = [], itemsPerPage = 12 }) {
  const navigate = useNavigate();
  const [affiliatePrograms, setAffiliatePrograms] = React.useState([]);

  // Pagination
  const {
    currentPage,
    totalPages,
    paginatedItems,
    goToPage,
    hasNextPage,
    hasPrevPage
  } = usePagination(jobs, itemsPerPage);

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

  const shouldShowAffiliateBadge = (job) => {
    if (!job.affiliate_enabled || !job.affiliate_approved) {
      return false;
    }

    if (job.affiliate_program_ids && job.affiliate_program_ids.length > 0) {
      const hasActiveProgram = affiliatePrograms.some(p => 
        job.affiliate_program_ids.includes(p.id) && 
        p.status === 'active'
      );
      return hasActiveProgram;
    }

    return false;
  };

  const getCommissionRate = (job) => {
    if (job.affiliate_commission_rate) {
      return job.affiliate_commission_rate;
    }

    if (job.affiliate_program_ids && job.affiliate_program_ids.length > 0) {
      const programId = job.affiliate_program_ids[0];
      const program = affiliatePrograms.find(p => p.id === programId);
      if (program && program.commission_rate_percent) {
        return program.commission_rate_percent;
      }
    }

    return 10;
  };

  const handleSaveClick = (e, jobId) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(jobId);
    }
  };

  const isJobSaved = (jobId) => {
    return savedJobs.includes(jobId);
  };

  if (isLoading) {
    return null; // Loading handled by parent
  }

  if (jobs.length === 0) {
    return (
      <div className="text-center py-12">
        <Briefcase className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <p className="text-slate-600 font-medium">No jobs found</p>
        <p className="text-sm text-slate-500 mt-2">Try adjusting your filters or check back later</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {paginatedItems.map((job, index) => {
        const showAffiliateBadge = shouldShowAffiliateBadge(job);
        const saved = isJobSaved(job.id);
        const isFreelanceJob = job.job_type === "freelance";
        const isFullTimeJob = ["full_time", "part_time", "contract", "internship"].includes(job.job_type);

        return (
          <motion.div
            key={job.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="relative"
          >
            <Link to={createPageUrl("JobDetail") + "?id=" + job.id} className="block h-full cursor-pointer">
              <Card className={`group border-0 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden h-full flex flex-col ${
                isFreelanceJob 
                  ? 'bg-gradient-to-br from-green-50/50 to-emerald-50/50' 
                  : 'bg-gradient-to-br from-blue-50/50 to-cyan-50/50'
              } backdrop-blur-sm relative`}> {/* Added relative here for absolute badge positioning */}
                
                {/* Affiliate Badge - only show for logged-in users */}
                {currentUser && showAffiliateBadge && (
                  <div className="absolute top-3 right-3 z-10">
                    <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-3 py-1.5 shadow-lg">
                      <TrendingUp className="w-4 h-4 mr-1" />
                      Earn {getCommissionRate(job)}%
                    </Badge>
                  </div>
                )}

                <CardContent className="p-6 flex-1 flex flex-col">
                  {/* Thumbnail Image */}
                  {job.thumbnail_url && (
                    <div className="mb-4 -mx-6 -mt-6">
                      <img 
                        src={job.thumbnail_url} 
                        alt={job.title}
                        className="w-full h-40 object-cover"
                      />
                    </div>
                  )}

                  {/* Header with badges */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-wrap flex-1">
                      {/* Job Type Badge */}
                      <Badge className={`${jobTypeColors[job.job_type]} font-semibold text-xs flex items-center gap-1`}>
                        {isFreelanceJob ? <Briefcase className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                        {job.job_type?.replace('_', ' ')}
                      </Badge>

                      {/* Category Badge */}
                      {job.category && (
                        <Badge className={`${categoryColors[job.category]} border text-xs`}>
                          {job.category.replace('_', ' ')}
                        </Badge>
                      )}

                      {/* Location Type */}
                      {job.location_type && (
                        <Badge variant="outline" className="text-xs">
                          {locationTypeIcons[job.location_type]} {job.location_type.replace('_', ' ')}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Company Name (Full-time only) */}
                  {isFullTimeJob && job.company_name && (
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="w-4 h-4 text-slate-500" />
                      <p className="text-sm font-semibold text-slate-700">{job.company_name}</p>
                    </div>
                  )}

                  {/* Title */}
                  <h3 className="font-bold text-lg text-slate-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {job.title}
                  </h3>

                  {/* Description */}
                  {job.description && (
                    <div 
                      className="text-sm text-slate-600 mb-4 line-clamp-3 flex-1"
                      dangerouslySetInnerHTML={{ __html: job.description }}
                    />
                  )}

                  {/* Details Section */}
                  <div className="space-y-2 pt-4 border-t border-slate-200 mt-auto">
                    {/* Compensation */}
                    {isFreelanceJob && job.budget ? (
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-green-600 flex-shrink-0" />
                        <p className="text-sm font-bold text-green-600">
                          {formatPrice(job.budget, job.currency, job.currency_symbol)} • {job.payment_type === 'hourly' ? 'Hourly' : 'Fixed'}
                        </p>
                      </div>
                    ) : isFullTimeJob && job.salary_range && (job.salary_range.min > 0 || job.salary_range.max > 0) ? (
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <p className="text-sm font-bold text-blue-600">
                          {formatPrice(job.salary_range.min || 0, job.salary_range.currency || job.currency, job.currency_symbol)} - {formatPrice(job.salary_range.max || 0, job.salary_range.currency || job.currency, job.currency_symbol)}/{job.salary_range.period || 'monthly'}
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

                    {/* Applications/Experience */}
                    <div className="flex items-center justify-between gap-2">
                      {job.applications && job.applications.length > 0 && (
                        <div className="flex items-center gap-1 text-xs text-slate-600">
                          <Users className="w-4 h-4" />
                          {job.applications.length} applicant{job.applications.length !== 1 ? 's' : ''}
                        </div>
                      )}

                      {job.experience_level && (
                        <Badge variant="outline" className="text-xs">
                          {job.experience_level}
                        </Badge>
                      )}
                    </div>

                    {/* Featured/Urgent Badges */}
                    <div className="flex gap-2">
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
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Save Button (Floating) */}
            {currentUser && (
              <button
                onClick={(e) => handleSaveClick(e, job.id)}
                className={`absolute bottom-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 z-20 ${ /* Added z-20 for save button */
                  saved 
                    ? 'bg-purple-600 text-white shadow-lg scale-110' 
                    : 'bg-white/80 backdrop-blur-sm text-slate-600 hover:bg-purple-100 hover:text-purple-600 shadow-md'
                }`}
              >
                {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
              </button>
            )}
          </motion.div>
        );
      })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200">
          <p className="text-sm text-slate-600">
            Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, jobs.length)} of {jobs.length} jobs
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