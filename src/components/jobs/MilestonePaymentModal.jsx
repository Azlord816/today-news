import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, DollarSign, AlertCircle } from "lucide-react";

export default function MilestonePaymentModal({ 
  isOpen, 
  onClose, 
  job, 
  applicant, 
  onConfirm 
}) {
  const [milestones, setMilestones] = useState([
    {
      title: "",
      description: "",
      amount_cents: 0,
      percentage: 0
    }
  ]);

  const totalBudgetCents = Math.round((job.budget || 0) * 100);

  const addMilestone = () => {
    setMilestones([
      ...milestones,
      {
        title: "",
        description: "",
        amount_cents: 0,
        percentage: 0
      }
    ]);
  };

  const removeMilestone = (index) => {
    if (milestones.length === 1) return;
    setMilestones(milestones.filter((_, idx) => idx !== index));
  };

  const updateMilestone = (index, field, value) => {
    const updated = [...milestones];
    
    if (field === 'percentage') {
      const percentage = parseFloat(value) || 0;
      updated[index].percentage = percentage;
      updated[index].amount_cents = Math.round((totalBudgetCents * percentage) / 100);
    } else if (field === 'amount_cents') {
      const amount = parseFloat(value) || 0;
      updated[index].amount_cents = Math.round(amount * 100);
      updated[index].percentage = totalBudgetCents > 0 ? 
        ((Math.round(amount * 100) / totalBudgetCents) * 100).toFixed(1) : 0;
    } else {
      updated[index][field] = value;
    }
    
    setMilestones(updated);
  };

  const getTotalPercentage = () => {
    return milestones.reduce((sum, m) => sum + parseFloat(m.percentage || 0), 0);
  };

  const getTotalAmount = () => {
    return milestones.reduce((sum, m) => sum + (m.amount_cents || 0), 0);
  };

  const isValid = () => {
    // Check if all milestones have title and amount
    const allFilled = milestones.every(m => 
      m.title.trim() && m.amount_cents > 0
    );
    
    // Check if total equals 100% (within 0.5% tolerance)
    const totalPct = getTotalPercentage();
    const validTotal = Math.abs(totalPct - 100) < 0.5;
    
    return allFilled && validTotal;
  };

  const handleConfirm = () => {
    if (!isValid()) return;

    // Add id and status to each milestone
    const milestonesWithMetadata = milestones.map((m, idx) => ({
      ...m,
      id: `milestone-${Date.now()}-${idx}`,
      status: 'pending'
    }));

    onConfirm(milestonesWithMetadata);
  };

  const totalPct = getTotalPercentage();
  const totalAmount = getTotalAmount();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Set Up Payment Milestones</DialogTitle>
          <DialogDescription>
            Break down the job payment into milestones. Funds will be released as each milestone is completed.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6">
          {/* Job & Applicant Info */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-2 border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <p className="text-xs text-blue-700 mb-1">Job Budget</p>
                <p className="text-2xl font-bold text-blue-600">
                  ${(totalBudgetCents / 100).toFixed(2)}
                </p>
                <p className="text-xs text-blue-600 mt-1">{job.currency || 'USD'}</p>
              </CardContent>
            </Card>
            <Card className="border-2 border-purple-200 bg-purple-50">
              <CardContent className="p-4">
                <p className="text-xs text-purple-700 mb-1">Hiring</p>
                <p className="text-lg font-bold text-purple-600">
                  {applicant.freelancer_name}
                </p>
                <p className="text-xs text-purple-600 mt-1">{applicant.freelancer_email}</p>
              </CardContent>
            </Card>
          </div>

          {/* Milestones */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Payment Milestones</h3>
              <Button onClick={addMilestone} size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Add Milestone
              </Button>
            </div>

            {milestones.map((milestone, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative"
              >
                <Card className="border-2">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-semibold text-slate-900">
                        Milestone {idx + 1}
                      </h4>
                      {milestones.length > 1 && (
                        <Button
                          onClick={() => removeMilestone(idx)}
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Label>Title *</Label>
                        <Input
                          value={milestone.title}
                          onChange={(e) => updateMilestone(idx, 'title', e.target.value)}
                          placeholder="e.g., Design Mockups"
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label>Description</Label>
                        <Textarea
                          value={milestone.description}
                          onChange={(e) => updateMilestone(idx, 'description', e.target.value)}
                          placeholder="What should be delivered for this milestone?"
                          rows={2}
                          className="mt-1"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Percentage *</Label>
                          <div className="relative mt-1">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              value={milestone.percentage || ''}
                              onChange={(e) => updateMilestone(idx, 'percentage', e.target.value)}
                              placeholder="0"
                              className="pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
                              %
                            </span>
                          </div>
                        </div>
                        <div>
                          <Label>Amount *</Label>
                          <div className="relative mt-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                              $
                            </span>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={milestone.amount_cents > 0 ? (milestone.amount_cents / 100).toFixed(2) : ''}
                              onChange={(e) => updateMilestone(idx, 'amount_cents', e.target.value)}
                              placeholder="0.00"
                              className="pl-8"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Total Summary */}
          <Card className={`border-2 ${
            Math.abs(totalPct - 100) < 0.5 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
          }`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-900">Total</span>
                <div className="text-right">
                  <p className="text-2xl font-bold text-slate-900">
                    ${(totalAmount / 100).toFixed(2)}
                  </p>
                  <p className={`text-sm font-semibold ${
                    Math.abs(totalPct - 100) < 0.5 ? 'text-green-600' : 'text-amber-600'
                  }`}>
                    {totalPct.toFixed(1)}% of budget
                  </p>
                </div>
              </div>

              {Math.abs(totalPct - 100) >= 0.5 && (
                <div className="flex items-start gap-2 p-3 bg-amber-100 rounded-lg mt-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-amber-900">
                      Total must equal 100%
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      {totalPct < 100 
                        ? `Add ${(100 - totalPct).toFixed(1)}% more` 
                        : `Reduce by ${(totalPct - 100).toFixed(1)}%`}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Info Box */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-900">
              💡 <strong>How it works:</strong> Payment is held in escrow and released to the freelancer 
              as each milestone is approved. You'll review deliverables before releasing funds.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!isValid()}
            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
          >
            <DollarSign className="w-4 h-4 mr-2" />
            Proceed to Payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}