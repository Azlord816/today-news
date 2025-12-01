import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CheckCircle, Clock, TrendingUp } from "lucide-react";

export default function AIResumeAnalysisDashboard({ applications = [] }) {
  const totalApplications = applications.length;
  const analyzedApplications = applications.filter(app => app.ai_analysis).length;
  const pendingAnalysis = totalApplications - analyzedApplications;
  
  const avgScore = analyzedApplications > 0
    ? applications
        .filter(app => app.ai_analysis?.overall_score)
        .reduce((sum, app) => sum + app.ai_analysis.overall_score, 0) / analyzedApplications
    : 0;

  const stats = [
    {
      label: "Applications",
      value: totalApplications,
      icon: Users,
      gradient: "from-indigo-500 to-purple-600",
      bgGradient: "from-indigo-50 to-purple-50"
    },
    {
      label: "Analyzed",
      value: analyzedApplications,
      percentage: totalApplications > 0 ? Math.round((analyzedApplications / totalApplications) * 100) : 0,
      icon: CheckCircle,
      gradient: "from-green-500 to-emerald-600",
      bgGradient: "from-green-50 to-emerald-50"
    },
    {
      label: "Pending Analysis",
      value: pendingAnalysis,
      icon: Clock,
      gradient: "from-amber-500 to-orange-600",
      bgGradient: "from-amber-50 to-orange-50"
    },
    {
      label: "Avg AI Score",
      value: `${Math.round(avgScore)}%`,
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-600",
      bgGradient: "from-blue-50 to-cyan-50"
    }
  ];

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-indigo-600" />
          AI Resume Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className={`border-0 shadow-lg bg-gradient-to-br ${stat.bgGradient} relative overflow-hidden`}>
                <CardContent className="p-4 text-center">
                  <div className={`w-12 h-12 bg-gradient-to-br ${stat.gradient} rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                  <p className="text-3xl font-bold text-slate-900 mb-1">
                    {stat.value}
                  </p>
                  <p className="text-xs text-slate-600 font-medium">{stat.label}</p>
                  {stat.percentage !== undefined && (
                    <div className="mt-2">
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full bg-gradient-to-r ${stat.gradient}`}
                          style={{ width: `${stat.percentage}%` }}
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}