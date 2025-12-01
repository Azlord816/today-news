import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Loader2, TrendingUp, CheckCircle, DollarSign, MapPin, Briefcase, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AIJobMatcher({ isOpen, onClose, currentUser }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    if (isOpen && currentUser) {
      analyzeJobMatches();
    }
  }, [isOpen, currentUser]);

  const analyzeJobMatches = async () => {
    setIsAnalyzing(true);
    try {
      // Get user's resume and skills
      const userSkills = currentUser.skills || [];
      const userExperience = currentUser.experience_level || 'beginner';
      const userBio = currentUser.bio || '';
      const userResume = currentUser.resume_url || '';

      // Get all open jobs
      const allJobs = await base44.entities.Job.list();
      const openJobs = allJobs.filter(j => 
        j.admin_approved && 
        (j.status === 'open' || j.status === 'active')
      );

      if (openJobs.length === 0) {
        toast({
          title: "No Jobs Available",
          description: "There are no open jobs at the moment"
        });
        setIsAnalyzing(false);
        return;
      }

      // Use AI to analyze matches
      const prompt = `
You are an AI job matching expert. Analyze the candidate's profile and match them with suitable jobs.

**Candidate Profile:**
- Skills: ${userSkills.join(', ') || 'Not specified'}
- Experience Level: ${userExperience}
- Bio: ${userBio}
- Has Resume: ${userResume ? 'Yes' : 'No'}

**Available Jobs:**
${openJobs.slice(0, 20).map((job, idx) => `
${idx + 1}. ${job.title}
   - Category: ${job.category}
   - Required Skills: ${(job.skills_required || []).join(', ')}
   - Experience: ${job.experience_level}
   - Type: ${job.job_type}
   - Budget: ${job.budget || 'Not specified'}
`).join('\n')}

For each job, analyze the match and provide:
1. Match score (0-100)
2. Key matching factors (2-3 specific points)
3. Brief recommendation

Return ONLY the top 10 best matches in this JSON format:
{
  "matches": [
    {
      "job_index": 0,
      "match_score": 85,
      "matching_factors": ["Strong skills match in web development", "Experience level aligns perfectly", "Budget matches expectations"],
      "recommendation": "Highly recommended - excellent fit for your profile"
    }
  ]
}
`;

      const aiResponse = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            matches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  job_index: { type: "number" },
                  match_score: { type: "number" },
                  matching_factors: {
                    type: "array",
                    items: { type: "string" }
                  },
                  recommendation: { type: "string" }
                }
              }
            }
          }
        }
      });

      // Map the results back to actual jobs
      const matchedJobs = (aiResponse.matches || [])
        .map(match => ({
          ...openJobs[match.job_index],
          match_score: match.match_score,
          matching_factors: match.matching_factors,
          recommendation: match.recommendation
        }))
        .filter(job => job.id); // Filter out any undefined jobs

      setMatches(matchedJobs);

      if (matchedJobs.length === 0) {
        toast({
          title: "No Strong Matches",
          description: "Update your profile to get better job matches",
          variant: "destructive"
        });
      }

    } catch (error) {
      console.error("Error analyzing job matches:", error);
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze job matches. Please try again.",
        variant: "destructive"
      });
    }
    setIsAnalyzing(false);
  };

  const handleViewJob = (jobId) => {
    onClose();
    navigate(createPageUrl("JobDetail") + "?id=" + jobId);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="border-b bg-gradient-to-r from-purple-50 to-pink-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-purple-600" />
                  AI Job Matching
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">
                  Personalized job recommendations based on your profile
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {isAnalyzing ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
                <p className="text-slate-600 mb-2">Analyzing job matches...</p>
                <p className="text-sm text-slate-500">
                  Using AI to find the best opportunities for you
                </p>
              </div>
            ) : matches.length > 0 ? (
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
                  <p className="font-semibold text-green-900 mb-1">
                    ✨ Found {matches.length} Great Matches!
                  </p>
                  <p className="text-sm text-green-700">
                    These jobs align well with your skills and experience
                  </p>
                </div>

                {matches.map((job, idx) => (
                  <motion.div
                    key={job.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Card className="border-2 hover:shadow-lg transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <Badge className={
                                job.match_score >= 80 ? "bg-green-600 text-white" :
                                job.match_score >= 60 ? "bg-blue-600 text-white" :
                                "bg-slate-600 text-white"
                              }>
                                {job.match_score}% Match
                              </Badge>
                              <h3 className="font-bold text-lg text-slate-900">
                                {job.title}
                              </h3>
                            </div>

                            <div className="flex items-center gap-4 mb-3 text-sm text-slate-600">
                              {job.company_name && (
                                <span className="flex items-center gap-1">
                                  <Briefcase className="w-4 h-4" />
                                  {job.company_name}
                                </span>
                              )}
                              {job.job_location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" />
                                  {job.job_location}
                                </span>
                              )}
                              {job.budget && (
                                <span className="flex items-center gap-1">
                                  <DollarSign className="w-4 h-4" />
                                  ${job.budget?.toLocaleString()}
                                </span>
                              )}
                            </div>

                            {/* Matching Factors */}
                            <div className="mb-3">
                              <p className="text-xs font-semibold text-purple-900 mb-2">
                                <Target className="w-3 h-3 inline mr-1" />
                                Why This Matches:
                              </p>
                              <ul className="space-y-1">
                                {job.matching_factors?.map((factor, i) => (
                                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                                    <span>{factor}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* AI Recommendation */}
                            <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                              <p className="text-xs font-semibold text-purple-900 mb-1">
                                💡 AI Recommendation:
                              </p>
                              <p className="text-sm text-purple-800">
                                {job.recommendation}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-3 pt-4 border-t">
                          <Button
                            onClick={() => handleViewJob(job.id)}
                            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                          >
                            View Job Details
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Sparkles className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No matches found</p>
                <p className="text-sm text-slate-500">
                  Update your profile with more skills and experience to get better matches
                </p>
              </div>
            )}

            <div className="mt-6 pt-6 border-t">
              <Button
                onClick={onClose}
                variant="outline"
                className="w-full"
              >
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}