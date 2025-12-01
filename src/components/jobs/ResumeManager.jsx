
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileText, Trash2, Download, Plus, X, Loader2, CheckCircle, Sparkles, Briefcase } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast"; // Assuming useToast is available
import { useNavigate } from 'react-router-dom'; // Assuming react-router-dom for navigation

export default function ResumeManager({ currentUser, onUpdate }) {
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState({
    headline: "",
    years_experience: 0,
    current_title: "",
    skills: [],
    education: [],
    work_history: [],
    certifications: [],
    portfolio_links: [],
    availability: "1_month",
    salary_expectation: { min: 0, max: 0, currency: "USD" },
    preferred_locations: [],
    remote_preference: "flexible"
  });
  const [newSkill, setNewSkill] = useState("");
  const [newPortfolio, setNewPortfolio] = useState("");
  const [newLocation, setNewLocation] = useState("");

  const [showResumeMatch, setShowResumeMatch] = useState(false);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);

  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser?.job_seeker_profile) {
      setProfile(currentUser.job_seeker_profile);
    }
  }, [currentUser]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "File size must be less than 5MB",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      await base44.auth.updateMe({
        resume_url: file_url,
        resume_uploaded_at: new Date().toISOString()
      });

      toast({
        title: "Resume Uploaded",
        description: "Your resume has been uploaded successfully!",
        variant: "success"
      });
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Resume upload error:", error);
      toast({
        title: "Upload Failed",
        description: `Failed to upload resume: ${error.message || ""}`,
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  const handleDeleteResume = async () => {
    if (!confirm("Are you sure you want to delete your resume?")) return;

    try {
      await base44.auth.updateMe({
        resume_url: null,
        resume_uploaded_at: null
      });

      toast({
        title: "Resume Deleted",
        description: "Your resume has been deleted.",
        variant: "success"
      });
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Deletion Failed",
        description: `Failed to delete resume: ${error.message || ""}`,
        variant: "destructive"
      });
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await base44.auth.updateMe({
        job_seeker_profile: profile
      });

      toast({
        title: "Profile Saved",
        description: "Your job seeker profile has been saved successfully!",
        variant: "success"
      });
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "Save Failed",
        description: `Failed to save profile: ${error.message || ""}`,
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  const addToArray = (field, value, setter) => {
    if (value.trim()) {
      setProfile({
        ...profile,
        [field]: [...(profile[field] || []), value.trim()]
      });
      setter("");
    }
  };

  const removeFromArray = (field, index) => {
    setProfile({
      ...profile,
      [field]: profile[field].filter((_, i) => i !== index)
    });
  };

  const handleFindMatchingJobs = async () => {
    if (!currentUser.resume_url && (!currentUser.job_seeker_profile?.skills || currentUser.job_seeker_profile.skills.length === 0)) {
      toast({
        title: "Resume or Skills Required",
        description: "Please upload your resume or add at least one skill to find matching jobs.",
        variant: "destructive"
      });
      return;
    }

    setIsLoadingMatches(true);
    setShowResumeMatch(true); // Show the matching section immediately

    try {
      // Get all approved jobs
      const allJobs = await base44.entities.Job.list();
      const approvedJobs = allJobs.filter(j => j.admin_approved === true && j.status === "open");

      // Build user profile for matching
      const userSkills = currentUser.job_seeker_profile?.skills || [];
      const userExperience = currentUser.job_seeker_profile?.years_experience || 0;
      const userPreferredLocations = currentUser.job_seeker_profile?.preferred_locations || [];
      const userRemotePreference = currentUser.job_seeker_profile?.remote_preference;

      // Use AI to match jobs
      // Limiting jobs to analyze to prevent excessively long prompts for LLM
      const jobsForLLM = approvedJobs.slice(0, 20); 

      const matchPrompt = `Analyze these jobs and match them to the candidate's profile:

CANDIDATE PROFILE:
- Skills: ${userSkills.length > 0 ? userSkills.join(", ") : "Not specified"}
- Years of Experience: ${userExperience}
- Current Title: ${currentUser.job_seeker_profile?.current_title || "Not specified"}
- Preferred Locations: ${userPreferredLocations.length > 0 ? userPreferredLocations.join(", ") : "Flexible"}
- Remote Preference: ${userRemotePreference || "Flexible"}
- Availability: ${currentUser.job_seeker_profile?.availability || "1_month"}

JOBS TO ANALYZE:
${jobsForLLM.map(j => `
Job ID: ${j.id}
Title: ${j.title}
Type: ${j.job_type}
Skills Required: ${j.skills_required?.join(", ") || "None specified"}
Experience Level: ${j.experience_level || "Not specified"}
Location: ${j.job_location || "Not specified"} (${j.location_type || "Not specified"})
Description: ${j.description?.substring(0, 200)}...
`).join("\n---\n")}

Please return the top 10 matching jobs with match scores and reasons. Consider:
1. Skills overlap
2. Experience level match
3. Location/remote preference
4. Job type compatibility
5. Career growth potential

Return job IDs with match scores (0-100) and brief match reasons, along with a list of matching skills and a list of skills the candidate might be missing for the job. Only include jobs that have a match_score greater than 0.`;

      const matchResult = await base44.integrations.Core.InvokeLLM({
        prompt: matchPrompt,
        response_json_schema: {
          type: "object",
          properties: {
            matches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  job_id: { type: "string" },
                  match_score: { type: "number" },
                  match_reason: { type: "string" },
                  skill_matches: { type: "array", items: { type: "string" } },
                  missing_skills: { type: "array", items: { type: "string" } }
                },
                required: ["job_id", "match_score", "match_reason"]
              }
            }
          }
        }
      });

      // Enrich matches with full job data
      const enrichedMatches = (matchResult.matches || [])
        .map(match => ({
          ...match,
          job: approvedJobs.find(j => j.id === match.job_id)
        }))
        .filter(match => match.job && match.match_score > 0) // Filter out jobs not found or with 0 score
        .sort((a, b) => b.match_score - a.match_score);

      setMatchingJobs(enrichedMatches);

      toast({
        title: "Matches Found!",
        description: `Found ${enrichedMatches.length} matching jobs for your profile.`,
        variant: "success"
      });
    } catch (error) {
      console.error("Error matching jobs:", error);
      toast({
        title: "Error",
        description: `Failed to find matching jobs. ${error.message || ""}`,
        variant: "destructive"
      });
      setMatchingJobs([]); // Clear matches on error
    }

    setIsLoadingMatches(false);
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          Resume & Job Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Resume Upload Section */}
        {currentUser?.resume_url ? (
          <div className="p-4 bg-green-50 border-2 border-green-200 rounded-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-green-900 mb-1">Resume Uploaded</p>
                  <p className="text-sm text-green-700">
                    Uploaded on {format(new Date(currentUser.resume_uploaded_at), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => window.open(currentUser.resume_url, '_blank')}
                  size="sm"
                  variant="outline"
                  className="border-green-300 text-green-700 hover:bg-green-100"
                >
                  <Download className="w-4 h-4 mr-1" />
                  View
                </Button>
                <Button
                  onClick={handleDeleteResume}
                  size="sm"
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 border-2 border-dashed border-slate-300 rounded-xl text-center">
            <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-700 font-medium mb-2">Upload your resume</p>
            <p className="text-sm text-slate-500 mb-4">PDF, DOC, or DOCX (Max 5MB)</p>
            <label className="cursor-pointer">
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeUpload}
                disabled={isUploading}
                className="hidden"
              />
              <Button asChild disabled={isUploading}>
                <span>
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Choose File
                    </>
                  )}
                </span>
              </Button>
            </label>
          </div>
        )}

        {/* AI Job Matching - Premium Feature */}
        <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border-2 border-emerald-200">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-emerald-900 mb-1">🎯 AI Job Matching</h4>
              <p className="text-sm text-emerald-700 mb-3">
                Get personalized job recommendations based on your resume and profile using advanced AI matching
              </p>
            </div>
          </div>
          
          <Button
            onClick={handleFindMatchingJobs}
            disabled={isLoadingMatches}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {isLoadingMatches ? "Finding Matches..." : "Find Matching Jobs"}
          </Button>
        </div>

        {/* Loading state for matches */}
        {showResumeMatch && isLoadingMatches && matchingJobs.length === 0 && (
            <Card className="border-2 border-blue-200">
                <CardContent className="p-6 text-center">
                    <Loader2 className="w-12 h-12 text-blue-500 mx-auto mb-3 animate-spin" />
                    <p className="text-blue-600 font-medium">Finding the best matches for you...</p>
                    <p className="text-sm text-blue-500 mt-1">This might take a moment as our AI analyzes jobs.</p>
                </CardContent>
            </Card>
        )}

        {/* Matching Jobs Results */}
        {showResumeMatch && matchingJobs.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900">Best Matches for You</h4>
              <Badge className="bg-emerald-100 text-emerald-700">
                {matchingJobs.length} Jobs
              </Badge>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {matchingJobs.map((match, idx) => (
                <motion.div
                  key={match.job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="border-2 border-emerald-200 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => navigate(`/jobs/${match.job.id}`)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h5 className="font-bold text-slate-900 mb-1">{match.job.title}</h5>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs">
                              {match.job.job_type?.replace('_', ' ')}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {match.job.location_type}
                            </Badge>
                            {match.job.company_name && (
                              <span className="text-xs text-slate-600">
                                {match.job.company_name}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-2xl font-bold ${
                            match.match_score >= 80 ? 'text-emerald-600' :
                            match.match_score >= 60 ? 'text-blue-600' :
                            'text-amber-600'
                          }`}>
                            {match.match_score}%
                          </div>
                          <div className="text-xs text-slate-600">Match</div>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 mb-3">{match.match_reason}</p>

                      {match.skill_matches && match.skill_matches.length > 0 && (
                        <div className="mb-2">
                          <p className="text-xs font-semibold text-emerald-700 mb-1">
                            ✓ Matching Skills:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {match.skill_matches.map(skill => (
                              <Badge key={skill} className="bg-emerald-100 text-emerald-700 text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {match.missing_skills && match.missing_skills.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-amber-700 mb-1">
                            ⚠ Skills to Improve:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {match.missing_skills.slice(0, 3).map(skill => (
                              <Badge key={skill} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {showResumeMatch && matchingJobs.length === 0 && !isLoadingMatches && (
          <Card className="border-2 border-slate-200">
            <CardContent className="p-6 text-center">
              <Briefcase className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600">No matching jobs found at the moment.</p>
              <p className="text-sm text-slate-500 mt-1">
                Try updating your skills or check back later.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Job Seeker Profile Details */}
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Professional Headline</Label>
              <Input
                value={profile.headline}
                onChange={(e) => setProfile({...profile, headline: e.target.value})}
                placeholder="e.g., Senior Software Engineer"
              />
            </div>
            <div className="space-y-2">
              <Label>Current Title</Label>
              <Input
                value={profile.current_title}
                onChange={(e) => setProfile({...profile, current_title: e.target.value})}
                placeholder="e.g., Full Stack Developer"
              />
            </div>
            <div className="space-y-2">
              <Label>Years of Experience</Label>
              <Input
                type="number"
                value={profile.years_experience}
                onChange={(e) => setProfile({...profile, years_experience: parseInt(e.target.value) || 0})}
                min="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Availability</Label>
              <Select value={profile.availability} onValueChange={(value) => setProfile({...profile, availability: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediately">Immediately</SelectItem>
                  <SelectItem value="2_weeks">2 Weeks</SelectItem>
                  <SelectItem value="1_month">1 Month</SelectItem>
                  <SelectItem value="not_looking">Not Looking</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <Label>Skills</Label>
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray('skills', newSkill, setNewSkill))}
                placeholder="Add a skill..."
              />
              <Button type="button" onClick={() => addToArray('skills', newSkill, setNewSkill)} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {profile.skills?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {profile.skills.map((skill, idx) => (
                  <Badge key={idx} className="px-3 py-1">
                    {skill}
                    <button onClick={() => removeFromArray('skills', idx)} className="ml-2">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Salary Expectations */}
          <div className="space-y-2">
            <Label>Salary Expectations (Annual)</Label>
            <div className="grid grid-cols-3 gap-4">
              <Input
                type="number"
                placeholder="Min"
                value={profile.salary_expectation?.min || 0}
                onChange={(e) => setProfile({
                  ...profile,
                  salary_expectation: {
                    ...profile.salary_expectation,
                    min: parseInt(e.target.value) || 0
                  }
                })}
              />
              <Input
                type="number"
                placeholder="Max"
                value={profile.salary_expectation?.max || 0}
                onChange={(e) => setProfile({
                  ...profile,
                  salary_expectation: {
                    ...profile.salary_expectation,
                    max: parseInt(e.target.value) || 0
                  }
                })}
              />
              <Select 
                value={profile.salary_expectation?.currency || "USD"}
                onValueChange={(value) => setProfile({
                  ...profile,
                  salary_expectation: {
                    ...profile.salary_expectation,
                    currency: value
                  }
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                  <SelectItem value="VND">VND</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Work Preference */}
          <div className="space-y-2">
            <Label>Remote Work Preference</Label>
            <Select value={profile.remote_preference} onValueChange={(value) => setProfile({...profile, remote_preference: value})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="remote_only">Remote Only</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
                <SelectItem value="on_site">On-site</SelectItem>
                <SelectItem value="flexible">Flexible</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Preferred Locations */}
          <div className="space-y-2">
            <Label>Preferred Locations</Label>
            <div className="flex gap-2">
              <Input
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray('preferred_locations', newLocation, setNewLocation))}
                placeholder="Add a location..."
              />
              <Button type="button" onClick={() => addToArray('preferred_locations', newLocation, setNewLocation)} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {profile.preferred_locations?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {profile.preferred_locations.map((loc, idx) => (
                  <Badge key={idx} variant="outline" className="px-3 py-1">
                    {loc}
                    <button onClick={() => removeFromArray('preferred_locations', idx)} className="ml-2">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Portfolio Links */}
          <div className="space-y-2">
            <Label>Portfolio Links</Label>
            <div className="flex gap-2">
              <Input
                value={newPortfolio}
                onChange={(e) => setNewPortfolio(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray('portfolio_links', newPortfolio, setNewPortfolio))}
                placeholder="https://your-portfolio.com"
              />
              <Button type="button" onClick={() => addToArray('portfolio_links', newPortfolio, setNewPortfolio)} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {profile.portfolio_links?.length > 0 && (
              <div className="space-y-1 mt-2">
                {profile.portfolio_links.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 bg-blue-50 rounded text-sm">
                    <a href={link} target="_blank" rel="noopener noreferrer" className="flex-1 text-blue-600 hover:underline truncate">
                      {link}
                    </a>
                    <button onClick={() => removeFromArray('portfolio_links', idx)} className="text-red-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Save Profile
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
