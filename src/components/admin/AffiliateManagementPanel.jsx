
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { base44 } from "@/api/base44Client";
import { TrendingUp, Check, X, Clock, DollarSign, Users, Eye, ShoppingCart, GraduationCap, Briefcase, AlertTriangle, Target } from "lucide-react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";

export default function AffiliateManagementPanel() {
  const [affiliatePrograms, setAffiliatePrograms] = useState([]);
  const [affiliateApplications, setAffiliateApplications] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showProgramModal, setShowProgramModal] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [programsData, applicationsData, productsData, coursesData, jobsData, ordersData] = await Promise.all([
        base44.entities.AffiliateProgram.list(),
        base44.entities.AffiliateApplication.list(),
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.Order.list()
      ]);
      
      setAffiliatePrograms(programsData || []);
      setAffiliateApplications(applicationsData || []);
      setProducts(productsData || []);
      setCourses(coursesData || []);
      setJobs(jobsData || []);
      setOrders(ordersData || []);
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load data.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const handleApproveProgram = async (program) => {
    try {
      await base44.entities.AffiliateProgram.update(program.id, {
        status: "active",
        approved_by: (await base44.auth.me()).email,
        approved_at: new Date().toISOString()
      });

      setAffiliatePrograms(affiliatePrograms.map(p => 
        p.id === program.id ? { ...p, status: "active" } : p
      ));

      toast({
        title: "Success",
        description: "Affiliate program approved! Affiliates can now apply."
      });
    } catch (error) {
      console.error("Error approving program:", error);
      toast({
        title: "Error",
        description: "Failed to approve affiliate program",
        variant: "destructive"
      });
    }
  };

  const handleRejectProgram = async (program) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Validation Error",
        description: "Please provide a rejection reason.",
        variant: "destructive",
      });
      return;
    }

    try {
      await base44.entities.AffiliateProgram.update(program.id, {
        status: "rejected",
        rejection_reason: rejectionReason
      });

      setAffiliatePrograms(affiliatePrograms.map(p => 
        p.id === program.id ? { ...p, status: "rejected", rejection_reason: rejectionReason } : p
      ));

      toast({
        title: "Success",
        description: "Affiliate program rejected."
      });
      setSelectedProgram(null);
      setRejectionReason("");
      setShowProgramModal(false);
    } catch (error) {
      console.error("Error rejecting program:", error);
      toast({
        title: "Error",
        description: "Failed to reject affiliate program",
        variant: "destructive"
      });
    }
  };

  const handleApproveApplication = async (application) => {
    try {
      const currentUser = await base44.auth.me();
      
      // Update application status to approved
      await base44.entities.AffiliateApplication.update(application.id, {
        status: "approved",
        admin_reviewed_by: currentUser.email,
        admin_reviewed_at: new Date().toISOString()
      });

      // AUTO-GENERATE AFFILIATE LINK AFTER APPROVAL
      try {
        // Find the program to get item details
        const program = affiliatePrograms.find(p => p.id === application.program_id);
        
        if (program) {
          // Generate unique affiliate code
          const affiliateCode = `AFF-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
          
          // Determine item details based on program type
          let itemId = program.product_id || program.course_id || program.job_id; // assuming program can only link to one type of item
          let itemType = program.item_type || 'product'; // Default to product if not specified
          let landingUrl = '';
          
          // Create the base landing URL
          if (itemType === 'product' && itemId) {
            landingUrl = `${window.location.origin}/ProductDetail?id=${itemId}`;
          } else if (itemType === 'course' && itemId) {
            landingUrl = `${window.location.origin}/CourseDetail?id=${itemId}`;
          } else if (itemType === 'job' && itemId) {
            landingUrl = `${window.location.origin}/JobDetail?id=${itemId}`;
          } else {
            // General program - affiliate can promote any item in the program
            landingUrl = `${window.location.origin}/Dashboard`; // or a more specific affiliate dashboard page
          }

          // Create the affiliate link
          const affiliateLink = {
            program_id: application.program_id,
            affiliate_account_id: application.affiliate_account_id,
            affiliate_email: application.affiliate_email,
            item_id: itemId || null,
            item_type: itemType,
            code: affiliateCode,
            landing_url: landingUrl,
            full_tracking_url: `${landingUrl}${landingUrl.includes('?') ? '&' : '?'}ref=${affiliateCode}`,
            link_type: 'standard',
            active: true,
            clicks_count: 0,
            conversions_count: 0,
            revenue_cents: 0,
            commission_cents: 0,
            metadata: {
              campaign: `${program.name} - ${application.affiliate_name}`,
              source: 'affiliate_approval',
              created_by_admin: currentUser.email,
              notes: 'Auto-generated on admin approval'
            }
          };

          await base44.entities.AffiliateLink.create(affiliateLink);
          
          console.log("✅ Affiliate link generated:", affiliateCode);
        }
      } catch (linkError) {
        console.error("Error generating affiliate link:", linkError);
        // Don't fail the approval if link generation fails, but log and toast a warning
        toast({
          title: "Partial Success",
          description: "Application approved but link generation failed. Please generate manually.",
          variant: "warning"
        });
      }

      // Update local state
      setAffiliateApplications(affiliateApplications.map(a => 
        a.id === application.id ? { ...a, status: "approved" } : a
      ));

      // Send success notification email (non-blocking)
      base44.integrations.Core.SendEmail({
        from_name: "TodayNews Affiliate Program",
        to: application.affiliate_email,
        subject: `🎉 Affiliate Application Approved!`,
        body: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #10b981;">Congratulations! You're Now an Active Affiliate! 🎉</h2>
            <p>Your affiliate application has been approved by our admin team!</p>
            <div style="background: #d1fae5; padding: 20px; border-radius: 12px; margin: 20px 0;">
              <p><strong>Program:</strong> ${application.program_name}</p>
              <p><strong>Status:</strong> Active ✅</p>
              <p><strong>Next Step:</strong> Get your affiliate links from your dashboard and start promoting!</p>
            </div>
            <p style="color: #10b981;">Happy earning! 💰</p>
          </div>
        `
      }).catch(err => console.log("Email notification failed (non-critical):", err.message));

      toast({
        title: "Success ✅",
        description: "Affiliate approved and link generated successfully!"
      });

    } catch (error) {
      console.error("Error approving application:", error);
      toast({
        title: "Error",
        description: "Failed to approve application",
        variant: "destructive"
      });
    }
  };

  const handleRejectApplication = async (application) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Validation Error",
        description: "Please provide a rejection reason.",
        variant: "destructive",
      });
      return;
    }

    try {
      await base44.entities.AffiliateApplication.update(application.id, {
        status: "rejected",
        admin_reviewed_by: (await base44.auth.me()).email,
        admin_reviewed_at: new Date().toISOString(),
        rejection_reason: rejectionReason
      });

      setAffiliateApplications(affiliateApplications.map(a => 
        a.id === application.id ? { ...a, status: "rejected", rejection_reason: rejectionReason } : a
      ));

      toast({
        title: "Success",
        description: "Application rejected."
      });
      setSelectedApplication(null);
      setRejectionReason("");
      setShowApplicationModal(false);
    } catch (error) {
      console.error("Error rejecting application:", error);
      toast({
        title: "Error",
        description: "Failed to reject application",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-600">Loading affiliate data...</p>
      </div>
    );
  }

  // Filter programs by status
  const pendingPrograms = affiliatePrograms.filter(p => p.status === "pending_admin");
  const activePrograms = affiliatePrograms.filter(p => p.status === "active");
  
  // Filter applications - only those that are seller_approved but not yet admin approved
  const pendingApplications = affiliateApplications.filter(a => 
    a.status === "seller_approved" || a.status === "pending_admin"
  );
  const approvedApplications = affiliateApplications.filter(a => a.status === "approved");
  
  const totalClicks = affiliatePrograms.reduce((sum, p) => sum + (p.total_clicks || 0), 0);
  const totalConversions = affiliatePrograms.reduce((sum, p) => sum + (p.total_conversions || 0), 0);
  const totalCommissions = affiliatePrograms.reduce((sum, p) => sum + (p.total_commissions_cents || 0), 0) / 100;

  const getCommissionDisplay = (program) => {
    if (program.commission_type === "percent") {
      return `${program.commission_rate_percent}%`;
    } else if (program.commission_type === "flat") {
      return `$${(program.commission_flat_cents / 100).toFixed(2)}`;
    } else if (program.commission_type === "tiered") {
      return "Tiered";
    }
    return "N/A";
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Pending Programs", value: pendingPrograms.length, icon: Clock, color: "text-orange-600", bg: "bg-orange-100" },
          { label: "Active Programs", value: activePrograms.length, icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-100" },
          { label: "Pending Apps", value: pendingApplications.length, icon: Users, color: "text-indigo-600", bg: "bg-indigo-100" },
          { label: "Total Sales", value: totalConversions, icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-100" },
          { label: "Total Commissions", value: `$${totalCommissions.toFixed(2)}`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-100" }
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-xs text-slate-600">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="programs" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="programs">
            Programs ({pendingPrograms.length})
          </TabsTrigger>
          <TabsTrigger value="applications">
            Applications ({pendingApplications.length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({approvedApplications.length})
          </TabsTrigger>
          <TabsTrigger value="active-programs">
            Active Programs ({activePrograms.length})
          </TabsTrigger>
        </TabsList>

        {/* PENDING PROGRAMS */}
        <TabsContent value="programs" className="space-y-4 mt-6">
          <Card className="border-2 border-orange-200 bg-orange-50/50">
            <CardContent className="p-4">
              <h3 className="font-semibold text-orange-900 mb-1">⚡ Step 1: Approve Affiliate Programs</h3>
              <p className="text-sm text-orange-700">
                These sellers want to enable affiliate programs. Approve them so affiliates can start applying!
              </p>
            </CardContent>
          </Card>

          {pendingPrograms.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No pending affiliate programs</p>
              </CardContent>
            </Card>
          ) : (
            pendingPrograms.map(program => {
              return (
                <Card key={program.id} className="border-2 border-orange-200 bg-orange-50/30">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-orange-600" />
                          </div>
                          <div>
                            <h4 className="font-bold text-lg text-slate-900">
                              {program.name}
                            </h4>
                            <Badge variant="outline" className="capitalize">{program.item_type}</Badge>
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 mb-4">{program.description || "No description provided"}</p>

                        <div className="bg-white p-4 rounded-lg mb-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-slate-600">Seller</p>
                              <p className="font-semibold text-slate-900">{program.seller_name || program.seller_email}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-600">Commission</p>
                              <p className="font-semibold text-emerald-600">{getCommissionDisplay(program)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-600">Cookie Window</p>
                              <p className="font-semibold text-slate-900">{program.cookie_window_days} days</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-600">Auto-Approve</p>
                              <p className="font-semibold text-slate-900">{program.auto_approve_affiliates ? 'Yes' : 'No'}</p>
                            </div>
                          </div>
                        </div>

                        {program.tier_structure && program.tier_structure.length > 0 && (
                          <div className="bg-indigo-50 p-3 rounded-lg mb-3">
                            <p className="text-xs font-semibold text-indigo-900 mb-2">Tiered Structure:</p>
                            <div className="space-y-1">
                              {program.tier_structure.map((tier, idx) => (
                                <p key={idx} className="text-xs text-indigo-700">
                                  {tier.min_conversions}+ conversions: {tier.rate_percent ? `${tier.rate_percent}%` : `$${(tier.flat_cents/100).toFixed(2)}`}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {program.requirements && (program.requirements.min_audience_size || program.requirements.experience_level) && (
                          <div className="bg-amber-50 p-3 rounded-lg mb-3">
                            <p className="text-xs font-semibold text-amber-900 mb-1">Requirements:</p>
                            {program.requirements.min_audience_size && (
                              <p className="text-xs text-amber-800">• Min audience: {program.requirements.min_audience_size}</p>
                            )}
                            {program.requirements.experience_level && (
                              <p className="text-xs text-amber-800 capitalize">• Level: {program.requirements.experience_level}</p>
                            )}
                          </div>
                        )}

                        <p className="text-xs text-slate-500">
                          Created: {format(new Date(program.created_date), 'MMM d, yyyy')}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleApproveProgram(program)}
                          className="bg-emerald-600 hover:bg-emerald-700"
                          size="sm"
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedProgram(program);
                            setShowProgramModal(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          <X className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* PENDING APPLICATIONS */}
        <TabsContent value="applications" className="space-y-4 mt-6">
          <Card className="border-2 border-yellow-200 bg-yellow-50/50">
            <CardContent className="p-4">
              <h3 className="font-semibold text-yellow-900 mb-1">👥 Step 2: Final Affiliate Approval</h3>
              <p className="text-sm text-yellow-700">
                These affiliates were approved by sellers. Review and give final approval!
              </p>
            </CardContent>
          </Card>

          {pendingApplications.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No pending affiliate applications</p>
              </CardContent>
            </Card>
          ) : (
            pendingApplications.map(application => {
              return (
                <Card key={application.id} className="border-2 border-yellow-200 bg-yellow-50/30">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className="bg-green-100 text-green-800">✓ Seller Approved</Badge>
                          <Badge className="bg-yellow-100 text-yellow-800">Awaiting Admin</Badge>
                        </div>
                        <h4 className="font-bold text-lg text-slate-900 mb-1">
                          {application.affiliate_name}
                        </h4>
                        <p className="text-sm text-slate-600 mb-3">{application.affiliate_email}</p>
                        
                        <div className="bg-white p-4 rounded-lg mb-4">
                          <p className="text-sm font-semibold text-slate-700 mb-1">Promoting:</p>
                          <p className="text-slate-900">{application.program_name}</p>
                        </div>

                        {application.pitch && (
                          <div className="bg-indigo-50 p-3 rounded-lg mb-3">
                            <p className="text-xs font-semibold text-indigo-900">Application Pitch:</p>
                            <p className="text-sm text-indigo-700 mt-1">{application.pitch}</p>
                          </div>
                        )}

                        {application.seller_note && (
                          <div className="bg-blue-50 p-3 rounded-lg mb-3">
                            <p className="text-xs font-semibold text-blue-900">Seller's Note:</p>
                            <p className="text-sm text-blue-700 mt-1">{application.seller_note}</p>
                          </div>
                        )}

                        <p className="text-xs text-slate-500 mt-3">
                          Applied: {format(new Date(application.created_date), 'MMM d, yyyy')}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleApproveApplication(application)}
                          className="bg-green-600 hover:bg-green-700"
                          size="sm"
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedApplication(application);
                            setShowApplicationModal(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          <X className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* APPROVED APPLICATIONS */}
        <TabsContent value="approved" className="space-y-4 mt-6">
          {approvedApplications.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Check className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No approved affiliates yet</p>
              </CardContent>
            </Card>
          ) : (
            approvedApplications.map(application => (
              <Card key={application.id} className="border-2 border-green-200 bg-green-50/30">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-green-100 text-green-800">✓ Active</Badge>
                      </div>
                      <h4 className="font-bold text-lg text-slate-900 mb-1">
                        {application.affiliate_name}
                      </h4>
                      <p className="text-sm text-slate-600 mb-3">{application.affiliate_email}</p>
                      
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-sm font-semibold text-slate-700 mb-1">Promoting:</p>
                        <p className="text-slate-900">{application.program_name}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* ACTIVE PROGRAMS */}
        <TabsContent value="active-programs" className="space-y-4 mt-6">
          {activePrograms.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No active affiliate programs yet</p>
              </CardContent>
            </Card>
          ) : (
            activePrograms.map(program => {
              const programApplications = affiliateApplications.filter(a => a.program_id === program.id && a.status === 'approved');

              return (
                <Card key={program.id} className="border-2 border-emerald-200 bg-emerald-50/30">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                            <TrendingUp className="w-6 h-6 text-emerald-600" />
                          </div>
                          <div>
                            <h4 className="font-bold text-lg text-slate-900">
                              {program.name}
                            </h4>
                            <Badge className="bg-emerald-100 text-emerald-800">Active Program</Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-4 bg-white p-4 rounded-lg">
                          <div>
                            <p className="text-xs text-slate-600">Active Affiliates</p>
                            <p className="text-xl font-bold text-slate-900">{programApplications.length}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Total Clicks</p>
                            <p className="text-xl font-bold text-blue-600">{program.total_clicks || 0}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Conversions</p>
                            <p className="text-xl font-bold text-purple-600">{program.total_conversions || 0}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Commission</p>
                            <p className="text-xl font-bold text-emerald-600">{getCommissionDisplay(program)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>

      {/* Program Rejection Dialog */}
      {selectedProgram && showProgramModal && (
        <Dialog open={showProgramModal} onOpenChange={setShowProgramModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Affiliate Program</DialogTitle>
              <DialogDescription>
                Provide a reason for rejecting "{selectedProgram.name}"
              </DialogDescription>
            </DialogHeader>
            
            <Textarea
              placeholder="Explain why this program is being rejected..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="min-h-24"
            />

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowProgramModal(false);
                setSelectedProgram(null);
                setRejectionReason("");
              }}>
                Cancel
              </Button>
              <Button
                onClick={() => handleRejectProgram(selectedProgram)}
                className="bg-red-600 hover:bg-red-700"
              >
                Reject Program
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Application Rejection Dialog */}
      {selectedApplication && showApplicationModal && (
        <Dialog open={showApplicationModal} onOpenChange={setShowApplicationModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Affiliate Application</DialogTitle>
              <DialogDescription>
                Provide a reason for rejecting {selectedApplication.affiliate_name}'s application
              </DialogDescription>
            </DialogHeader>
            
            <Textarea
              placeholder="Explain why this application is being rejected..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="min-h-24"
            />

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowApplicationModal(false);
                setSelectedApplication(null);
                setRejectionReason("");
              }}>
                Cancel
              </Button>
              <Button
                onClick={() => handleRejectApplication(selectedApplication)}
                className="bg-red-600 hover:bg-red-700"
              >
                Reject Application
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
