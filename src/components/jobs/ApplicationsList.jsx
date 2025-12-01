import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  User, Mail, Calendar, CheckCircle, XCircle, Clock, 
  Star, TrendingUp, Eye, DollarSign, FileText
} from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const statusConfig = {
  pending: { 
    color: "bg-amber-100 text-amber-700", 
    icon: Clock, 
    label: "Pending Review" 
  },
  reviewing: { 
    color: "bg-blue-100 text-blue-700", 
    icon: Eye, 
    label: "Under Review" 
  },
  interview: { 
    color: "bg-purple-100 text-purple-700", 
    icon: Star, 
    label: "Interview Stage" 
  },
  accepted: { 
    color: "bg-green-100 text-green-700", 
    icon: CheckCircle, 
    label: "Accepted" 
  },
  rejected: { 
    color: "bg-red-100 text-red-700", 
    icon: XCircle, 
    label: "Rejected" 
  },
  hired: { 
    color: "bg-emerald-100 text-emerald-700", 
    icon: CheckCircle, 
    label: "Hired" 
  }
};

export default function ApplicationsList({ job, applications, onRefresh, onHireClick }) {
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  if (!applications || applications.length === 0) {
    return (
      <div className="text-center py-12">
        <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <p className="text-slate-600 font-medium mb-2">No Applications Yet</p>
        <p className="text-sm text-slate-500">
          Applications will appear here once candidates apply
        </p>
      </div>
    );
  }

  // Calculate stats
  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    aiAnalyzed: applications.filter(a => a.ai_analysis).length,
    avgScore: applications.filter(a => a.ai_analysis?.overall_score).length > 0
      ? (applications
          .filter(a => a.ai_analysis?.overall_score)
          .reduce((sum, a) => sum + a.ai_analysis.overall_score, 0) / 
          applications.filter(a => a.ai_analysis?.overall_score).length).toFixed(1)
      : 'N/A'
  };

  const sortedApplications = [...applications].sort((a, b) => {
    // Sort by AI score first (if available), then by date
    const scoreA = a.ai_analysis?.overall_score || 0;
    const scoreB = b.ai_analysis?.overall_score || 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return new Date(b.applied_date) - new Date(a.applied_date);
  });

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-2 border-blue-200 bg-blue-50">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
            <p className="text-sm text-blue-700">Total Applicants</p>
          </CardContent>
        </Card>
        <Card className="border-2 border-purple-200 bg-purple-50">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">{stats.aiAnalyzed}</p>
            <p className="text-sm text-purple-700">AI Analyzed</p>
          </CardContent>
        </Card>
        <Card className="border-2 border-green-200 bg-green-50">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-green-600">{stats.avgScore}</p>
            <p className="text-sm text-green-700">Avg Match Score</p>
          </CardContent>
        </Card>
      </div>

      {/* Applications List */}
      <div className="space-y-4">
        {sortedApplications.map((application, idx) => {
          const config = statusConfig[application.status] || statusConfig.pending;
          const StatusIcon = config.icon;
          const aiScore = application.ai_analysis?.overall_score;

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className={`border-2 hover:shadow-lg transition-all ${
                aiScore >= 80 ? 'border-green-200 bg-green-50/30' : ''
              }`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4 flex-1">
                      {/* Avatar */}
                      <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-xl">
                          {application.freelancer_name?.charAt(0) || 'U'}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-lg text-slate-900">
                            {application.freelancer_name || 'Anonymous'}
                          </h3>
                          <Badge className={config.color}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {config.label}
                          </Badge>
                          {aiScore && aiScore >= 80 && (
                            <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                              ⭐ Top Match
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                          <span className="flex items-center gap-1">
                            <Mail className="w-4 h-4" />
                            {application.freelancer_email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(application.applied_date), 'MMM d, yyyy')}
                          </span>
                        </div>

                        {/* AI Score */}
                        {aiScore && (
                          <div className="mb-3">
                            <div className="flex items-center gap-2 mb-2">
                              <TrendingUp className="w-4 h-4 text-indigo-600" />
                              <span className="text-sm font-semibold text-slate-700">
                                AI Match Score
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex-1 bg-slate-200 rounded-full h-3 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    aiScore >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
                                    aiScore >= 60 ? 'bg-gradient-to-r from-blue-500 to-cyan-600' :
                                    'bg-gradient-to-r from-amber-500 to-orange-600'
                                  }`}
                                  style={{ width: `${aiScore}%` }}
                                />
                              </div>
                              <span className={`font-bold text-lg ${
                                aiScore >= 80 ? 'text-green-600' :
                                aiScore >= 60 ? 'text-blue-600' :
                                'text-amber-600'
                              }`}>
                                {aiScore}%
                              </span>
                            </div>
                          </div>
                        )}

                        {/* AI Highlights */}
                        {application.ai_analysis?.key_strengths && (
                          <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                            <p className="text-xs font-semibold text-indigo-900 mb-2">
                              🎯 Key Strengths:
                            </p>
                            <ul className="space-y-1">
                              {application.ai_analysis.key_strengths.slice(0, 3).map((strength, idx) => (
                                <li key={idx} className="text-xs text-indigo-700 flex items-start gap-2">
                                  <span className="text-indigo-500 mt-0.5">•</span>
                                  <span>{strength}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      onClick={() => {
                        setSelectedApplication(application);
                        setShowDetailsModal(true);
                      }}
                      size="sm"
                      variant="outline"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>

                    {/* Hire Button - Only for pending/accepted applications */}
                    {(application.status === 'pending' || application.status === 'accepted') && onHireClick && (
                      <Button
                        onClick={() => onHireClick(application)}
                        size="sm"
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                      >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Hire & Pay
                      </Button>
                    )}

                    {application.status === 'hired' && (
                      <Badge className="bg-emerald-100 text-emerald-700 text-sm px-3 py-1">
                        ✅ Already Hired
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Application Details Modal */}
      {selectedApplication && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Application Details</DialogTitle>
              <DialogDescription>
                {selectedApplication.freelancer_name} • Applied {format(new Date(selectedApplication.applied_date), 'PPP')}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* AI Analysis */}
              {selectedApplication.ai_analysis && (
                <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border-2 border-indigo-200">
                  <h4 className="font-bold text-indigo-900 mb-3 flex items-center gap-2">
                    <Star className="w-5 h-5" />
                    AI Analysis
                  </h4>
                  
                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div className="p-3 bg-white rounded-lg">
                      <p className="text-xs text-slate-600 mb-1">Overall Match</p>
                      <p className="text-2xl font-bold text-indigo-600">
                        {selectedApplication.ai_analysis.overall_score}%
                      </p>
                    </div>
                    <div className="p-3 bg-white rounded-lg">
                      <p className="text-xs text-slate-600 mb-1">Experience Match</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {selectedApplication.ai_analysis.experience_match}%
                      </p>
                    </div>
                  </div>

                  {selectedApplication.ai_analysis.key_strengths && (
                    <div className="mb-4">
                      <p className="text-sm font-semibold text-indigo-900 mb-2">Key Strengths:</p>
                      <ul className="space-y-2">
                        {selectedApplication.ai_analysis.key_strengths.map((strength, idx) => (
                          <li key={idx} className="text-sm text-indigo-700 flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                            <span>{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedApplication.ai_analysis.areas_for_clarification && (
                    <div>
                      <p className="text-sm font-semibold text-amber-900 mb-2">Questions to Ask:</p>
                      <ul className="space-y-2">
                        {selectedApplication.ai_analysis.areas_for_clarification.map((area, idx) => (
                          <li key={idx} className="text-sm text-amber-700 flex items-start gap-2">
                            <span className="text-amber-500 mt-0.5">•</span>
                            <span>{area}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Interview Answers */}
              {selectedApplication.interview_answers && selectedApplication.interview_answers.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Interview Answers
                  </h4>
                  {selectedApplication.interview_answers.map((qa, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="font-semibold text-slate-900 mb-2">{qa.question}</p>
                      <p className="text-slate-700 text-sm whitespace-pre-wrap">{qa.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}