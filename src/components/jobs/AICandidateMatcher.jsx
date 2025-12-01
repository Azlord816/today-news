import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Loader2, TrendingUp, CheckCircle, Star, Target, Users, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AICandidateMatcher({ isOpen, onClose, currentUser }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [myJobs, setMyJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [matches, setMatches] = useState([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);

  useEffect(() => {
    if (isOpen && currentUser) {
      loadMyJobs();
    }
  }, [isOpen, currentUser]);

  const loadMyJobs = async () => {
    setIsLoadingJobs(true);
    try {
      const allJobs = await base44.entities.Job.list();
      const userJobs = allJobs.filter(j => 
        j.created_by === currentUser.email && 
        (j.status === 'open' || j.status === 'active')
      );
      setMyJobs(userJobs);
      
      if (userJobs.length === 1) {
        setSelectedJobId(userJobs[0].id);
      }
    } catch (error) {
      console.error("Error loading jobs:", error);
      toast({
        title: "Error",
        description: "Failed to load your job posts",
        variant: "destructive"
      });
    }
    setIsLoadingJobs(false);
  };

  const analyzeCandidateMatches = async () => {
    if (!selectedJobId) {
      toast({
        title: "Select a Job",
        description: "Please select which job to find candidates for",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    setMatches([]);

    try {
      const selectedJob = myJobs.find(j => j.id === selectedJobId);
      
      // Get all users with resumes/profiles
      const allUsers = await base44.entities.User.list();
      const potentialCandidates = allUsers.filter(u => 
        u.email !== currentUser.email && // Not the job poster
        u.role !== 'admin' && // Not admins
        (u.resume_url || u.skills?.length > 0 || u.bio) // Has some profile info
      );

      if (potentialCandidates.length === 0) {
        toast({
          title: "No Candidates Found",
          description: "No users with profiles available for matching"
        });
        setIsAnalyzing(false);
        return;
      }

      // Use AI to analyze matches
      const prompt = `
You are an AI recruitment expert. Analyze candidates and match them with the job posting.

**Job Posting:**
- Title: ${selectedJob.title}
- Category: ${selectedJob.category}
- Required Skills: ${(selectedJob.skills_required || []).join(', ')}
- Experience Level: ${selectedJob.experience_level}
- Job Type: ${selectedJob.job_type}
- Description: ${selectedJob.description?.substring(0, 500)}

**Available Candidates:**
${potentialCandidates.slice(0, 30).map((user, idx) => `
${idx + 1}. ${user.full_name || user.email}
   - Skills: ${(user.skills || []).join(', ') || 'Not specified'}
   - Experience: ${user.experience_level || 'Not specified'}
   - Bio: ${(user.bio || '').substring(0, 200)}
   - Has Resume: ${user.resume_url ? 'Yes' : 'No'}
`).join('\n')}

For each candidate, analyze the match and provide:
1. Match score (0-100)
2. Key matching factors (2-3 specific strengths)
3. Potential concerns (if any)
4. Brief recommendation

Return ONLY the top 10 best matches in this JSON format:
{
  "matches": [
    {
      "candidate_index": 0,
      "match_score": 88,
      "matching_factors": ["5+ years experience in required tech stack", "Strong portfolio in similar projects", "Excellent communication skills evident in bio"],
      "concerns": ["Slightly higher experience than required - may expect higher compensation"],
      "recommendation": "Highly recommended - top candidate for this position"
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
                  candidate_index: { type: "number" },
                  match_score: { type: "number" },
                  matching_factors: {
                    type: "array",
                    items: { type: "string" }
                  },
                  concerns: {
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

      // Map results back to actual candidates
      const matchedCandidates = (aiResponse.matches || [])
        .map(match => ({
          ...potentialCandidates[match.candidate_index],
          match_score: match.match_score,
          matching_factors: match.matching_factors,
          concerns: match.concerns || [],
          recommendation: match.recommendation
        }))
        .filter(user => user.id); // Filter out undefined

      setMatches(matchedCandidates);

      if (matchedCandidates.length === 0) {
        toast({
          title: "No Strong Matches",
          description: "No candidates found matching your requirements"
        });
      } else {
        toast({
          title: "Analysis Complete! ✨",
          description: `Found ${matchedCandidates.length} matching candidates`
        });
      }

    } catch (error) {
      console.error("Error analyzing candidates:", error);
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze candidates. Please try again.",
        variant: "destructive"
      });
    }
    setIsAnalyzing(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-blue-600" />
                  AI Candidate Matching
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">
                  Find the best candidates for your job posting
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
            {/* Job Selection */}
            {!isLoadingJobs && myJobs.length > 0 && (
              <div className="mb-6">
                <label className="text-sm font-semibold text-slate-900 mb-2 block">
                  Select Job Posting:
                </label>
                <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Choose a job to find candidates for..." />
                  </SelectTrigger>
                  <SelectContent>
                    {myJobs.map(job => (
                      <SelectItem key={job.id} value={job.id}>
                        <div className="flex items-center justify-between w-full">
                          <span className="font-semibold">{job.title}</span>
                          <Badge variant="outline" className="ml-2 text-xs">
                            {job.applications?.length || 0} applicants
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedJobId && (
                  <Button
                    onClick={analyzeCandidateMatches}
                    disabled={isAnalyzing}
                    className="w-full mt-3 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Analyzing Candidates...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        Find Best Candidates
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}

            {isLoadingJobs ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                <p className="text-slate-600">Loading your job posts...</p>
              </div>
            ) : myJobs.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No Active Job Posts</p>
                <p className="text-sm text-slate-500 mb-4">
                  You need to have active job postings to use candidate matching
                </p>
                <Button onClick={() => {
                  onClose();
                  navigate(createPageUrl("PostJob"));
                }}>
                  Post a Job
                </Button>
              </div>
            ) : matches.length > 0 ? (
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
                  <p className="font-semibold text-green-900 mb-1">
                    ✨ Found {matches.length} Strong Candidates!
                  </p>
                  <p className="text-sm text-green-700">
                    These candidates match your job requirements
                  </p>
                </div>

                {matches.map((candidate, idx) => (
                  <motion.div
                    key={candidate.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Card className="border-2 hover:shadow-lg transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4 mb-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                            {candidate.full_name?.charAt(0) || 'C'}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <Badge className={
                                candidate.match_score >= 85 ? "bg-green-600 text-white" :
                                candidate.match_score >= 70 ? "bg-blue-600 text-white" :
                                "bg-indigo-600 text-white"
                              }>
                                <Star className="w-3 h-3 mr-1" />
                                {candidate.match_score}% Match
                              </Badge>
                              <h3 className="font-bold text-lg text-slate-900">
                                {candidate.full_name || 'Anonymous'}
                              </h3>
                            </div>

                            <p className="text-sm text-slate-600 mb-3">{candidate.email}</p>

                            {/* Skills */}
                            {candidate.skills && candidate.skills.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-3">
                                {candidate.skills.slice(0, 5).map((skill, i) => (
                                  <Badge key={i} variant="outline" className="text-xs">
                                    {skill}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {/* Matching Factors */}
                            <div className="mb-3">
                              <p className="text-xs font-semibold text-green-900 mb-2">
                                <Target className="w-3 h-3 inline mr-1" />
                                Key Strengths:
                              </p>
                              <ul className="space-y-1">
                                {candidate.matching_factors?.map((factor, i) => (
                                  <li key={i} className="flex items-start gap-2 text-sm text-green-800">
                                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                                    <span>{factor}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Concerns */}
                            {candidate.concerns && candidate.concerns.length > 0 && (
                              <div className="mb-3">
                                <p className="text-xs font-semibold text-amber-900 mb-2">
                                  ⚠️ Considerations:
                                </p>
                                <ul className="space-y-1">
                                  {candidate.concerns.map((concern, i) => (
                                    <li key={i} className="text-sm text-amber-800">
                                      • {concern}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* AI Recommendation */}
                            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                              <p className="text-xs font-semibold text-blue-900 mb-1">
                                <Award className="w-3 h-3 inline mr-1" />
                                AI Recommendation:
                              </p>
                              <p className="text-sm text-blue-800">
                                {candidate.recommendation}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-3 pt-4 border-t">
                          {candidate.resume_url && (
                            <Button
                              onClick={() => window.open(candidate.resume_url, '_blank')}
                              variant="outline"
                              className="flex-1"
                            >
                              View Resume
                            </Button>
                          )}
                          <Button
                            onClick={() => {
                              onClose();
                              navigate(createPageUrl("PublicProfile") + "?email=" + candidate.email);
                            }}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                          >
                            View Full Profile
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : !isAnalyzing && selectedJobId && (
              <div className="text-center py-8">
                <Sparkles className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Click "Find Best Candidates" to start</p>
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