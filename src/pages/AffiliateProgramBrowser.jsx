import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils"; // Changed: Imported createPageUrl from utils
import { motion } from "framer-motion";
import { 
  Search, Filter, ShoppingCart, GraduationCap, Briefcase,
  TrendingUp, DollarSign, Users, Clock, Star, CheckCircle,
  Eye, Share2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function AffiliateProgramBrowser() {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [myAffiliateLinks, setMyAffiliateLinks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [itemTypeFilter, setItemTypeFilter] = useState("all");
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [applicationPitch, setApplicationPitch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [programItems, setProgramItems] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const [allPrograms, allApplications, allLinks] = await Promise.all([
        base44.entities.AffiliateProgram.list(),
        base44.entities.AffiliateApplication.list(),
        base44.entities.AffiliateLink.list()
      ]);

      // Show all active programs + paused programs where user is already approved
      const myApps = allApplications.filter(app => app.affiliate_email === user.email);
      const myApprovedProgramIds = myApps
        .filter(app => app.status === 'approved')
        .map(app => app.program_id);
      
      const availablePrograms = allPrograms.filter(p => 
        p.status === 'active' || 
        (p.status === 'paused' && myApprovedProgramIds.includes(p.id))
      );
      
      setPrograms(availablePrograms);

      setMyApplications(myApps);

      const myLinks = allLinks.filter(link => link.affiliate_email === user.email);
      setMyAffiliateLinks(myLinks);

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

  const handleApply = (program) => {
    setSelectedProgram(program);
    setShowApplicationModal(true);
  };

  const handleSubmitApplication = async () => {
    if (!applicationPitch.trim()) {
      toast({
        title: "Required",
        description: "Please explain why you want to promote this program",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const accounts = await base44.entities.AffiliateAccount.filter({ user_email: currentUser.email });
      if (accounts.length === 0) throw new Error("Affiliate account not found");
      const account = accounts[0];

      const applicationData = {
        program_id: selectedProgram.id,
        program_name: selectedProgram.name,
        affiliate_account_id: account.id,
        affiliate_email: currentUser.email,
        affiliate_name: account.display_name || account.user_name,
        status: selectedProgram.auto_approve_affiliates ? "approved" : "pending_seller",
        pitch: applicationPitch,
        affiliate_stats: {
          total_clicks: account.total_clicks || 0,
          total_conversions: account.total_conversions || 0,
          total_earnings: account.total_earnings_cents || 0,
          audience_size: account.audience_size || 0
        }
      };

      await base44.entities.AffiliateApplication.create(applicationData);

      // Notify seller about new application
      try {
        const sellerUsers = await base44.entities.User.filter({ email: selectedProgram.seller_email });
        if (sellerUsers && sellerUsers.length > 0) {
          const seller = sellerUsers[0];
          const notifications = Array.isArray(seller.notifications) ? [...seller.notifications] : [];
          
          notifications.unshift({
            id: `app-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'affiliate_application',
            title: '🎯 New Affiliate Application',
            message: `${account.display_name || account.user_name} wants to promote your program "${selectedProgram.name}"`,
            link: createPageUrl("SellerAffiliateManagement"),
            read: false,
            created_at: new Date().toISOString(),
            metadata: { program_id: selectedProgram.id, applicant_email: currentUser.email }
          });

          await base44.entities.User.update(seller.id, {
            notifications: notifications.slice(0, 50)
          });

          // Send email notification
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Affiliate",
            to: selectedProgram.seller_email,
            subject: `New Affiliate Application for ${selectedProgram.name}`,
            body: `Hello,\n\n${account.display_name || account.user_name} has applied to promote your program "${selectedProgram.name}".\n\nReview their application in your Seller Dashboard.`
          });
        }
      } catch (error) {
        console.error("Error notifying seller:", error);
      }

      toast({
        title: "Application Submitted! 🎉",
        description: "The seller will review your application soon"
      });

      setShowApplicationModal(false);
      setApplicationPitch("");
      setSelectedProgram(null);
      await loadData();

    } catch (error) {
      console.error("Error applying:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit application",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleViewDetails = async (program) => {
    setSelectedProgram(program);
    
    try {
      const [products, courses, jobs] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      const items = [
        ...products.filter(p => (p.affiliate_program_ids || []).includes(program.id)).map(p => ({
          ...p,
          type: 'product',
          icon: ShoppingCart,
          detailUrl: createPageUrl("ProductDetail") + "?id=" + p.id
        })),
        ...courses.filter(c => (c.affiliate_program_ids || []).includes(program.id)).map(c => ({
          ...c,
          type: 'course',
          icon: GraduationCap,
          detailUrl: createPageUrl("CourseDetail") + "?id=" + c.id
        })),
        ...jobs.filter(j => (j.affiliate_program_ids || []).includes(program.id)).map(j => ({
          ...j,
          type: 'job',
          icon: Briefcase,
          detailUrl: createPageUrl("JobDetail") + "?id=" + j.id
        }))
      ];

      setProgramItems(items);
      setShowDetailModal(true);
    } catch (error) {
      console.error("Error loading program items:", error);
      toast({
        title: "Error",
        description: "Failed to load program details",
        variant: "destructive"
      });
    }
  };

  const getAffiliateLink = (item) => {
    // FIXED: Refresh check for affiliate links
    const link = myAffiliateLinks.find(l => 
      l.item_id === item.id &&
      l.item_type === item.type &&
      l.active
    );
    
    if (link) {
      return `${window.location.origin}${item.detailUrl}&ref=${link.code}`;
    }
    
    return null;
  };

  const handleCopyAffiliateLink = async (item) => {
    const affiliateLink = getAffiliateLink(item);
    
    if (!affiliateLink) {
      toast({
        title: "No Affiliate Link",
        description: "Please create an affiliate link for this item in Affiliate Hub", // Changed: Updated description
        variant: "destructive"
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(affiliateLink);
      toast({
        title: "Link Copied!",
        description: "Affiliate link copied to clipboard"
      });
    } catch (error) {
      toast({
        title: "Failed to Copy",
        description: "Please copy the link manually",
        variant: "destructive"
      });
    }
  };

  const isApprovedForProgram = (programId) => {
    return myApplications.some(app => 
      app.program_id === programId && app.status === 'approved'
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading programs...</p>
        </div>
      </div>
    );
  }

  const filteredPrograms = programs.filter(p => {
    const matchesSearch = !searchTerm || 
      p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = itemTypeFilter === "all" || p.item_type === itemTypeFilter;
    
    return matchesSearch && matchesType;
  });

  const hasApplied = (programId) => {
    return myApplications.some(a => a.program_id === programId);
  };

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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Browse Affiliate Programs
              </h1>
              <p className="text-slate-600 mt-1">
                {filteredPrograms.length} programs available
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="search"
                placeholder="Search programs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={itemTypeFilter} onValueChange={setItemTypeFilter}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="product">Products</SelectItem>
                <SelectItem value="course">Courses</SelectItem>
                <SelectItem value="job">Jobs</SelectItem>
                <SelectItem value="general">General</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {filteredPrograms.length === 0 ? (
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium mb-2">No programs found</p>
              <p className="text-sm text-slate-500">
                Try adjusting your filters or check back later
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPrograms.map((program, idx) => {
              const applied = hasApplied(program.id);
              
              return (
                <motion.div
                  key={program.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="border-0 shadow-xl hover:shadow-2xl transition-all h-full flex flex-col">
                    <CardHeader>
                      <div className="flex items-start justify-between mb-2">
                        <Badge className="bg-emerald-100 text-emerald-700">
                          Earn {getCommissionDisplay(program)} Commission
                        </Badge>
                        <div className="flex gap-2">
                          <Badge variant="outline" className="capitalize">
                            {program.item_type}
                          </Badge>
                          {program.status === 'paused' && (
                            <Badge className="bg-amber-100 text-amber-700">
                              Paused
                            </Badge>
                          )}
                        </div>
                      </div>
                      <CardTitle className="text-xl">{program.name}</CardTitle>
                      {program.status === 'paused' && (
                        <p className="text-xs text-amber-600 mt-2">
                          ⏸️ This program is temporarily paused by the seller
                        </p>
                      )}
                    </CardHeader>
                    
                    <CardContent className="flex-1 flex flex-col">
                      <p className="text-sm text-slate-600 mb-4 line-clamp-3 flex-grow">
                        {program.description || "No description available"}
                      </p>

                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <p className="text-xs text-blue-600">Cookie Window</p>
                          </div>
                          <p className="font-bold text-blue-900">{program.cookie_window_days} days</p>
                        </div>
                        
                        <div className="p-3 bg-purple-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="w-4 h-4 text-purple-600" />
                            <p className="text-xs text-purple-600">Affiliates</p>
                          </div>
                          <p className="font-bold text-purple-900">{program.active_affiliates_count || 0}</p>
                        </div>
                      </div>

                      {program.requirements && Object.keys(program.requirements).length > 0 && (
                        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-xs font-semibold text-amber-900 mb-1">Requirements:</p>
                          {program.requirements.min_audience_size && (
                            <p className="text-xs text-amber-800">
                              • Min audience: {program.requirements.min_audience_size}
                            </p>
                          )}
                          {program.requirements.experience_level && (
                            <p className="text-xs text-amber-800 capitalize">
                              • Level: {program.requirements.experience_level}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleViewDetails(program)}
                          variant="outline"
                          className="flex-1"
                        >
                          View Details
                        </Button>
                        <Button
                          onClick={() => handleApply(program)}
                          disabled={applied || program.status === 'paused'}
                          className={`flex-1 ${applied || program.status === 'paused'
                            ? 'bg-slate-300 cursor-not-allowed' 
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600'
                          }`}
                        >
                          {applied ? (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Applied
                            </>
                          ) : program.status === 'paused' ? (
                            'Applications Paused'
                          ) : (
                            'Apply Now'
                          )}
                        </Button>
                      </div>

                      <p className="text-xs text-slate-500 text-center mt-2">
                        By {program.seller_name || program.seller_email}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {selectedProgram && (
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedProgram.name}</DialogTitle>
              <Badge className="bg-emerald-100 text-emerald-700 w-fit mt-2">
                Earn {getCommissionDisplay(selectedProgram)} Commission
              </Badge>
            </DialogHeader>

            <div className="space-y-6 py-4">
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">About This Program</h3>
                <p className="text-slate-600">{selectedProgram.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <p className="text-sm text-blue-600">Cookie Window</p>
                  <p className="font-bold text-blue-900">{selectedProgram.cookie_window_days} days</p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <Users className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                  <p className="text-sm text-purple-600">Affiliates</p>
                  <p className="font-bold text-purple-900">{selectedProgram.active_affiliates_count || 0}</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <DollarSign className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-sm text-green-600">Conversions</p>
                  <p className="font-bold text-green-900">{selectedProgram.total_conversions || 0}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 mb-3">
                  Items You Can Promote ({programItems.length})
                </h3>
                {programItems.length === 0 ? (
                  <p className="text-slate-600 text-sm">No items in this program yet</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {programItems.map((item, idx) => {
                      const Icon = item.icon;
                      const hasAffiliateLink = getAffiliateLink(item) !== null;
                      const isApproved = isApprovedForProgram(selectedProgram.id);

                      return (
                        <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-emerald-300 transition-all">
                          <div className="flex items-start gap-3 mb-3">
                            <Icon className="w-5 h-5 text-indigo-600 mt-1 flex-shrink-0" />
                            <div className="flex-1">
                              <button
                                onClick={() => window.open(item.detailUrl, '_blank')}
                                className="font-semibold text-slate-900 hover:text-emerald-600 text-left transition-colors"
                              >
                                {item.name || item.title}
                              </button>
                              <div className="flex items-center gap-2 mt-1">
                                <p className="text-xs text-slate-600 capitalize">{item.type}</p>
                                {item.price && (
                                  <>
                                    <span className="text-xs text-slate-400">•</span>
                                    <p className="text-sm font-bold text-emerald-600">
                                      ${(item.price / 100).toFixed(2)}
                                    </p>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {isApproved && (
                            <div className="flex gap-2">
                              <Button
                                onClick={() => window.open(item.detailUrl, '_blank')}
                                size="sm"
                                variant="outline"
                                className="flex-1"
                              >
                                <Eye className="w-4 h-4 mr-2" />
                                View Item
                              </Button>
                              <Button
                                onClick={() => handleCopyAffiliateLink(item)}
                                size="sm"
                                className={`flex-1 ${hasAffiliateLink ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-400'}`}
                                disabled={!hasAffiliateLink}
                              >
                                <Share2 className="w-4 h-4 mr-2" />
                                {hasAffiliateLink ? 'Copy Link' : 'No Link Yet'}
                              </Button>
                            </div>
                          )}

                          {!isApproved && (
                            <p className="text-xs text-amber-600 mt-2">
                              Apply to this program to get affiliate links
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedProgram.terms && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <h3 className="font-semibold text-slate-900 mb-2">Terms & Conditions</h3>
                  <p className="text-sm text-slate-600 whitespace-pre-line">{selectedProgram.terms}</p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowDetailModal(false)}
              >
                Close
              </Button>
              {!hasApplied(selectedProgram.id) && (
                <Button
                  onClick={() => {
                    setShowDetailModal(false);
                    handleApply(selectedProgram);
                  }}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600"
                >
                  Apply to This Program
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {selectedProgram && (
        <Dialog open={showApplicationModal} onOpenChange={setShowApplicationModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">Apply to {selectedProgram.name}</DialogTitle>
              <p className="text-sm text-slate-600 mt-2">
                Earn {getCommissionDisplay(selectedProgram)} commission on every sale!
              </p>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>💡 Tip:</strong> Tell the seller why you're a perfect fit to promote their {selectedProgram.item_type}. 
                  Mention your audience, promotional channels, and relevant experience.
                </p>
              </div>

              <div>
                <Label htmlFor="pitch" className="text-base font-semibold">
                  Why do you want to promote this? *
                </Label>
                <Textarea
                  id="pitch"
                  value={applicationPitch}
                  onChange={(e) => setApplicationPitch(e.target.value)}
                  placeholder="Explain your promotional strategy, audience fit, and why you're interested..."
                  className="mt-2 min-h-32"
                  required
                />
              </div>

              {selectedProgram.terms && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-xs font-semibold text-slate-700 mb-2">Program Terms:</p>
                  <p className="text-xs text-slate-600">{selectedProgram.terms}</p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowApplicationModal(false);
                  setApplicationPitch("");
                  setSelectedProgram(null);
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitApplication}
                disabled={isSubmitting}
                className="bg-gradient-to-r from-emerald-600 to-teal-600"
              >
                {isSubmitting ? "Submitting..." : "Submit Application"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}