import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Briefcase, 
  Send, 
  CheckCircle, 
  Clock, 
  Star, 
  DollarSign,
  TrendingUp,
  Users,
  FileText,
  Award,
  Calendar
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

export default function JobsDashboard({ user, jobs, applications }) {
  // Filter jobs by status
  const myPostedJobs = jobs.filter(j => j.created_by === user.email);
  const myApplications = jobs.filter(j => 
    j.applications?.some(app => app.freelancer_email === user.email)
  ).map(j => ({
    ...j,
    myApplication: j.applications.find(app => app.freelancer_email === user.email)
  }));

  const activeJobs = myPostedJobs.filter(j => j.status === "open");
  const inProgressJobs = myPostedJobs.filter(j => j.status === "in_progress");
  const completedJobs = myPostedJobs.filter(j => j.status === "completed");

  const pendingApplications = myApplications.filter(j => j.myApplication.status === "pending");
  const acceptedApplications = myApplications.filter(j => j.myApplication.status === "accepted");
  const activeContracts = myApplications.filter(j => j.status === "in_progress" && j.assigned_freelancer?.email === user.email);

  const clientProfile = user.client_profile || {};
  const freelancerProfile = user.freelancer_profile || {};

  const stats = {
    // Client stats
    totalPosted: myPostedJobs.length,
    activePostings: activeJobs.length,
    inProgress: inProgressJobs.length,
    completed: completedJobs.length,
    totalSpent: clientProfile.total_spent || 0,
    avgClientRating: clientProfile.average_rating || 0,
    
    // Freelancer stats
    totalApplications: myApplications.length,
    pendingApps: pendingApplications.length,
    acceptedApps: acceptedApplications.length,
    activeContracts: activeContracts.length,
    totalEarnings: freelancerProfile.total_earnings || 0,
    avgFreelancerRating: freelancerProfile.average_rating || 0
  };

  const hasClientActivity = stats.totalPosted > 0;
  const hasFreelancerActivity = stats.totalApplications > 0;

  if (!hasClientActivity && !hasFreelancerActivity) {
    return (
      <Card className="border-2 border-slate-200">
        <CardContent className="p-12 text-center">
          <Briefcase className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-900 mb-2">No Job Activity Yet</h3>
          <p className="text-slate-600 mb-6">Start posting jobs or applying to opportunities</p>
          <div className="flex gap-3 justify-center">
            <Link to={createPageUrl("PostJob")}>
              <Button className="bg-gradient-to-r from-orange-600 to-amber-600">
                Post a Job
              </Button>
            </Link>
            <Link to={createPageUrl("JobsHub")}>
              <Button variant="outline">
                Browse Jobs
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-orange-200 bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-orange-600" />
          Jobs Dashboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={hasClientActivity ? "client" : "freelancer"}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="client" disabled={!hasClientActivity}>
              As Client ({stats.totalPosted})
            </TabsTrigger>
            <TabsTrigger value="freelancer" disabled={!hasFreelancerActivity}>
              As Freelancer ({stats.totalApplications})
            </TabsTrigger>
          </TabsList>

          {/* CLIENT VIEW */}
          <TabsContent value="client" className="space-y-6">
            {/* Client Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-2 border-blue-200 bg-blue-50">
                <CardContent className="p-4 text-center">
                  <FileText className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.totalPosted}</p>
                  <p className="text-xs text-slate-600">Posted</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-green-200 bg-green-50">
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.activePostings}</p>
                  <p className="text-xs text-slate-600">Active</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-amber-200 bg-amber-50">
                <CardContent className="p-4 text-center">
                  <Clock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.inProgress}</p>
                  <p className="text-xs text-slate-600">In Progress</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-purple-200 bg-purple-50">
                <CardContent className="p-4 text-center">
                  <CheckCircle className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.completed}</p>
                  <p className="text-xs text-slate-600">Completed</p>
                </CardContent>
              </Card>
            </div>

            {/* Performance Metrics */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Total Spent</span>
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                  </div>
                  <p className="text-3xl font-bold text-emerald-600">
                    ${stats.totalSpent.toLocaleString()}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Client Rating</span>
                    <Star className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold text-slate-900">
                      {stats.avgClientRating > 0 ? stats.avgClientRating.toFixed(1) : "N/A"}
                    </p>
                    {stats.avgClientRating > 0 && (
                      <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Posted Jobs List */}
            <div>
              <h4 className="font-bold text-slate-900 mb-4">Your Posted Jobs</h4>
              <div className="space-y-3">
                {myPostedJobs.slice(0, 5).map(job => (
                  <Link key={job.id} to={createPageUrl("JobDetail") + "?id=" + job.id}>
                    <Card className="border-2 hover:shadow-lg transition-all cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h5 className="font-bold text-slate-900 mb-1">{job.title}</h5>
                            <div className="flex items-center gap-3 text-sm text-slate-600">
                              <span className="flex items-center gap-1">
                                <Users className="w-4 h-4" />
                                {job.applications?.length || 0} applications
                              </span>
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                ${job.budget}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {format(new Date(job.created_date), 'MMM d')}
                              </span>
                            </div>
                          </div>
                          <Badge className={
                            job.status === "open" ? "bg-green-100 text-green-700" :
                            job.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                            job.status === "completed" ? "bg-purple-100 text-purple-700" :
                            "bg-gray-100 text-gray-700"
                          }>
                            {job.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* FREELANCER VIEW */}
          <TabsContent value="freelancer" className="space-y-6">
            {/* Freelancer Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-2 border-indigo-200 bg-indigo-50">
                <CardContent className="p-4 text-center">
                  <Send className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.totalApplications}</p>
                  <p className="text-xs text-slate-600">Applied</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-amber-200 bg-amber-50">
                <CardContent className="p-4 text-center">
                  <Clock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.pendingApps}</p>
                  <p className="text-xs text-slate-600">Pending</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-green-200 bg-green-50">
                <CardContent className="p-4 text-center">
                  <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.acceptedApps}</p>
                  <p className="text-xs text-slate-600">Accepted</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-purple-200 bg-purple-50">
                <CardContent className="p-4 text-center">
                  <Briefcase className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-slate-900">{stats.activeContracts}</p>
                  <p className="text-xs text-slate-600">Active</p>
                </CardContent>
              </Card>
            </div>

            {/* Performance Metrics */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Total Earnings</span>
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                  </div>
                  <p className="text-3xl font-bold text-emerald-600">
                    ${stats.totalEarnings.toLocaleString()}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Freelancer Rating</span>
                    <Star className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold text-slate-900">
                      {stats.avgFreelancerRating > 0 ? stats.avgFreelancerRating.toFixed(1) : "N/A"}
                    </p>
                    {stats.avgFreelancerRating > 0 && (
                      <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Applications List */}
            <div>
              <h4 className="font-bold text-slate-900 mb-4">Your Applications</h4>
              <div className="space-y-3">
                {myApplications.slice(0, 5).map(job => (
                  <Link key={job.id} to={createPageUrl("JobDetail") + "?id=" + job.id}>
                    <Card className="border-2 hover:shadow-lg transition-all cursor-pointer">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h5 className="font-bold text-slate-900 mb-1">{job.title}</h5>
                            <div className="flex items-center gap-3 text-sm text-slate-600">
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                Your bid: ${job.myApplication.proposed_budget}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {format(new Date(job.myApplication.applied_date), 'MMM d')}
                              </span>
                            </div>
                          </div>
                          <Badge className={
                            job.myApplication.status === "pending" ? "bg-amber-100 text-amber-700" :
                            job.myApplication.status === "shortlisted" ? "bg-blue-100 text-blue-700" :
                            job.myApplication.status === "accepted" ? "bg-green-100 text-green-700" :
                            job.myApplication.status === "rejected" ? "bg-red-100 text-red-700" :
                            "bg-gray-100 text-gray-700"
                          }>
                            {job.myApplication.status}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}