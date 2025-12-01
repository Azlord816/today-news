import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { Job } from "@/api/entities";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Star, Award, CheckCircle, Shield, MapPin, Briefcase, DollarSign, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import PortfolioGallery from "../components/profiles/PortfolioGallery";

export default function PublicProfile() {
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [completedJobs, setCompletedJobs] = useState([]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const email = urlParams.get("email");

      if (!email) {
        alert("User not found");
        navigate(-1);
        return;
      }

      const users = await User.list();
      const user = users.find(u => u.email === email);

      if (user) {
        setProfileUser(user);

        // Load completed jobs for this user
        const jobs = await Job.list();
        const userJobs = jobs.filter(j => 
          j.status === "completed" && 
          (j.created_by === email || j.assigned_freelancer?.email === email)
        );
        setCompletedJobs(userJobs);
      } else {
        alert("User not found");
        navigate(-1);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Skeleton className="h-12 w-48 mb-8" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return null;
  }

  const freelancerProfile = profileUser.freelancer_profile || {};
  const clientProfile = profileUser.client_profile || {};
  const verification = profileUser.verification || {};

  const verificationBadges = [];
  if (verification.email_verified) verificationBadges.push({ label: "Email", icon: CheckCircle, color: "text-green-600" });
  if (verification.phone_verified) verificationBadges.push({ label: "Phone", icon: CheckCircle, color: "text-blue-600" });
  if (verification.id_verified) verificationBadges.push({ label: "ID", icon: Shield, color: "text-purple-600" });
  if (verification.payment_verified) verificationBadges.push({ label: "Payment", icon: CheckCircle, color: "text-indigo-600" });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </motion.div>

        {/* Profile Header */}
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm mb-8">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row items-start gap-6">
              <Avatar className="h-32 w-32 ring-4 ring-indigo-100">
                {profileUser.profile_image_url ? (
                  <AvatarImage src={profileUser.profile_image_url} alt={profileUser.full_name} />
                ) : (
                  <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-4xl">
                    {profileUser.full_name?.charAt(0) || 'U'}
                  </AvatarFallback>
                )}
              </Avatar>

              <div className="flex-1">
                <h1 className="text-3xl font-bold text-slate-900 mb-2">
                  {profileUser.full_name}
                </h1>
                <p className="text-lg text-slate-600 mb-4">
                  {freelancerProfile.title || "Professional"}
                </p>

                {/* Verification Badges */}
                {verificationBadges.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {verificationBadges.map((badge, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        <badge.icon className={`w-3 h-3 mr-1 ${badge.color}`} />
                        {badge.label}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Location */}
                {profileUser.location && (
                  <div className="flex items-center gap-2 text-slate-600 mb-4">
                    <MapPin className="w-5 h-5" />
                    <span>{profileUser.location.city}, {profileUser.location.country}</span>
                  </div>
                )}

                {/* Bio */}
                {profileUser.bio && (
                  <p className="text-slate-700 leading-relaxed">
                    {profileUser.bio}
                  </p>
                )}
              </div>

              {/* Stats Summary */}
              <div className="flex flex-col gap-3">
                {freelancerProfile.average_rating > 0 && (
                  <Card className="border-2">
                    <CardContent className="p-4 text-center">
                      <Star className="w-8 h-8 text-amber-500 fill-amber-500 mx-auto mb-1" />
                      <p className="text-2xl font-bold text-slate-900">
                        {freelancerProfile.average_rating.toFixed(1)}
                      </p>
                      <p className="text-xs text-slate-600">Rating</p>
                    </CardContent>
                  </Card>
                )}

                {freelancerProfile.total_jobs_completed > 0 && (
                  <Card className="border-2">
                    <CardContent className="p-4 text-center">
                      <Briefcase className="w-8 h-8 text-indigo-600 mx-auto mb-1" />
                      <p className="text-2xl font-bold text-slate-900">
                        {freelancerProfile.total_jobs_completed}
                      </p>
                      <p className="text-xs text-slate-600">Jobs Done</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills */}
        {freelancerProfile.skills && freelancerProfile.skills.length > 0 && (
          <Card className="border-2 border-indigo-200 bg-white/80 backdrop-blur-sm mb-8">
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {freelancerProfile.skills.map((skill, idx) => (
                  <Badge key={idx} className="bg-indigo-100 text-indigo-700 text-sm px-4 py-2">
                    {skill.name}
                    {skill.level && (
                      <span className="ml-2 text-xs opacity-75">
                        ({skill.level})
                      </span>
                    )}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Portfolio */}
        {freelancerProfile.portfolio && freelancerProfile.portfolio.length > 0 && (
          <Card className="border-2 border-purple-200 bg-white/80 backdrop-blur-sm mb-8">
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent>
              <PortfolioGallery items={freelancerProfile.portfolio} readOnly={true} />
            </CardContent>
          </Card>
        )}

        {/* Work History */}
        {completedJobs.length > 0 && (
          <Card className="border-2 border-green-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Work History ({completedJobs.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {completedJobs.map(job => (
                <Card key={job.id} className="border-2">
                  <CardContent className="p-4">
                    <h4 className="font-bold text-slate-900 mb-2">{job.title}</h4>
                    <div className="flex items-center gap-4 text-sm text-slate-600">
                      <span className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        ${job.budget}
                      </span>
                      {job.client_review && (
                        <span className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                          {job.client_review.rating}/5
                        </span>
                      )}
                    </div>
                    {job.client_review && job.client_review.comment && (
                      <p className="text-sm text-slate-700 mt-2 italic">
                        "{job.client_review.comment}"
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}