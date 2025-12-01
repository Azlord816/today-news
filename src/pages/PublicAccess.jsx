import React from "react";
import { motion } from "framer-motion";
import { Globe, Eye, Share2, Users, Lock, Unlock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const accessLevels = [
  {
    title: "Owner Access",
    icon: Lock,
    color: "from-red-500 to-rose-600",
    bgColor: "from-red-50 to-rose-50",
    permissions: [
      "Full edit and delete rights",
      "Manage applications/enrollments",
      "View private information",
      "Change status and settings"
    ]
  },
  {
    title: "Public View Access",
    icon: Eye,
    color: "from-blue-500 to-indigo-600",
    bgColor: "from-blue-50 to-indigo-50",
    permissions: [
      "View product/course/job details",
      "See public information",
      "Read descriptions and features",
      "Access live chat"
    ]
  },
  {
    title: "Authenticated User",
    icon: Users,
    color: "from-green-500 to-emerald-600",
    bgColor: "from-green-50 to-emerald-50",
    permissions: [
      "All public view permissions",
      "Make purchases/enrollments",
      "Submit applications",
      "Save favorites"
    ]
  }
];

const publicFeatures = [
  {
    icon: Globe,
    title: "Shareable Links",
    description: "Every product, course, and job has a unique URL that can be shared publicly"
  },
  {
    icon: Share2,
    title: "Social Sharing",
    description: "Share listings on social media to reach a wider audience"
  },
  {
    icon: Unlock,
    title: "No Login Required to View",
    description: "Anyone can browse and view public listings without creating an account"
  },
  {
    icon: Users,
    title: "Login for Actions",
    description: "Users need to log in only when making purchases, enrollments, or applications"
  }
];

export default function PublicAccess() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-rose-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Globe className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Public Access
              </h1>
              <p className="text-slate-600 mt-1">Share your content with the world</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Card className="border-0 shadow-2xl bg-gradient-to-br from-red-600 via-rose-600 to-pink-600 text-white overflow-hidden">
            <CardContent className="p-8 md:p-12 relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-24 -translate-x-24" />
              
              <div className="relative z-10">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Reach Global Audiences
                </h2>
                <p className="text-white/90 text-lg mb-6 max-w-2xl">
                  All published content is publicly accessible. Share your products, courses, and job listings 
                  with anyone through simple URLs. No barriers to entry - anyone can discover your content.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    Public by Default
                  </Badge>
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    SEO Friendly
                  </Badge>
                  <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-2">
                    Shareable URLs
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {accessLevels.map((level, index) => (
            <motion.div
              key={level.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`border-0 shadow-xl bg-gradient-to-br ${level.bgColor} hover:shadow-2xl transition-all duration-300 h-full`}>
                <CardContent className="p-6">
                  <div className={`w-16 h-16 bg-gradient-to-br ${level.color} rounded-2xl flex items-center justify-center shadow-lg mb-4`}>
                    <level.icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-4">{level.title}</h3>
                  
                  <div className="space-y-2">
                    {level.permissions.map((permission, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${level.color} mt-1.5 flex-shrink-0`} />
                        <span>{permission}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {publicFeatures.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
            >
              <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-rose-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 mb-2">{feature.title}</h3>
                      <p className="text-slate-600 text-sm">{feature.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">How Public Access Works</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-bold text-red-600">1</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Create & Publish</h3>
                <p className="text-sm text-slate-600">Create products, courses, or jobs and set status to "active" or "published"</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-bold text-red-600">2</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Get Shareable URL</h3>
                <p className="text-sm text-slate-600">Each item gets a unique URL that you can share anywhere</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-bold text-red-600">3</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Anyone Can View</h3>
                <p className="text-sm text-slate-600">Anyone with the link can view details, no account required</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-bold text-red-600">4</span>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Actions Require Login</h3>
                <p className="text-sm text-slate-600">Users must log in to purchase, enroll, or apply</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}