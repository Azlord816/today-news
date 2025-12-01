import React from "react";
import { motion } from "framer-motion";
import { FileSearch, Package, GraduationCap, Briefcase, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const features = [
  {
    title: "Product Details",
    description: "Beautiful product pages with image galleries, specifications, and purchase options",
    icon: Package,
    gradient: "from-pink-500 to-rose-600",
    bgGradient: "from-pink-50 to-rose-50",
    link: createPageUrl("EcommerceHub"),
    features: ["Image gallery", "Live chat", "QR payment", "Reviews & ratings"]
  },
  {
    title: "Course Details",
    description: "Comprehensive course pages with syllabus, live sessions, and enrollment",
    icon: GraduationCap,
    gradient: "from-cyan-500 to-blue-600",
    bgGradient: "from-cyan-50 to-blue-50",
    link: createPageUrl("CoursesHub"),
    features: ["Video preview", "Syllabus", "Quiz questions", "Live sessions"]
  },
  {
    title: "Job Details",
    description: "Professional job listings with AI-powered application processing",
    icon: Briefcase,
    gradient: "from-orange-500 to-amber-600",
    bgGradient: "from-orange-50 to-amber-50",
    link: createPageUrl("JobsHub"),
    features: ["AI resume analysis", "Interview scheduling", "Application tracking", "Skills matching"]
  }
];

export default function DetailViews() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg">
              <FileSearch className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Detail Views
              </h1>
              <p className="text-slate-600 mt-1">Rich, interactive detail pages for all content types</p>
            </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`border-0 shadow-xl bg-gradient-to-br ${feature.bgGradient} hover:shadow-2xl transition-all duration-300 h-full`}>
                <CardContent className="p-6">
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center shadow-lg mb-4`}>
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{feature.title}</h3>
                  <p className="text-slate-600 text-sm mb-4">{feature.description}</p>
                  
                  <div className="space-y-2 mb-6">
                    {feature.features.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${feature.gradient}`} />
                        {item}
                      </div>
                    ))}
                  </div>
                  
                  <Link to={feature.link}>
                    <button className={`w-full py-3 px-4 bg-gradient-to-r ${feature.gradient} text-white font-semibold rounded-xl hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2`}>
                      Explore
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12"
        >
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">How Detail Views Work</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">1</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Click Any Item</h3>
                <p className="text-sm text-slate-600">Click on any product, course, or job card to view full details</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">2</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Explore Content</h3>
                <p className="text-sm text-slate-600">View images, read descriptions, check specifications</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-indigo-600">3</span>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">Take Action</h3>
                <p className="text-sm text-slate-600">Purchase, enroll, apply, chat, or edit content</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}