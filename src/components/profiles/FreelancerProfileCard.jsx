import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  Star, 
  Award, 
  CheckCircle, 
  DollarSign, 
  Clock,
  MapPin,
  Briefcase,
  TrendingUp,
  Shield
} from "lucide-react";

export default function FreelancerProfileCard({ user, onViewProfile, compact = false }) {
  const profile = user?.freelancer_profile || {};
  const skills = profile.skills || [];
  const topSkills = skills.slice(0, compact ? 3 : 6);
  
  const stats = {
    rating: profile.average_rating || 0,
    jobsCompleted: profile.total_jobs_completed || 0,
    successRate: profile.success_rate || 0,
    earnings: profile.total_earnings || 0,
    responseTime: profile.response_time || "N/A"
  };

  const verificationBadges = [];
  if (user?.verification?.email_verified) verificationBadges.push({ label: "Email", icon: CheckCircle, color: "text-green-600" });
  if (user?.verification?.phone_verified) verificationBadges.push({ label: "Phone", icon: CheckCircle, color: "text-blue-600" });
  if (user?.verification?.id_verified) verificationBadges.push({ label: "ID", icon: Shield, color: "text-purple-600" });
  if (user?.verification?.payment_verified) verificationBadges.push({ label: "Payment", icon: CheckCircle, color: "text-indigo-600" });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="border-2 hover:shadow-xl transition-all duration-300">
        <CardHeader>
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 ring-4 ring-indigo-100">
              {user?.profile_image_url ? (
                <AvatarImage src={user.profile_image_url} alt={user.full_name} />
              ) : (
                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xl">
                  {user?.full_name?.charAt(0) || 'F'}
                </AvatarFallback>
              )}
            </Avatar>
            
            <div className="flex-1">
              <h3 className="font-bold text-xl text-slate-900">{user?.full_name}</h3>
              <p className="text-sm text-slate-600">{profile.title || "Freelancer"}</p>
              
              {stats.rating > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                    <span className="font-bold text-slate-900">{stats.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-sm text-slate-600">
                    ({stats.jobsCompleted} {stats.jobsCompleted === 1 ? 'job' : 'jobs'})
                  </span>
                </div>
              )}

              {user?.location && (
                <div className="flex items-center gap-1 mt-1 text-sm text-slate-600">
                  <MapPin className="w-4 h-4" />
                  <span>{user.location.city}, {user.location.country}</span>
                </div>
              )}
            </div>

            {profile.hourly_rate && (
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">
                  ${profile.hourly_rate}
                </p>
                <p className="text-sm text-slate-600">/hour</p>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Verification Badges */}
          {verificationBadges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {verificationBadges.map((badge, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  <badge.icon className={`w-3 h-3 mr-1 ${badge.color}`} />
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Bio */}
          {user?.bio && !compact && (
            <p className="text-sm text-slate-700 leading-relaxed line-clamp-3">
              {user.bio}
            </p>
          )}

          {/* Skills */}
          {topSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">TOP SKILLS</p>
              <div className="flex flex-wrap gap-2">
                {topSkills.map((skill, idx) => (
                  <Badge key={idx} className="bg-indigo-100 text-indigo-700">
                    {skill.name}
                    {skill.level && (
                      <span className="ml-1 text-xs opacity-75">
                        ({skill.level})
                      </span>
                    )}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {!compact && (
            <>
              <Separator />

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-600">Completed</p>
                    <p className="font-bold text-slate-900">{stats.jobsCompleted}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-600">Success Rate</p>
                    <p className="font-bold text-slate-900">{stats.successRate}%</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-600">Earned</p>
                    <p className="font-bold text-emerald-600">${stats.earnings.toLocaleString()}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-xs text-slate-600">Response</p>
                    <p className="font-bold text-slate-900">{stats.responseTime}</p>
                  </div>
                </div>
              </div>

              {/* Badges */}
              {profile.badges && profile.badges.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">ACHIEVEMENTS</p>
                    <div className="flex flex-wrap gap-2">
                      {profile.badges.map((badge, idx) => (
                        <Badge key={idx} className="bg-amber-100 text-amber-700">
                          <Award className="w-3 h-3 mr-1" />
                          {badge}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* View Profile Button */}
          {onViewProfile && (
            <Button 
              onClick={() => onViewProfile(user)}
              className="w-full"
              variant="outline"
            >
              View Full Profile
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}