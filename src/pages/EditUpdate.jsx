import React from "react";
import { motion } from "framer-motion";
import { Edit, Package, GraduationCap, Briefcase, Sparkles, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const editableItems = [
  {
    title: "Edit Products",
    description: "Update product details, pricing, images, and AI-generated content",
    icon: Package,
    gradient: "from-pink-500 to-rose-600",
    bgGradient: "from-pink-50 to-rose-50",
    link: createPageUrl("EcommerceHub"),
    features: [
      "Update product information",
      "Change pricing and stock",
      "Manage product images",
      "Regenerate AI content"
    ]
  },
  {
    title: "Edit Courses",
    description: "Modify course content, syllabus, schedule, and quiz questions",
    icon: GraduationCap,
    gradient: "from-cyan-500 to-blue-600",
    bgGradient: "from-cyan-50 to-blue-50",
    link: createPageUrl("CoursesHub"),
    features: [
      "Update course details",
      "Modify syllabus",
      "Reschedule live sessions",
      "Edit quiz questions"
    ]
  },
  {
    title: "Edit Jobs",
    description: "Update job listings, requirements, and manage applications",
    icon: Briefcase,
    gradient: "from-orange-500 to-amber-600",
    bgGradient: "from-orange-50 to-amber-50",
    link: createPageUrl("JobsHub"),
    features: [
      "Update job details",
      "Modify requirements",
      "Review applications",
      "Schedule interviews"
    ]
  }
];

export default function EditUpdate() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-yellow-50 to-orange-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Edit className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Edit & Update
              </h1>
              <p className="text-slate-600 mt-1">Manage and update all your content with ease</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-yellow-500 via-orange-500 to-red-500 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="w-8 h-8" />
                  <h2 className="text-3xl md:text-4xl font-bold">
                    Full Content Control
                  </h2>
                </div>
                <p className="text-white/90 text-lg max-w-2xl">
                  As a content owner, you have complete control to edit, update, or delete your listings. 
                  Update details, regenerate AI content, or manage applications - all in one place.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {editableItems.map((item, index) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`border-0 shadow-xl bg-gradient-to-br ${item.bgGradient} hover:shadow-2xl transition-all duration-300 h-full`}>
                <CardContent className="p-6">
                  <div className={`w-16 h-16 bg-gradient-to-br ${item.gradient} rounded-2xl flex items-center justify-center shadow-lg mb-4`}>
                    <item.icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-slate-600 text-sm mb-4">{item.description}</p>
                  
                  <div className="space-y-2 mb-6">
                    {item.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                        <Save className="w-4 h-4 text-emerald-600" />
                        {feature}
                      </div>
                    ))}
                  </div>
                  
                  <Link to={item.link}>
                    <button className={`w-full py-3 px-4 bg-gradient-to-r ${item.gradient} text-white font-semibold rounded-xl hover:shadow-lg transition-all duration-300`}>
                      Manage Content
                    </button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">How to Edit Your Content</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-xl font-bold text-orange-600">1</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Go to Your Hub</h3>
              <p className="text-sm text-slate-600">Navigate to E-commerce, Courses, or Jobs hub to see your listings</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-xl font-bold text-orange-600">2</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Click Edit Button</h3>
              <p className="text-sm text-slate-600">Click the Edit button on any item you own</p>
            </div>
            <div>
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-xl font-bold text-orange-600">3</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Save Changes</h3>
              <p className="text-sm text-slate-600">Update any information and save your changes instantly</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}