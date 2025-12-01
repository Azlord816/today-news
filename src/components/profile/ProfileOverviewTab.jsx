import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Mail, Phone, MapPin, Calendar, Briefcase, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";
import ResumeManager from "../jobs/ResumeManager";
import { motion, AnimatePresence } from "framer-motion";

export default function ProfileOverviewTab({ user, stats, onRefresh }) {
  const [isResumeExpanded, setIsResumeExpanded] = useState(false);

  return (
    <div className="space-y-6">
      {/* Bio */}
      {user.bio && (
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>About Me</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-700 leading-relaxed">{user.bio}</p>
          </CardContent>
        </Card>
      )}

      {/* Resume & Job Seeker Profile Section - Collapsible */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
        <CardHeader className="cursor-pointer" onClick={() => setIsResumeExpanded(!isResumeExpanded)}>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Resume & Job Profile
            </CardTitle>
            <Button variant="ghost" size="sm">
              {isResumeExpanded ? (
                <ChevronUp className="w-5 h-5" />
              ) : (
                <ChevronDown className="w-5 h-5" />
              )}
            </Button>
          </div>
        </CardHeader>
        <AnimatePresence>
          {isResumeExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CardContent>
                <ResumeManager currentUser={user} onUpdate={onRefresh} />
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
      
      {/* Personal Information */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600" />
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Mail className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Email</p>
                <p className="font-semibold text-slate-900">{user.email}</p>
              </div>
            </div>
            
            {user.mobile_number && (
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <Phone className="w-5 h-5 text-slate-600" />
                <div>
                  <p className="text-xs text-slate-600">Phone</p>
                  <p className="font-semibold text-slate-900">{user.mobile_number}</p>
                </div>
              </div>
            )}
            
            {user.address && (
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <MapPin className="w-5 h-5 text-slate-600" />
                <div>
                  <p className="text-xs text-slate-600">Address</p>
                  <p className="font-semibold text-slate-900">{user.address}</p>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
              <Calendar className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Member Since</p>
                <p className="font-semibold text-slate-900">
                  {format(new Date(user.created_date), "MMMM yyyy")}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Summary */}
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            Activity Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Products", value: stats.products, show: user.user_type === 'seller' || user.role === 'admin' },
              { label: "Courses", value: stats.courses, show: user.user_type === 'seller' || user.role === 'admin' },
              { label: "Jobs", value: stats.jobs, show: user.user_type === 'seller' || user.role === 'admin' },
              { label: "Articles", value: stats.articles, show: user.user_type === 'author' || user.role === 'admin' },
              { label: "Orders", value: stats.orders, show: true },
              { label: "Total Spent", value: `$${stats.totalSpent.toFixed(0)}`, show: true }
            ].filter(item => item.show).map((item, idx) => (
              <div key={idx} className="text-center p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl">
                <p className="text-2xl font-bold text-indigo-600">{item.value}</p>
                <p className="text-sm text-slate-600 mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}