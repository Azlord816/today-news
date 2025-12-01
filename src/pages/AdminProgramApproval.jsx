
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import {
  Shield, CheckCircle, XCircle, Clock, AlertTriangle,
  Eye, DollarSign, TrendingUp, Package, Store
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AdminProgramApproval() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState(null); // 'approve' or 'reject'
  const [reviewNote, setReviewNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Admin access required",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const allPrograms = await base44.entities.AffiliateProgram.list();
      setPrograms(allPrograms);

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load programs",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleReviewClick = (program, action) => {
    setSelectedProgram(program);
    setReviewAction(action);
    setShowReviewModal(true);
  };

  // Helper function to generate affiliate links
  const generateAffiliateLinks = async (application, program) => {
    try {
      // Fetch items in the program
      const [allProducts, allCourses, allJobs] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      // Combine and filter items that belong to this program
      const itemsInProgram = [
        ...allProducts.filter(p => (p.affiliate_program_ids || []).includes(program.id)),
        ...allCourses.filter(c => (c.affiliate_program_ids || []).includes(program.id)),
        ...allJobs.filter(j => (j.affiliate_program_ids || []).includes(program.id))
      ];

      for (const item of itemsInProgram) {
        const affiliateEmailPrefix = application.affiliate_email.split('@')[0];
        const itemIdShort = item.id ? String(item.id).substring(0, 6) : '';
        const code = `${affiliateEmailPrefix}-${itemIdShort}`.toUpperCase();

        let detailUrl = '';
        let itemType = '';

        // Determine item type and construct detail URL
        // Order matters for accurate identification if items share property names
        if (allProducts.some(p => p.id === item.id)) {
          detailUrl = createPageUrl("ProductDetail") + "?id=" + item.id;
          itemType = 'product';
        } else if (allCourses.some(c => c.id === item.id)) {
          detailUrl = createPageUrl("CourseDetail") + "?id=" + item.id;
          itemType = 'course';
        } else if (allJobs.some(j => j.id === item.id)) {
          detailUrl = createPageUrl("JobDetail") + "?id=" + item.id;
          itemType = 'job';
        }

        if (detailUrl) {
          const trackingUrl = `${window.location.origin}${detailUrl}&ref=${code}`;

          await base44.entities.AffiliateLink.create({
            program_id: program.id,
            affiliate_account_id: application.affiliate_account_id,
            affiliate_email: application.affiliate_email,
            item_id: item.id,
            item_type: itemType,
            code: code,
            landing_url: detailUrl,
            full_tracking_url: trackingUrl,
            link_type: 'standard',
            active: true
          });
        }
      }
    } catch (error) {
      console.error("Error generating affiliate links:", error);
      throw error;
    }
  };


  const handleReviewSubmit = async () => {
    if (!selectedProgram) return;

    if (reviewAction === 'reject' && !reviewNote.trim()) {
      toast({
        title: "Required",
        description: "Please provide a rejection reason",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      const updates = {
        status: reviewAction === 'approve' ? 'active' : 'rejected',
        approved_by: currentUser.email,
        approved_at: reviewAction === 'approve' ? new Date().toISOString() : null, // Only set approved_at if approved
        admin_note: reviewNote || null,
        rejection_reason: reviewAction === 'reject' ? reviewNote : null
      };

      await base44.entities.AffiliateProgram.update(selectedProgram.id, updates);

      // CRITICAL FIX: When program is approved, auto-approve ALL pending applications and generate links
      if (reviewAction === 'approve') {
        const allApplications = await base44.entities.AffiliateApplication.list();
        const programApplications = allApplications.filter(
          app => app.program_id === selectedProgram.id &&
                 (app.status === 'pending_admin' || app.status === 'seller_approved')
        );

        // Auto-approve all applications
        for (const app of programApplications) {
          await base44.entities.AffiliateApplication.update(app.id, {
            status: 'approved',
            admin_reviewed_by: currentUser.email,
            admin_reviewed_at: new Date().toISOString()
          });

          // Generate links for this affiliate
          await generateAffiliateLinks(app, selectedProgram);

          // Send approval notification
          base44.integrations.Core.SendEmail({
            from_name: "TodayNews Affiliate Program",
            to: app.affiliate_email,
            subject: `🎉 You're Approved! - ${selectedProgram.name}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #10b981;">🎉 Congratulations!</h2>
                <p>Your affiliate application for "${selectedProgram.name}" has been fully approved!</p>
                <div style="background: #d1fae5; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <p><strong>Commission Rate:</strong> ${app.custom_commission_rate || selectedProgram.commission_rate_percent}%</p>
                  <p><strong>Next Step:</strong> Your affiliate links have been generated! Check your Affiliate Dashboard to start promoting.</p>
                </div>
                <p>Get started: <a href="${window.location.origin}${createPageUrl("AffiliateHub")}" style="color: #10b981;">Affiliate Hub</a></p>
              </div>
            `
          }).catch(err => console.log("Email failed (non-critical):", err));
        }

        // Update program's active affiliate count
        await base44.entities.AffiliateProgram.update(selectedProgram.id, {
          active_affiliates_count: programApplications.length
        });

        // CRITICAL FIX: Update ALL items in the program with affiliate_approved = true
        const [allProducts, allCourses, allJobs] = await Promise.all([
          base44.entities.Product.list(),
          base44.entities.Course.list(),
          base44.entities.Job.list()
        ]);

        const itemsInProgram = [
          ...allProducts.filter(p => (p.affiliate_program_ids || []).includes(selectedProgram.id)),
          ...allCourses.filter(c => (c.affiliate_program_ids || []).includes(selectedProgram.id)),
          ...allJobs.filter(j => (j.affiliate_program_ids || []).includes(selectedProgram.id))
        ];

        for (const item of itemsInProgram) {
          let entityName;
          if (allProducts.some(p => p.id === item.id)) entityName = 'Product';
          else if (allCourses.some(c => c.id === item.id)) entityName = 'Course';
          else if (allJobs.some(j => j.id === item.id)) entityName = 'Job';

          if (entityName) {
            await base44.entities[entityName].update(item.id, {
              affiliate_approved: true,
              affiliate_enabled: true,
              affiliate_commission_rate: selectedProgram.commission_rate_percent || 10
            });
          }
        }

        console.log(`✅ Updated ${itemsInProgram.length} items with affiliate_approved = true`);

        toast({
          title: "Program Approved & Activated! 🎉",
          description: `All affiliates have been approved and ${itemsInProgram.length} items updated`
        });
      } else {
        toast({
          title: "Program Rejected",
          description: "Seller has been notified"
        });
      }

      // Send email notification to seller (preserved functionality)
      try {
        await base44.integrations.Core.SendEmail({
          to: selectedProgram.seller_email,
          subject: `Affiliate Program ${reviewAction === 'approve' ? 'Approved' : 'Rejected'}: ${selectedProgram.name}`,
          body: reviewAction === 'approve'
            ? `Great news! Your affiliate program "${selectedProgram.name}" has been approved and is now live. Affiliates can start applying to promote your products.\n\nView your program: ${window.location.origin}${createPageUrl("SellerAffiliateManagement")}`
            : `Your affiliate program "${selectedProgram.name}" has been rejected.\n\nReason: ${reviewNote}\n\nYou can edit and resubmit your program for review.`
        });
      } catch (emailError) {
        console.error("Error sending seller notification email:", emailError);
      }

      setShowReviewModal(false);
      setSelectedProgram(null);
      setReviewNote("");
      await loadData();

    } catch (error) {
      console.error("Error processing review:", error);
      toast({
        title: "Error",
        description: "Failed to process review",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-orange-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const pendingPrograms = programs.filter(p => p.status === 'pending_admin');
  const activePrograms = programs.filter(p => p.status === 'active');
  const rejectedPrograms = programs.filter(p => p.status === 'rejected');

  const getStatusBadge = (status) => {
    const config = {
      pending_admin: { color: "bg-amber-100 text-amber-700", icon: Clock, label: "Pending Review" },
      active: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Active" },
      rejected: { color: "bg-red-100 text-red-700", icon: XCircle, label: "Rejected" },
      draft: { color: "bg-slate-100 text-slate-700", icon: AlertTriangle, label: "Draft" },
      paused: { color: "bg-blue-100 text-blue-700", icon: Clock, label: "Paused" }
    };
    const Icon = config[status]?.icon || Clock;
    return (
      <Badge className={config[status]?.color}>
        <Icon className="w-3 h-3 mr-1" />
        {config[status]?.label || status}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-orange-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-red-600 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Program Approval
              </h1>
              <p className="text-slate-600 mt-1">
                Review and approve affiliate programs
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Pending Review", value: pendingPrograms.length, icon: Clock, color: "from-amber-500 to-orange-600" },
            { label: "Active Programs", value: activePrograms.length, icon: CheckCircle, color: "from-green-500 to-emerald-600" },
            { label: "Rejected", value: rejectedPrograms.length, icon: XCircle, color: "from-red-500 to-rose-600" },
            { label: "Total Programs", value: programs.length, icon: Package, color: "from-blue-500 to-cyan-600" }
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-0 shadow-xl">
                <CardContent className="p-4">
                  <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                    <stat.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="pending">
              <Clock className="w-4 h-4 mr-2" />
              Pending ({pendingPrograms.length})
            </TabsTrigger>
            <TabsTrigger value="active">
              <CheckCircle className="w-4 h-4 mr-2" />
              Active ({activePrograms.length})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              <XCircle className="w-4 h-4 mr-2" />
              Rejected ({rejectedPrograms.length})
            </TabsTrigger>
          </TabsList>

          {/* PENDING TAB */}
          <TabsContent value="pending">
            <div className="space-y-4">
              {pendingPrograms.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600">No programs pending review</p>
                  </CardContent>
                </Card>
              ) : (
                pendingPrograms.map((program, idx) => (
                  <motion.div
                    key={program.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className="border-2 border-amber-200 bg-amber-50/30">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-bold text-slate-900">{program.name}</h3>
                              {getStatusBadge(program.status)}
                            </div>

                            <p className="text-sm text-slate-600 mb-3">{program.description}</p>

                            <div className="grid md:grid-cols-4 gap-4 mb-4">
                              <div className="p-3 bg-white rounded-lg">
                                <p className="text-xs text-slate-600 mb-1">Seller</p>
                                <p className="font-semibold text-sm text-slate-900">{program.seller_name}</p>
                              </div>
                              <div className="p-3 bg-white rounded-lg">
                                <p className="text-xs text-slate-600 mb-1">Commission</p>
                                <p className="font-semibold text-sm text-slate-900">
                                  {program.commission_type === 'percent'
                                    ? `${program.commission_rate_percent}%`
                                    : `$${(program.commission_flat_cents / 100).toFixed(2)}`
                                  }
                                </p>
                              </div>
                              <div className="p-3 bg-white rounded-lg">
                                <p className="text-xs text-slate-600 mb-1">Cookie Window</p>
                                <p className="font-semibold text-sm text-slate-900">{program.cookie_window_days} days</p>
                              </div>
                              <div className="p-3 bg-white rounded-lg">
                                <p className="text-xs text-slate-600 mb-1">Item Type</p>
                                <p className="font-semibold text-sm text-slate-900 capitalize">{program.item_type}</p>
                              </div>
                            </div>

                            <p className="text-xs text-slate-500">
                              Created: {format(new Date(program.created_date), 'MMM d, yyyy')}
                            </p>
                          </div>

                          <div className="flex flex-col gap-2 ml-4">
                            <Button
                              onClick={() => handleReviewClick(program, 'approve')}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Approve
                            </Button>
                            <Button
                              onClick={() => handleReviewClick(program, 'reject')}
                              size="sm"
                              variant="destructive"
                              className="whitespace-nowrap"
                            >
                              <XCircle className="w-4 h-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
            </div>
          </TabsContent>

          {/* ACTIVE TAB */}
          <TabsContent value="active">
            <div className="space-y-4">
              {activePrograms.map(program => (
                <Card key={program.id} className="border-2 border-green-200">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-bold text-slate-900">{program.name}</h3>
                          {getStatusBadge(program.status)}
                        </div>

                        <p className="text-sm text-slate-600 mb-3">{program.description}</p>

                        <div className="grid md:grid-cols-5 gap-3">
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Seller</p>
                            <p className="font-semibold text-sm">{program.seller_name}</p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Commission</p>
                            <p className="font-semibold text-sm">
                              {program.commission_type === 'percent'
                                ? `${program.commission_rate_percent}%`
                                : `$${(program.commission_flat_cents / 100).toFixed(2)}`
                              }
                            </p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Affiliates</p>
                            <p className="font-semibold text-sm">{program.active_affiliates_count || 0}</p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Conversions</p>
                            <p className="font-semibold text-sm">{program.total_conversions || 0}</p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Revenue</p>
                            <p className="font-semibold text-sm">
                              ${((program.total_revenue_cents || 0) / 100).toFixed(0)}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-slate-500 mt-3">
                          Approved: {format(new Date(program.approved_at), 'MMM d, yyyy')} by {program.approved_by}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* REJECTED TAB */}
          <TabsContent value="rejected">
            <div className="space-y-4">
              {rejectedPrograms.map(program => (
                <Card key={program.id} className="border-2 border-red-200">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-bold text-slate-900">{program.name}</h3>
                          {getStatusBadge(program.status)}
                        </div>

                        <p className="text-sm text-slate-600 mb-3">{program.description}</p>

                        {program.rejection_reason && (
                          <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-3">
                            <p className="text-xs text-red-600 mb-1">Rejection Reason:</p>
                            <p className="text-sm text-red-900">{program.rejection_reason}</p>
                          </div>
                        )}

                        <div className="grid md:grid-cols-3 gap-3">
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Seller</p>
                            <p className="font-semibold text-sm">{program.seller_name}</p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Commission</p>
                            <p className="font-semibold text-sm">
                              {program.commission_type === 'percent'
                                ? `${program.commission_rate_percent}%`
                                : `$${(program.commission_flat_cents / 100).toFixed(2)}`
                              }
                            </p>
                          </div>
                          <div className="p-2 bg-slate-50 rounded">
                            <p className="text-xs text-slate-600">Item Type</p>
                            <p className="font-semibold text-sm capitalize">{program.item_type}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Review Modal */}
      {selectedProgram && (
        <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {reviewAction === 'approve' ? 'Approve' : 'Reject'} Program
              </DialogTitle>
              <DialogDescription>
                {selectedProgram.name} by {selectedProgram.seller_name}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Commission Type</p>
                    <p className="font-bold capitalize">{selectedProgram.commission_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Commission Rate</p>
                    <p className="font-bold">
                      {selectedProgram.commission_type === 'percent'
                        ? `${selectedProgram.commission_rate_percent}%`
                        : `$${(selectedProgram.commission_flat_cents / 100).toFixed(2)}`
                      }
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Cookie Window</p>
                    <p className="font-bold">{selectedProgram.cookie_window_days} days</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Auto-Approve</p>
                    <p className="font-bold">{selectedProgram.auto_approve_affiliates ? 'Yes' : 'No'}</p>
                  </div>
                </div>
              </div>

              {reviewAction === 'reject' && (
                <div>
                  <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                  <Textarea
                    id="rejectionReason"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Explain why this program is being rejected..."
                    className="mt-2"
                    rows={4}
                  />
                </div>
              )}

              {reviewAction === 'approve' && (
                <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                  <p className="text-sm text-green-900">
                    ✅ This program will be activated and visible to affiliates. All existing 'pending_admin' or 'seller_approved' affiliate applications for this program will be approved, and tracking links will be generated. The seller and approved affiliates will receive confirmation emails. Additionally, all items associated with this program will be marked as 'affiliate_approved' and 'affiliate_enabled'.
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowReviewModal(false);
                  setSelectedProgram(null);
                  setReviewNote("");
                }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReviewSubmit}
                disabled={isProcessing || (reviewAction === 'reject' && !reviewNote.trim())}
                className={reviewAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : ''}
                variant={reviewAction === 'reject' ? 'destructive' : 'default'}
              >
                {isProcessing ? "Processing..." : (
                  <>
                    {reviewAction === 'approve' ? <CheckCircle className="w-4 h-4 mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
                    {reviewAction === 'approve' ? 'Approve Program' : 'Reject Program'}
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
