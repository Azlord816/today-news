import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, Heart, Users, Calendar } from "lucide-react";
import { format } from "date-fns";

export default function JobInsightsPanel({ job }) {
  const insights = [
    {
      label: "Views",
      value: job.view_count || 0,
      icon: Eye,
      color: "text-blue-600"
    },
    {
      label: "Likes",
      value: job.likes_count || 0,
      icon: Heart,
      color: "text-red-600"
    },
    {
      label: "Applications",
      value: (job.applications || []).length,
      icon: Users,
      color: "text-green-600"
    }
  ];

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-lg">Job Insights</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {insights.map((insight) => (
          <div key={insight.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
            <div className="flex items-center gap-2">
              <insight.icon className={`w-4 h-4 ${insight.color}`} />
              <span className="text-sm text-slate-600">{insight.label}</span>
            </div>
            <span className="text-lg font-bold text-slate-900">{insight.value}</span>
          </div>
        ))}
        
        <div className="flex items-center justify-between py-2 border-t-2 border-slate-200 pt-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <span className="text-sm text-slate-600">Posted</span>
          </div>
          <span className="text-sm font-semibold text-slate-900">
            {format(new Date(job.created_date), "MMM d, yyyy")}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}