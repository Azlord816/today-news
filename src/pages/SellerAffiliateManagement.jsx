import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import {
  Store, TrendingUp, Users, DollarSign, MousePointer, ShoppingCart,
  Plus, Edit, CheckCircle, XCircle, Clock, BarChart3, Eye, PlayCircle, PauseCircle, Trash2, StopCircle, LinkIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AffiliateNotifications } from "@/components/shared/NotificationService";

async function generateAffiliateLinks(application, program) {
  try {
    console.log("🔗 Generating affiliate links for:", application.affiliate_email, "program:", program.name);

    const [allProducts, allCourses, allJobs] = await Promise.all([
      base44.entities.Product.list(),
      base44.entities.Course.list(),
      base44.entities.Job.list()
    ]);

    const itemsInProgram = [
      ...allProducts.filter(p => (p.affiliate_program_ids || []).includes(program.id)),
      ...allCourses.filter(c => (c.affiliate_program_ids || []).includes(program.id)),
      ...allJobs.filter(j => (j.affiliate_program_ids || []).includes(program.id))
    ];

    console.log(`📦 Found ${itemsInProgram.length} items in program`);

    for (const item of itemsInProgram) {
      const affiliateEmailPrefix = application.affiliate_email.split('@')[0];
      const itemIdShort = item.id ? String(item.id).substring(0, 6) : '';
      const code = `${affiliateEmailPrefix}-${itemIdShort}`.toUpperCase();

      let detailUrl = '';
      let itemType = '';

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

        console.log(`✅ Creating link: ${code} for ${itemType} ${item.name || item.title}`);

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

    console.log(`✅ Successfully created ${itemsInProgram.length} affiliate links`);
  } catch (error) {
    console.error("❌ Error generating affiliate links:", error);
    throw error;
  }
}

async function notifyAffiliatesOfProgramChange(programId, programName, action, sellerName) {
  console.log(`\n📢 Notifying affiliates of ${action}: ${programName}`);
  
  try {
    const applications = await base44.entities.AffiliateApplication.list();
    const approvedAffiliates = applications.filter(
      app => app.program_id === programId && app.status === 'approved'
    );

    console.log(`Found ${approvedAffiliates.length} approved affiliates`);

    for (const app of approvedAffiliates) {
      try {
        console.log(`  → ${app.affiliate_email}`);
        
        // CRITICAL FIX: Use filter instead of list to avoid permission errors (same as sales flow)
        const affiliateUsers = await base44.entities.User.filter({ email: app.affiliate_email });
        
        if (!affiliateUsers || affiliateUsers.length === 0) {
          console.error(`    ❌ User not found`);
          continue;
        }

        const affiliate = affiliateUsers[0];

        const actionMessages = {
          paused: {
            title: "Program Temporarily Paused",
            message: `The affiliate program "${programName}" has been temporarily paused. Your links remain active but new promotions are paused.`
          },
          resumed: {
            title: "Program Reactivated!",
            message: `Great news! The affiliate program "${programName}" is now active again. Continue promoting and earning commissions.`
          },
          ended: {
            title: "Program Permanently Ended",
            message: `The affiliate program "${programName}" has been permanently closed. Thank you for your participation.`
          }
        };

        const config = actionMessages[action];
        if (!config) {
          console.error(`    ❌ Unknown action: ${action}`);
          continue;
        }

        // Create in-app notification
        const notifications = Array.isArray(affiliate.notifications) ? [...affiliate.notifications] : [];
        const newNotification = {
          id: `${action}-${programId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: `program_${action}`,
          title: config.title,
          message: config.message,
          link: createPageUrl("AffiliateDashboard"),
          created_at: new Date().toISOString(),
          read: false,
          metadata: { program_id: programId, seller_name: sellerName }
        };
        
        notifications.unshift(newNotification);

        await base44.entities.User.update(affiliate.id, {
          notifications: notifications.slice(0, 50)
        });

        console.log(`    ✅ Notification created`);
      } catch (innerError) {
        console.error(`    ❌ Failed for ${app.affiliate_email}:`, innerError.message);
      }
    }

    console.log(`✅ Notification process complete\n`);
  } catch (error) {
    console.error(`❌ Error in notifyAffiliatesOfProgramChange:`, error.message);
  }
}

export default function SellerAffiliateManagement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [myPrograms, setMyPrograms] = useState([]);
  const [applications, setApplications] = useState([]);
  const [links, setLinks] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [customCommission, setCustomCommission] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [selectedProgram, setSelectedProgram] = useState(null);
  const [showProgramDetailModal, setShowProgramDetailModal] = useState(false);
  const [programItems, setProgramItems] = useState([]);
  const [selectedProgramLinks, setSelectedProgramLinks] = useState([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [programToDelete, setProgramToDelete] = useState(null);
  const [programToEnd, setProgramToEnd] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.user_type !== 'seller' && user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Seller access required",
          variant: "destructive"
        });
        navigate(createPageUrl("BecomeSeller"));
        return;
      }

      const [allPrograms, allApplications, allLinks, allReferrals, allProducts, allCourses, allJobs] = await Promise.all([
        base44.entities.AffiliateProgram.filter({ seller_email: user.email }),
        base44.entities.AffiliateApplication.list(),
        base44.entities.AffiliateLink.list(),
        base44.entities.AffiliateReferral.list(),
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      setMyPrograms(allPrograms);
      setProducts(allProducts);
      setCourses(allCourses);
      setJobs(allJobs);

      const programIds = allPrograms.map(p => p.id);
      const myApplications = allApplications.filter(app =>
        programIds.includes(app.program_id)
      );
      setApplications(myApplications);

      const myLinks = allLinks.filter(link => programIds.includes(link.program_id));
      setLinks(myLinks);

      const myReferrals = allReferrals.filter(ref => programIds.includes(ref.program_id));
      setReferrals(myReferrals);

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleReviewClick = (application, action) => {
    setSelectedApplication(application);
    setReviewAction(action);
    setCustomCommission(application.custom_commission_rate || "");
    setShowReviewModal(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedApplication) return;

    setIsProcessing(true);
    try {
      const program = myPrograms.find(p => p.id === selectedApplication.program_id);

      const shouldAutoApprove = program.status === 'active' && reviewAction === 'approve';

      const updates = {
        status: shouldAutoApprove ? 'approved' : (reviewAction === 'approve' ? 'pending_admin' : 'seller_rejected'),
        seller_reviewed_by: currentUser.email,
        seller_reviewed_at: new Date().toISOString(),
        seller_note: reviewNote || null,
        custom_commission_rate: customCommission ? parseFloat(customCommission) : null
      };

      if (shouldAutoApprove) {
        updates.admin_reviewed_by = 'auto_approved';
        updates.admin_reviewed_at = new Date().toISOString();
      }

      await base44.entities.AffiliateApplication.update(selectedApplication.id, updates);

      if (shouldAutoApprove) {
        console.log("🚀 Auto-approving affiliate and generating links (program already active)");

        try {
          await generateAffiliateLinks(selectedApplication, program);

          await base44.entities.AffiliateProgram.update(program.id, {
            active_affiliates_count: (program.active_affiliates_count || 0) + 1
          });

          // Notify affiliate of approval
          await AffiliateNotifications.applicationReviewed(
            selectedApplication.affiliate_email,
            program.name,
            true,
            '',
            program.id
          );

          toast({
            title: "Affiliate Approved & Links Generated! ✅",
            description: `${selectedApplication.affiliate_name} can now start promoting`
          });
        } catch (error) {
          console.error("Error generating affiliate links:", error);
          toast({
            title: "Warning",
            description: "Application approved but link generation failed. Contact admin.",
            variant: "destructive"
          });
        }
      } else if (reviewAction === 'approve') {
        // Notify affiliate of seller approval (pending admin review)
        await AffiliateNotifications.applicationReviewed(
          selectedApplication.affiliate_email,
          program.name,
          true,
          'Pending admin approval',
          program.id
        );

        toast({
          title: "Application Approved ✅",
          description: "Application forwarded to admin for final approval"
        });
      } else {
        // Notify affiliate of rejection
        await AffiliateNotifications.applicationReviewed(
          selectedApplication.affiliate_email,
          program.name,
          false,
          reviewNote,
          program.id
        );

        toast({
          title: "Application Rejected",
          description: `${selectedApplication.affiliate_name}'s application has been rejected`
        });
      }

      setShowReviewModal(false);
      setSelectedApplication(null);
      setReviewNote("");
      setCustomCommission("");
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

  const handleViewProgram = async (program) => {
    setSelectedProgram(program);
    
    try {
      const [allProducts, allCourses, allJobs, allLinks] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list(),
        base44.entities.AffiliateLink.list()
      ]);

      const allItems = [
        ...allProducts.map(p => ({ ...p, type: 'product' })),
        ...allCourses.map(c => ({ ...c, type: 'course' })),
        ...allJobs.map(j => ({ ...j, type: 'job' }))
      ];

      const programItemsList = allItems.filter(item => 
        (item.affiliate_program_ids || []).includes(program.id)
      );

      setProgramItems(programItemsList);

      const programLinks = allLinks.filter(l => l.program_id === program.id);
      setSelectedProgramLinks(programLinks);

      setShowProgramDetailModal(true);
    } catch (error) {
      console.error("Error loading program details:", error);
      toast({
        title: "Error",
        description: "Failed to load program details",
        variant: "destructive"
      });
    }
  };

  const handleToggleProgramStatus = async (program) => {
    const newStatus = program.status === 'active' ? 'paused' : 'active';
    const action = newStatus === 'paused' ? 'paused' : 'resumed';

    try {
      await base44.entities.AffiliateProgram.update(program.id, {
        status: newStatus
      });

      toast({
        title: newStatus === 'paused' ? "Program Paused" : "Program Activated",
        description: `${program.name} is now ${newStatus}. Notifying affiliates...`
      });

      // Notify affiliates about status change
      await AffiliateNotifications.programStatusChanged(program.id, program.name, action, currentUser.full_name);

      await loadData();
    } catch (error) {
      console.error("Error updating program status:", error);
      toast({
        title: "Error",
        description: "Failed to update program status",
        variant: "destructive"
      });
    }
  };

  const handleEndProgram = async () => {
    if (!programToEnd) return;

    try {
      await base44.entities.AffiliateProgram.update(programToEnd.id, {
        status: 'ended'
      });

      // Notify affiliates about program ending
      await AffiliateNotifications.programStatusChanged(programToEnd.id, programToEnd.name, 'ended', currentUser.full_name);

      toast({
        title: "Program Ended",
        description: `${programToEnd.name} has been permanently closed. Affiliates have been notified.`
      });

      setProgramToEnd(null);
      setShowEndDialog(false);
      await loadData();
    } catch (error) {
      console.error("Error ending program:", error);
      toast({
        title: "Error",
        description: "Failed to end program",
        variant: "destructive"
      });
    }
  };

  const handleDeleteProgram = async () => {
    if (!programToDelete) return;

    try {
      await base44.entities.AffiliateProgram.delete(programToDelete.id);

      toast({
        title: "Program Deleted",
        description: "Affiliate program has been removed"
      });

      setProgramToDelete(null);
      setShowDeleteDialog(false);
      await loadData();
    } catch (error) {
      console.error("Error deleting program:", error);
      toast({
        title: "Error",
        description: "Failed to delete program",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const totalClicks = links.reduce((sum, l) => sum + (l.clicks_count || 0), 0);
  const totalConversions = referrals.filter(r => r.status !== 'voided').length;
  const totalRevenue = referrals.reduce((sum, r) => sum + (r.order_amount_cents || 0), 0);
  const totalCommissions = referrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0);

  const pendingApplications = applications.filter(a => a.status === 'pending_seller');
  const pendingAdminApplications = applications.filter(a => a.status === 'pending_admin');
  const approvedApplications = applications.filter(a => a.status === 'approved');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Store className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  My Affiliate Programs
                </h1>
                <p className="text-slate-600 mt-1">
                  {myPrograms.length} programs • {approvedApplications.length} active affiliates
                </p>
              </div>
            </div>

            <Button
              onClick={() => navigate(createPageUrl("SellerProgramCreator"))}
              className="bg-gradient-to-r from-purple-600 to-pink-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Program
            </Button>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total Programs", value: myPrograms.length, icon: Store, color: "from-purple-500 to-pink-600" },
            { label: "Total Clicks", value: totalClicks, icon: MousePointer, color: "from-blue-500 to-cyan-600" },
            { label: "Conversions", value: totalConversions, icon: ShoppingCart, color: "from-green-500 to-emerald-600" },
            { label: "Revenue", value: `$${(totalRevenue / 100).toFixed(0)}`, icon: DollarSign, color: "from-emerald-500 to-teal-600" },
            { label: "Commissions", value: `$${(totalCommissions / 100).toFixed(0)}`, icon: TrendingUp, color: "from-orange-500 to-red-600" }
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

        <Tabs defaultValue="applications" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="applications">
              <Users className="w-4 h-4 mr-2" />
              Applications ({pendingApplications.length + pendingAdminApplications.length})
            </TabsTrigger>
            <TabsTrigger value="programs">
              <Store className="w-4 h-4 mr-2" />
              Programs ({myPrograms.length})
            </TabsTrigger>
            <TabsTrigger value="performance">
              <BarChart3 className="w-4 h-4 mr-2" />
              Performance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="applications">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                  Pending Your Review ({pendingApplications.length})
                </h3>
                <div className="space-y-4">
                  {pendingApplications.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600">No pending applications</p>
                      </CardContent>
                    </Card>
                  ) : (
                    pendingApplications.map((app, idx) => {
                      const program = myPrograms.find(p => p.id === app.program_id);
                      return (
                        <motion.div
                          key={app.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          <Card className="border-2 border-amber-200 bg-amber-50/30">
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <h4 className="font-bold text-lg text-slate-900">
                                      {app.affiliate_name}
                                    </h4>
                                    <Badge className="bg-amber-100 text-amber-700">
                                      <Clock className="w-3 h-3 mr-1" />
                                      Pending Your Review
                                    </Badge>
                                  </div>

                                  <p className="text-sm text-slate-600 mb-3">{app.affiliate_email}</p>

                                  <div className="p-3 bg-white rounded-lg mb-3">
                                    <p className="text-xs text-slate-600 mb-1">Program:</p>
                                    <p className="font-semibold text-slate-900">{program?.name}</p>
                                  </div>

                                  {app.pitch && (
                                    <div className="p-3 bg-blue-50 rounded-lg mb-3">
                                      <p className="text-xs text-blue-600 mb-1">Application Message:</p>
                                      <p className="text-sm text-blue-900">{app.pitch}</p>
                                    </div>
                                  )}

                                  <p className="text-xs text-slate-500 mt-3">
                                    Applied: {format(new Date(app.created_date), 'MMM d, yyyy')}
                                  </p>
                                </div>

                                <div className="flex flex-col gap-2 ml-4">
                                  <Button
                                    onClick={() => handleReviewClick(app, 'approve')}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Approve
                                  </Button>
                                  <Button
                                    onClick={() => handleReviewClick(app, 'reject')}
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
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                  Pending Admin Approval ({pendingAdminApplications.length})
                </h3>
                <div className="space-y-4">
                  {pendingAdminApplications.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600">No applications pending admin review.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    pendingAdminApplications.map(app => {
                      const program = myPrograms.find(p => p.id === app.program_id);
                      return (
                        <Card key={app.id} className="border-2 border-blue-200">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h4 className="font-bold text-lg text-slate-900">
                                    {app.affiliate_name}
                                  </h4>
                                  <Badge className="bg-blue-100 text-blue-700">
                                    <Clock className="w-3 h-3 mr-1" />
                                    Pending Admin
                                  </Badge>
                                </div>

                                <p className="text-sm text-slate-600 mb-3">{app.affiliate_email}</p>

                                <div className="p-3 bg-white rounded-lg mb-3">
                                  <p className="text-xs text-slate-600 mb-1">Program:</p>
                                  <p className="font-semibold text-slate-900">{program?.name}</p>
                                </div>

                                {app.seller_note && (
                                  <div className="p-3 bg-purple-50 rounded-lg mb-3">
                                    <p className="text-xs text-purple-600 mb-1">Your Note:</p>
                                    <p className="text-sm text-purple-900">{app.seller_note}</p>
                                  </div>
                                )}

                                {app.custom_commission_rate && (
                                  <div className="mt-3">
                                    <Badge variant="outline">
                                      Custom Rate: {app.custom_commission_rate}%
                                    </Badge>
                                  </div>
                                )}

                                <p className="text-xs text-slate-500 mt-3">
                                  Reviewed by you: {format(new Date(app.seller_reviewed_at), 'MMM d, yyyy')}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                  Approved Affiliates ({approvedApplications.length})
                </h3>
                <div className="space-y-4">
                  {approvedApplications.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-600">No active affiliates yet.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    approvedApplications.map(app => {
                      const program = myPrograms.find(p => p.id === app.program_id);
                      const affiliateLinks = links.filter(l =>
                        l.program_id === app.program_id &&
                        l.affiliate_email === app.affiliate_email
                      );
                      const affiliateReferrals = referrals.filter(r =>
                        r.program_id === app.program_id &&
                        r.affiliate_email === app.affiliate_email
                      );
                      const totalEarned = affiliateReferrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0);

                      return (
                        <Card key={app.id} className="border-2 border-green-200">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h4 className="font-bold text-lg text-slate-900">
                                    {app.affiliate_name}
                                  </h4>
                                  <Badge className="bg-green-100 text-green-700">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Active
                                  </Badge>
                                </div>

                                <p className="text-sm text-slate-600 mb-3">{app.affiliate_email}</p>

                                <div className="grid grid-cols-4 gap-3">
                                  <div className="p-3 bg-white rounded-lg">
                                    <p className="text-xs text-slate-600 mb-1">Program</p>
                                    <p className="font-semibold text-sm">{program?.name}</p>
                                  </div>
                                  <div className="p-3 bg-blue-50 rounded-lg">
                                    <p className="text-xs text-blue-600 mb-1">Clicks</p>
                                    <p className="text-xl font-bold text-blue-900">
                                      {affiliateLinks.reduce((sum, l) => sum + (l.clicks_count || 0), 0)}
                                    </p>
                                  </div>
                                  <div className="p-3 bg-green-50 rounded-lg">
                                    <p className="text-xs text-green-600 mb-1">Sales</p>
                                    <p className="text-xl font-bold text-green-900">
                                      {affiliateReferrals.length}
                                    </p>
                                  </div>
                                  <div className="p-3 bg-emerald-50 rounded-lg">
                                    <p className="text-xs text-emerald-600 mb-1">Earned</p>
                                    <p className="text-xl font-bold text-emerald-900">
                                      ${(totalEarned / 100).toFixed(2)}
                                    </p>
                                  </div>
                                </div>

                                {app.custom_commission_rate && (
                                  <div className="mt-3">
                                    <Badge variant="outline">
                                      Custom Rate: {app.custom_commission_rate}%
                                    </Badge>
                                  </div>
                                )}

                                <p className="text-xs text-slate-500 mt-3">
                                  Approved: {format(new Date(app.admin_reviewed_at || app.seller_reviewed_at), 'MMM d, yyyy')}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="programs">
            <div className="space-y-4">
              {myPrograms.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Store className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 mb-4">No affiliate programs yet</p>
                    <Button
                      onClick={() => navigate(createPageUrl("SellerProgramCreator"))}
                      className="bg-gradient-to-r from-purple-600 to-pink-600"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Your First Program
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                myPrograms.map(program => {
                  const programItemsCurrentList = [
                    ...products.filter(p => (p.affiliate_program_ids || []).includes(program.id)),
                    ...courses.filter(c => (c.affiliate_program_ids || []).includes(program.id)),
                    ...jobs.filter(j => (j.affiliate_program_ids || []).includes(program.id))
                  ];
                  const programApplications = applications.filter(a => a.program_id === program.id);
                  const activeAffiliates = programApplications.filter(a => a.status === 'approved').length;

                  return (
                    <Card key={program.id} className="border-2 hover:shadow-lg transition-all">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <button
                              onClick={() => handleViewProgram(program)}
                              className="text-left hover:underline"
                            >
                              <h4 className="font-bold text-lg mb-2 text-purple-600">{program.name}</h4>
                            </button>
                            <p className="text-sm text-slate-600 mb-4">{program.description}</p>

                            <div className="grid grid-cols-5 gap-3 mb-4">
                              <div className="p-2 bg-slate-50 rounded">
                                <p className="text-xs text-slate-600">Status</p>
                                <Badge className={
                                  program.status === 'active' ? 'bg-green-100 text-green-700' :
                                  program.status === 'paused' ? 'bg-amber-100 text-amber-700' :
                                  program.status === 'ended' ? 'bg-red-100 text-red-700' :
                                  program.status === 'pending_admin' ? 'bg-blue-100 text-blue-700' :
                                  'bg-slate-100 text-slate-700'
                                }>
                                  {program.status}
                                </Badge>
                              </div>
                              <div className="p-2 bg-slate-50 rounded">
                                <p className="text-xs text-slate-600">Commission</p>
                                <p className="font-bold text-sm">
                                  {program.commission_type === 'percent'
                                    ? `${program.commission_rate_percent}%`
                                    : `$${(program.commission_flat_cents / 100).toFixed(2)}`
                                  }
                                </p>
                              </div>
                              <div className="p-2 bg-slate-50 rounded">
                                <p className="text-xs text-slate-600">Items</p>
                                <p className="font-bold text-sm">{programItemsCurrentList.length}</p>
                              </div>
                              <div className="p-2 bg-slate-50 rounded">
                                <p className="text-xs text-slate-600">Affiliates</p>
                                <p className="font-bold text-sm">{activeAffiliates}</p>
                              </div>
                              <div className="p-2 bg-slate-50 rounded">
                                <p className="text-xs text-slate-600">Revenue</p>
                                <p className="font-bold text-sm">
                                  ${((program.total_revenue_cents || 0) / 100).toFixed(0)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2 ml-4">
                            <Button
                              onClick={() => handleViewProgram(program)}
                              size="sm"
                              variant="outline"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              View
                            </Button>
                            <Button
                              onClick={() => navigate(createPageUrl("EditAffiliateProgram") + "?id=" + program.id)}
                              size="sm"
                              variant="outline"
                              disabled={program.status === 'ended'}
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Edit
                            </Button>
                            {program.status !== 'ended' && (
                              <Button
                                onClick={() => handleToggleProgramStatus(program)}
                                size="sm"
                                variant="outline"
                              >
                                {program.status === 'active' ? (
                                  <>
                                    <PauseCircle className="w-4 h-4 mr-2" /> Pause
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="w-4 h-4 mr-2" /> Activate
                                  </>
                                )}
                              </Button>
                            )}
                            {program.status !== 'ended' && (
                              <Button
                                onClick={() => {
                                  setProgramToEnd(program);
                                  setShowEndDialog(true);
                                }}
                                size="sm"
                                variant="outline"
                                className="text-orange-600 hover:bg-orange-50"
                              >
                                <StopCircle className="w-4 h-4 mr-2" />
                                End
                              </Button>
                            )}
                            <Button
                              onClick={() => {
                                setProgramToDelete(program);
                                setShowDeleteDialog(true);
                              }}
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="performance">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Referrals</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {referrals.length === 0 ? (
                      <p className="text-center text-slate-600 py-8">No referrals yet</p>
                    ) : (
                      referrals.slice(0, 10).map(ref => (
                        <div key={ref.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{ref.item_name}</p>
                            <p className="text-xs text-slate-600">
                              by {ref.affiliate_email} • {format(new Date(ref.conversion_timestamp), 'MMM d')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-600">
                              ${(ref.commission_cents / 100).toFixed(2)}
                            </p>
                            <Badge variant="outline" className="text-xs">
                              {ref.status}
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {selectedApplication && (
          <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-2xl">
                  {reviewAction === 'approve' ? 'Approve' : 'Reject'} Application
                </DialogTitle>
                <DialogDescription>
                  {selectedApplication.affiliate_name} • {myPrograms.find(p => p.id === selectedApplication.program_id)?.name}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Affiliate</p>
                      <p className="font-bold">{selectedApplication.affiliate_name}</p>
                      <p className="text-xs text-slate-600">{selectedApplication.affiliate_email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Applied</p>
                      <p className="font-bold">
                        {format(new Date(selectedApplication.created_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                </div>

                {reviewAction === 'approve' && (
                  <div>
                    <Label htmlFor="custom-commission">Custom Commission Rate (Optional)</Label>
                    <Input
                      id="custom-commission"
                      type="number"
                      step="0.01"
                      value={customCommission}
                      onChange={(e) => setCustomCommission(e.target.value)}
                      placeholder={`Default: ${myPrograms.find(p => p.id === selectedApplication.program_id)?.commission_rate_percent}%`}
                      className="mt-2"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Leave empty to use program default
                    </p>
                  </div>
                )}

                <div>
                  <Label htmlFor="review-note">{reviewAction === 'approve' ? 'Note (Optional)' : 'Rejection Reason *'}</Label>
                  <Textarea
                    id="review-note"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder={reviewAction === 'approve'
                      ? "Add a welcome message..."
                      : "Explain why this application is being rejected..."
                    }
                    className="mt-2"
                    rows={3}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowReviewModal(false);
                    setSelectedApplication(null);
                    setReviewNote("");
                    setCustomCommission("");
                  }}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmitReview}
                  disabled={isProcessing || (reviewAction === 'reject' && !reviewNote.trim())}
                  className={reviewAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : ''}
                  variant={reviewAction === 'reject' ? 'destructive' : 'default'}
                >
                  {isProcessing ? "Processing..." : (
                    <>
                      {reviewAction === 'approve' ? <CheckCircle className="w-4 h-4 mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
                      {reviewAction === 'approve' ? 'Approve Affiliate' : 'Reject Application'}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        <Dialog open={showProgramDetailModal} onOpenChange={setShowProgramDetailModal}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedProgram?.name}</DialogTitle>
              <DialogDescription>{selectedProgram?.description}</DialogDescription>
            </DialogHeader>
            {selectedProgram && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Status</p>
                    <Badge className={
                      selectedProgram.status === 'active' ? 'bg-green-100 text-green-700' :
                      selectedProgram.status === 'paused' ? 'bg-amber-100 text-amber-700' :
                      selectedProgram.status === 'ended' ? 'bg-red-100 text-red-700' :
                      'bg-slate-100 text-slate-700'
                    }>
                      {selectedProgram.status}
                    </Badge>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600 mb-1">Commission</p>
                    <p className="font-bold">
                      {selectedProgram.commission_type === 'percent'
                        ? `${selectedProgram.commission_rate_percent}%`
                        : `$${(selectedProgram.commission_flat_cents / 100).toFixed(2)}`
                      }
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-bold text-blue-900 mb-2">Program Items ({programItems.length})</h4>
                  <div className="space-y-2">
                    {programItems.length === 0 ? (
                      <p className="text-sm text-slate-600">No items associated with this program.</p>
                    ) : (
                      programItems.map(item => (
                        <div key={item.id} className="flex items-center justify-between p-2 bg-white rounded">
                          <span className="font-semibold text-sm">{item.name || item.title}</span>
                          <Badge variant="secondary">
                            {item.type} • {item.price ? `$${item.price}` : item.budget ? `$${item.budget}` : 'N/A'}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="p-4 bg-teal-50 rounded-lg">
                  <h4 className="font-bold text-teal-900 mb-2">Affiliate Links ({selectedProgramLinks.length})</h4>
                  <div className="space-y-2">
                    {selectedProgramLinks.length === 0 ? (
                      <p className="text-sm text-slate-600">No affiliate links generated yet for this program.</p>
                    ) : (
                      selectedProgramLinks.map(link => (
                        <div key={link.id} className="flex items-center p-2 bg-white rounded text-sm">
                          <LinkIcon className="w-4 h-4 mr-2 text-slate-500" />
                          <span className="font-medium mr-2">{link.code}</span>
                          <span className="text-slate-600 truncate flex-1">{link.full_tracking_url}</span>
                          <Badge variant="secondary" className="ml-2">Clicks: {link.clicks_count || 0}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {selectedProgram.terms && (
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-bold text-purple-900 mb-2">Terms & Conditions</h4>
                    <p className="text-sm text-purple-800">{selectedProgram.terms}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        <AlertDialog open={showEndDialog} onOpenChange={setShowEndDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>End Program Permanently?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently close "{programToEnd?.name}" and notify all affiliates.
                This action cannot be undone. Pending commissions will still be processed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setProgramToEnd(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleEndProgram}
                className="bg-orange-600 hover:bg-orange-700"
              >
                End Program
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Program?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete "{programToDelete?.name}" and all associated data.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setProgramToDelete(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteProgram}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}