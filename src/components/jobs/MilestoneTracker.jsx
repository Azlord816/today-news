import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  DollarSign, 
  Plus, 
  CheckCircle, 
  Clock, 
  Upload,
  AlertCircle,
  Calendar,
  Loader2
} from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS = {
  unfunded: "bg-gray-100 text-gray-700",
  funded: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  submitted: "bg-purple-100 text-purple-700",
  changes_requested: "bg-red-100 text-red-700",
  approved: "bg-green-100 text-green-700",
  released: "bg-emerald-100 text-emerald-700"
};

export default function MilestoneTracker({ 
  milestones = [], 
  onAddMilestone, 
  onUpdateMilestone,
  isOwner,
  totalBudget 
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMilestone, setNewMilestone] = useState({
    title: "",
    description: "",
    amount: "",
    due_date: ""
  });

  const totalMilestoneAmount = milestones.reduce((sum, m) => sum + (m.amount || 0), 0);
  const completedAmount = milestones
    .filter(m => m.status === "released")
    .reduce((sum, m) => sum + (m.amount || 0), 0);
  const progress = totalBudget > 0 ? (completedAmount / totalBudget) * 100 : 0;

  const handleAddMilestone = () => {
    if (!newMilestone.title || !newMilestone.amount || !newMilestone.due_date) {
      alert("Please fill all required fields");
      return;
    }

    const milestone = {
      milestone_id: Date.now().toString(),
      title: newMilestone.title,
      description: newMilestone.description,
      amount: parseFloat(newMilestone.amount),
      due_date: newMilestone.due_date,
      status: "unfunded"
    };

    onAddMilestone(milestone);
    setNewMilestone({ title: "", description: "", amount: "", due_date: "" });
    setShowAddForm(false);
  };

  const handleFundMilestone = (milestoneId) => {
    if (confirm("Mark this milestone as funded? (In real app, this would process payment)")) {
      onUpdateMilestone(milestoneId, { 
        status: "funded",
        funded_date: new Date().toISOString()
      });
    }
  };

  const handleSubmitWork = (milestoneId) => {
    onUpdateMilestone(milestoneId, { 
      status: "submitted",
      submitted_date: new Date().toISOString()
    });
  };

  const handleApprove = (milestoneId) => {
    if (confirm("Approve this milestone and release payment?")) {
      onUpdateMilestone(milestoneId, { 
        status: "released",
        approved_date: new Date().toISOString()
      });
    }
  };

  const handleRequestChanges = (milestoneId) => {
    const feedback = prompt("What changes are needed?");
    if (feedback) {
      onUpdateMilestone(milestoneId, { 
        status: "changes_requested",
        client_feedback: feedback
      });
    }
  };

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Project Milestones</CardTitle>
            <p className="text-sm text-slate-600 mt-1">
              Track progress and payments
            </p>
          </div>
          {isOwner && (
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              variant="outline"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Milestone
            </Button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Overall Progress</span>
            <span className="font-semibold text-slate-900">
              ${completedAmount.toLocaleString()} / ${totalBudget.toLocaleString()}
            </span>
          </div>
          <Progress value={progress} className="h-3" />
          <p className="text-xs text-slate-500">
            {milestones.filter(m => m.status === "released").length} of {milestones.length} milestones completed
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Add Milestone Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="bg-slate-50 border-2">
                <CardContent className="p-4 space-y-3">
                  <div className="space-y-2">
                    <Label>Milestone Title *</Label>
                    <Input
                      value={newMilestone.title}
                      onChange={(e) => setNewMilestone({...newMilestone, title: e.target.value})}
                      placeholder="e.g., Initial Design Mockups"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={newMilestone.description}
                      onChange={(e) => setNewMilestone({...newMilestone, description: e.target.value})}
                      placeholder="What deliverables are expected?"
                      className="min-h-20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Amount (USD) *</Label>
                      <Input
                        type="number"
                        value={newMilestone.amount}
                        onChange={(e) => setNewMilestone({...newMilestone, amount: e.target.value})}
                        placeholder="0.00"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Due Date *</Label>
                      <Input
                        type="date"
                        value={newMilestone.due_date}
                        onChange={(e) => setNewMilestone({...newMilestone, due_date: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleAddMilestone} className="flex-1">
                      Create Milestone
                    </Button>
                    <Button onClick={() => setShowAddForm(false)} variant="outline">
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Milestone List */}
        {milestones.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600">No milestones created yet</p>
            {isOwner && (
              <p className="text-sm text-slate-500 mt-1">
                Break down the project into milestones for better tracking
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {milestones.map((milestone, index) => (
              <Card key={milestone.milestone_id} className="border-2">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-slate-500">#{index + 1}</span>
                        <h4 className="font-bold text-slate-900">{milestone.title}</h4>
                      </div>
                      {milestone.description && (
                        <p className="text-sm text-slate-600 mt-1">{milestone.description}</p>
                      )}
                    </div>
                    <Badge className={STATUS_COLORS[milestone.status] || "bg-gray-100 text-gray-700"}>
                      {milestone.status.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-3 pb-3 border-b">
                    <div>
                      <p className="text-xs text-slate-600">Amount</p>
                      <p className="text-lg font-bold text-green-600">
                        ${milestone.amount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Due Date</p>
                      <p className="text-sm font-semibold text-slate-900 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(milestone.due_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>

                  {/* Actions based on status */}
                  <div className="space-y-2">
                    {milestone.status === "unfunded" && isOwner && (
                      <Button
                        onClick={() => handleFundMilestone(milestone.milestone_id)}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600"
                        size="sm"
                      >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Fund Milestone (Escrow)
                      </Button>
                    )}

                    {(milestone.status === "funded" || milestone.status === "in_progress") && !isOwner && (
                      <Button
                        onClick={() => handleSubmitWork(milestone.milestone_id)}
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
                        size="sm"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Submit Work
                      </Button>
                    )}

                    {milestone.status === "submitted" && isOwner && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleApprove(milestone.milestone_id)}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          size="sm"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => handleRequestChanges(milestone.milestone_id)}
                          variant="outline"
                          size="sm"
                        >
                          Request Changes
                        </Button>
                      </div>
                    )}

                    {milestone.status === "changes_requested" && (
                      <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                        <p className="text-sm font-semibold text-red-900">Changes Requested</p>
                        <p className="text-xs text-red-700 mt-1">{milestone.client_feedback}</p>
                      </div>
                    )}

                    {milestone.status === "released" && (
                      <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-sm font-semibold text-green-900 flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Payment Released
                        </p>
                        <p className="text-xs text-green-700 mt-1">
                          Approved on {format(new Date(milestone.approved_date), 'PPP')}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Budget Summary */}
        {milestones.length > 0 && (
          <div className="pt-4 border-t space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Total Milestones:</span>
              <span className="font-semibold">${totalMilestoneAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Project Budget:</span>
              <span className="font-semibold">${totalBudget.toLocaleString()}</span>
            </div>
            {totalMilestoneAmount !== totalBudget && (
              <p className="text-xs text-amber-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Milestones don't add up to project budget
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}