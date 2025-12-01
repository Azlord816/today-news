import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Briefcase, CheckCircle, Users, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const statCards = [
  {
    title: "Total Jobs",
    key: "totalJobs",
    icon: Briefcase,
    gradient: "from-indigo-500 to-purple-600",
    bgGradient: "from-indigo-50 to-purple-50"
  },
  {
    title: "Active",
    key: "activeJobs",
    icon: CheckCircle,
    gradient: "from-emerald-500 to-teal-600",
    bgGradient: "from-emerald-50 to-teal-50"
  },
  {
    title: "Total Applications",
    key: "totalApplications",
    icon: Users,
    gradient: "from-blue-500 to-cyan-600",
    bgGradient: "from-blue-50 to-cyan-50"
  },
  {
    title: "Total Budget",
    key: "totalBudget",
    icon: DollarSign,
    gradient: "from-amber-500 to-orange-600",
    bgGradient: "from-amber-50 to-orange-50",
    prefix: "$",
    decimals: 2
  }
];

export default function JobStats({ stats }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className={`relative overflow-hidden border-0 shadow-lg bg-gradient-to-br ${stat.bgGradient} p-6 hover:shadow-xl transition-all duration-300`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">{stat.title}</p>
                <h3 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  {stat.prefix || ""}
                  {stat.decimals && typeof stats[stat.key] === 'number'
                    ? stats[stat.key].toFixed(stat.decimals)
                    : (stats[stat.key] || 0)}
                </h3>
              </div>
              <div className={`w-12 h-12 bg-gradient-to-br ${stat.gradient} rounded-2xl flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <div className={`h-1 bg-gradient-to-r ${stat.gradient} rounded-full w-16`} />
          </Card>
        </motion.div>
      ))}
    </div>
  );
}