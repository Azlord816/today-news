import React from "react";
import { motion } from "framer-motion";
import { FileText, BookOpen, Heart, Clock, Package, GraduationCap, Briefcase, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function StatsOverview({ stats, isLoading }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="border-0 shadow-xl">
            <CardContent className="p-6">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Calculate total reading time from articles
  const totalReadingTime = stats.totalArticles > 0 ? Math.round(stats.totalArticles * 5) : 0;

  const statCards = [
    {
      title: "Total Articles",
      value: stats.totalArticles || 0,
      icon: FileText,
      color: "from-blue-500 to-indigo-600",
      bgColor: "from-blue-50 to-indigo-50"
    },
    {
      title: "Articles Read",
      value: stats.readCount || 0,
      icon: BookOpen,
      color: "from-emerald-500 to-teal-600",
      bgColor: "from-emerald-50 to-teal-50"
    },
    {
      title: "Favorites",
      value: stats.favoriteCount || 0,
      icon: Heart,
      color: "from-pink-500 to-rose-600",
      bgColor: "from-pink-50 to-rose-50"
    },
    {
      title: "Reading Time",
      value: totalReadingTime,
      unit: "min",
      icon: Clock,
      color: "from-purple-500 to-fuchsia-600",
      bgColor: "from-purple-50 to-fuchsia-50"
    },
    {
      title: "Products",
      value: stats.totalProducts || 0,
      icon: Package,
      color: "from-amber-500 to-orange-600",
      bgColor: "from-amber-50 to-orange-50"
    },
    {
      title: "Courses",
      value: stats.totalCourses || 0,
      icon: GraduationCap,
      color: "from-cyan-500 to-blue-600",
      bgColor: "from-cyan-50 to-blue-50"
    },
    {
      title: "Jobs",
      value: stats.totalJobs || 0,
      icon: Briefcase,
      color: "from-green-500 to-emerald-600",
      bgColor: "from-green-50 to-emerald-50"
    },
    {
      title: "Total Items",
      value: (stats.totalArticles || 0) + (stats.totalProducts || 0) + (stats.totalCourses || 0) + (stats.totalJobs || 0),
      icon: TrendingUp,
      color: "from-violet-500 to-purple-600",
      bgColor: "from-violet-50 to-purple-50"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className={`border-0 shadow-xl bg-gradient-to-br ${stat.bgColor} hover:shadow-2xl transition-all duration-300 overflow-hidden relative`}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-14 h-14 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center shadow-lg`}>
                  <stat.icon className="w-7 h-7 text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900">
                  {stat.value}
                  {stat.unit && <span className="text-lg ml-1 text-slate-600">{stat.unit}</span>}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}