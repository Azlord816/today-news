import React, { useState, useEffect } from "react";
import { Job } from "@/api/entities";
import { User } from "@/api/entities";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function JobRecommendations({ currentUser, currentJobId }) {
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRecommendations();
  }, [currentUser]);

  const loadRecommendations = async () => {
    setIsLoading(true);
    try {
      const jobs = await Job.list("-created_date", 50);
      
      // Filter out current job and closed jobs
      let filteredJobs = jobs.filter(j => 
        j.id !== currentJobId && 
        j.status === "open"
      );

      if (currentUser) {
        // Get user's skills and preferences
        const userSkills = currentUser.freelancer_profile?.skills?.map(s => s.name.toLowerCase()) || [];
        const favoriteCategories = currentUser.preferences?.favorite_categories || [];
        
        // Score jobs based on relevance
        filteredJobs = filteredJobs.map(job => {
          let score = 0;
          
          // Match skills
          const jobSkills = job.skills_required?.map(s => s.toLowerCase()) || [];
          const matchingSkills = jobSkills.filter(s => userSkills.includes(s)).length;
          score += matchingSkills * 10;
          
          // Match category preferences
          if (favoriteCategories.includes(job.category)) {
            score += 20;
          }
          
          // Boost recent jobs
          const daysOld = (Date.now() - new Date(job.created_date).getTime()) / (1000 * 60 * 60 * 24);
          if (daysOld < 7) score += 10;
          
          // Boost high-budget jobs
          if (job.budget > 1000) score += 5;
          
          return { ...job, relevanceScore: score };
        });

        // Sort by relevance
        filteredJobs.sort((a, b) => b.relevanceScore - a.relevanceScore);
      } else {
        // For non-logged-in users, show recent high-budget jobs
        filteredJobs.sort((a, b) => b.budget - a.budget);
      }

      setRecommendations(filteredJobs.slice(0, 5));
    } catch (error) {
      console.error("Error loading recommendations:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-slate-600 text-center">Loading recommendations...</p>
        </CardContent>
      </Card>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          <CardTitle className="text-xl">
            {currentUser ? "Recommended for You" : "Similar Jobs"}
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {recommendations.map((job, idx) => (
          <motion.div
            key={job.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card 
              className="hover:shadow-lg transition-all duration-300 cursor-pointer border-2"
              onClick={() => navigate(createPageUrl("JobDetail") + "?id=" + job.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-slate-900 line-clamp-1">
                    {job.title}
                  </h4>
                  {currentUser && job.relevanceScore > 20 && (
                    <Badge className="bg-green-100 text-green-700 flex-shrink-0 ml-2">
                      <Target className="w-3 h-3 mr-1" />
                      Match
                    </Badge>
                  )}
                </div>

                <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                  {job.description}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-indigo-100 text-indigo-700">
                      {job.category?.replace('_', ' ')}
                    </Badge>
                    {job.payment_type && (
                      <Badge variant="outline" className="text-xs">
                        {job.payment_type === "fixed" ? "Fixed" : "Hourly"}
                      </Badge>
                    )}
                  </div>

                  <span className="text-lg font-bold text-green-600">
                    ${job.budget?.toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        <Button
          variant="outline"
          className="w-full mt-4"
          onClick={() => navigate(createPageUrl("JobsHub"))}
        >
          Browse All Jobs
          <TrendingUp className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}