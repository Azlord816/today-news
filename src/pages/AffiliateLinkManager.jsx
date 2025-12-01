
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Link as LinkIcon, Copy, ExternalLink, QrCode, Plus, Trash2, 
  TrendingUp, MousePointer, ShoppingCart, DollarSign, Eye, Edit,
  Download, Share2, BarChart3, AlertCircle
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AffiliateLinkManager() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [affiliateAccount, setAffiliateAccount] = useState(null);
  const [myPrograms, setMyPrograms] = useState([]);
  const [myLinks, setMyLinks] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedLink, setSelectedLink] = useState(null);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [newLink, setNewLink] = useState({
    custom_slug: "",
    campaign: "",
    source: "",
    medium: "",
    notes: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      // Check if user is an affiliate
      const accounts = await base44.entities.AffiliateAccount.filter({ 
        user_email: user.email 
      });
      
      if (!accounts || accounts.length === 0) {
        toast({
          title: "Not an Affiliate",
          description: "Please register as an affiliate first",
          variant: "destructive"
        });
        navigate(createPageUrl("AffiliateRegistration"));
        return;
      }

      const account = accounts[0];
      setAffiliateAccount(account);

      // Load approved applications to get programs
      const allApplications = await base44.entities.AffiliateApplication.filter({
        affiliate_email: user.email,
        status: "approved"
      });

      // Load programs for approved applications
      const programIds = allApplications.map(app => app.program_id);
      const allPrograms = await base44.entities.AffiliateProgram.list();
      const approvedPrograms = allPrograms.filter(p => programIds.includes(p.id));
      setMyPrograms(approvedPrograms);

      // Load ALL my links (both manual and auto-generated)
      const allLinks = await base44.entities.AffiliateLink.list();
      const myLinksData = allLinks.filter(l => l.affiliate_email === user.email);
      setMyLinks(myLinksData);

      // Load clicks for my links
      const linkIds = myLinksData.map(l => l.id);
      const allClicks = await base44.entities.AffiliateClick.list();
      const myClicksData = allClicks.filter(c => linkIds.includes(c.link_id));
      setClicks(myClicksData);

      // Load referrals
      const allReferrals = await base44.entities.AffiliateReferral.filter({
        affiliate_email: user.email
      });
      setReferrals(allReferrals);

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

  const generateTrackingCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreateLink = async () => {
    if (!selectedProgram) {
      toast({
        title: "Required",
        description: "Please select a program",
        variant: "destructive"
      });
      return;
    }

    try {
      const code = generateTrackingCode();
      const baseUrl = window.location.origin;
      
      // Determine landing page based on program
      const program = myPrograms.find(p => p.id === selectedProgram);
      let landingUrl = baseUrl;
      
      if (program.product_id) {
        landingUrl = `${baseUrl}${createPageUrl("ProductDetail")}?id=${program.product_id}`;
      }

      // Add ref parameter
      const trackingUrl = `${landingUrl}${landingUrl.includes('?') ? '&' : '?'}ref=${code}`;

      const linkData = {
        program_id: selectedProgram,
        affiliate_account_id: affiliateAccount.id,
        affiliate_email: currentUser.email,
        code: code,
        landing_url: landingUrl,
        full_tracking_url: trackingUrl,
        link_type: "standard",
        active: true,
        clicks_count: 0,
        conversions_count: 0,
        revenue_cents: 0,
        commission_cents: 0,
        metadata: {
          campaign: newLink.campaign || null,
          source: newLink.source || null,
          medium: newLink.medium || null,
          notes: newLink.notes || null
        }
      };

      if (newLink.custom_slug && newLink.custom_slug.trim()) {
        linkData.custom_slug = newLink.custom_slug.trim();
      }

      const created = await base44.entities.AffiliateLink.create(linkData);

      setMyLinks([...myLinks, created]);
      setShowCreateModal(false);
      setSelectedProgram(null);
      setNewLink({ custom_slug: "", campaign: "", source: "", medium: "", notes: "" });

      toast({
        title: "Link Created! 🎉",
        description: "Your tracking link is ready to share"
      });
    } catch (error) {
      console.error("Error creating link:", error);
      toast({
        title: "Error",
        description: "Failed to create link. Code might already exist.",
        variant: "destructive"
      });
    }
  };

  const handleCopyLink = (link) => {
    navigator.clipboard.writeText(link.full_tracking_url);
    toast({
      title: "Copied! ✅",
      description: "Link copied to clipboard"
    });
  };

  const handleGenerateQR = async (link) => {
    setSelectedLink(link);
    setShowQRModal(true);
    
    // Generate QR code using a free API
    try {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(link.full_tracking_url)}`;
      
      await base44.entities.AffiliateLink.update(link.id, {
        qr_code_url: qrUrl
      });

      setMyLinks(myLinks.map(l => 
        l.id === link.id ? { ...l, qr_code_url: qrUrl } : l
      ));
    } catch (error) {
      console.error("QR generation error:", error);
    }
  };

  const handleDeleteLink = async (linkId) => {
    if (!confirm("Delete this link? Stats will be preserved but the link will stop working.")) return;

    try {
      await base44.entities.AffiliateLink.update(linkId, { active: false });
      
      setMyLinks(myLinks.map(l => 
        l.id === linkId ? { ...l, active: false } : l
      ));

      toast({
        title: "Link Deactivated",
        description: "The link has been deactivated"
      });
    } catch (error) {
      console.error("Delete error:", error);
      toast({
        title: "Error",
        description: "Failed to deactivate link",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Calculate totals
  const totalClicks = myLinks.reduce((sum, l) => sum + (l.clicks_count || 0), 0);
  const totalConversions = myLinks.reduce((sum, l) => sum + (l.conversions_count || 0), 0);
  const totalRevenue = myLinks.reduce((sum, l) => sum + (l.revenue_cents || 0), 0) / 100;
  const totalCommission = myLinks.reduce((sum, l) => sum + (l.commission_cents || 0), 0) / 100;
  const avgConversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : 0;

  const activeLinks = myLinks.filter(l => l.active);
  const autoGeneratedLinks = myLinks.filter(l => l.item_id); // Links with item_id are auto-generated
  const manualLinks = myLinks.filter(l => !l.item_id); // Links without item_id are manually created

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <LinkIcon className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  My Tracking Links
                </h1>
                <p className="text-slate-600 mt-1">
                  {activeLinks.length} active links • {totalClicks} total clicks
                </p>
              </div>
            </div>

            <Button
              onClick={() => setShowCreateModal(true)}
              disabled={myPrograms.length === 0}
              className="bg-gradient-to-r from-blue-600 to-purple-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Link
            </Button>
          </div>

          {myPrograms.length === 0 && (
            <Card className="border-2 border-amber-200 bg-amber-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-900">No Programs Yet</p>
                    <p className="text-sm text-amber-700">
                      Apply to programs to start creating tracking links
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total Links", value: activeLinks.length, icon: LinkIcon, color: "from-blue-500 to-cyan-600" },
            { label: "Total Clicks", value: totalClicks, icon: MousePointer, color: "from-purple-500 to-pink-600" },
            { label: "Conversions", value: totalConversions, icon: ShoppingCart, color: "from-orange-500 to-red-600" },
            { label: "Conv. Rate", value: `${avgConversionRate}%`, icon: TrendingUp, color: "from-green-500 to-emerald-600" },
            { label: "Commission", value: `$${totalCommission.toFixed(2)}`, icon: DollarSign, color: "from-emerald-500 to-teal-600" }
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center`}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Auto-Generated Links Section */}
        {autoGeneratedLinks.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-2xl font-bold text-slate-900">🤖 Auto-Generated Links</h2>
              <Badge className="bg-emerald-100 text-emerald-700">
                {autoGeneratedLinks.length} links
              </Badge>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              These links were automatically created when your affiliate applications were approved
            </p>
            
            <div className="space-y-4">
              {autoGeneratedLinks.map((link, idx) => {
                const program = myPrograms.find(p => p.id === link.program_id);
                const convRate = link.clicks_count > 0 
                  ? ((link.conversions_count / link.clicks_count) * 100).toFixed(1) 
                  : 0;

                return (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className={`border-2 border-emerald-200 ${!link.active ? 'opacity-60' : ''}`}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-bold text-slate-900">
                                {link.code}
                              </h3>
                              <Badge className="bg-emerald-100 text-emerald-700">Auto-Generated</Badge>
                              {link.active ? (
                                <Badge className="bg-green-100 text-green-700">Active</Badge>
                              ) : (
                                <Badge className="bg-slate-100 text-slate-700">Inactive</Badge>
                              )}
                              <Badge variant="outline" className="capitalize">{link.item_type}</Badge>
                            </div>

                            {program && (
                              <p className="text-sm text-slate-600 mb-3">
                                Program: <span className="font-semibold">{program.name}</span>
                              </p>
                            )}

                            {/* Tracking URL */}
                            <div className="bg-emerald-50 p-3 rounded-lg mb-4 border-2 border-emerald-200">
                              <p className="text-xs text-emerald-700 font-semibold mb-1">Your Tracking Link:</p>
                              <div className="flex items-center justify-between">
                                <code className="text-sm text-slate-700 break-all flex-1">
                                  {link.full_tracking_url}
                                </code>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleCopyLink(link)}
                                  className="ml-2 flex-shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-5 gap-3">
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-blue-600 mb-1">Clicks</p>
                                <p className="text-xl font-bold text-blue-900">{link.clicks_count || 0}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-purple-600 mb-1">Conversions</p>
                                <p className="text-xl font-bold text-purple-900">{link.conversions_count || 0}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-green-600 mb-1">Conv. Rate</p>
                                <p className="text-xl font-bold text-green-900">{convRate}%</p>
                              </div>
                              <div className="p-3 bg-orange-50 rounded-lg">
                                <p className="text-xs text-orange-600 mb-1">Revenue</p>
                                <p className="text-xl font-bold text-orange-900">
                                  ${((link.revenue_cents || 0) / 100).toFixed(0)}
                                </p>
                              </div>
                              <div className="p-3 bg-emerald-50 rounded-lg">
                                <p className="text-xs text-emerald-600 mb-1">Commission</p>
                                <p className="text-xl font-bold text-emerald-900">
                                  ${((link.commission_cents || 0) / 100).toFixed(2)}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs text-slate-500 mt-3">
                              Created: {format(new Date(link.created_date), 'MMM d, yyyy')}
                              {link.last_clicked_at && ` • Last click: ${format(new Date(link.last_clicked_at), 'MMM d, yyyy')}`}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateQR(link)}
                            >
                              <QrCode className="w-4 h-4 mr-1" />
                              QR
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(link.landing_url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Manual Links Section */}
        {manualLinks.length > 0 && (
          <div className={autoGeneratedLinks.length > 0 ? "mb-8" : ""}> {/* Add margin bottom if previous section exists */}
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-2xl font-bold text-slate-900">📝 Custom Links</h2>
              <Badge className="bg-blue-100 text-blue-700">
                {manualLinks.length} links
              </Badge>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Links you created manually with custom settings
            </p>

            <div className="space-y-4">
              {manualLinks.map((link, idx) => {
                const program = myPrograms.find(p => p.id === link.program_id);
                const convRate = link.clicks_count > 0 
                  ? ((link.conversions_count / link.clicks_count) * 100).toFixed(1) 
                  : 0;

                return (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card className={`border-0 shadow-xl ${!link.active ? 'opacity-60' : ''}`}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-bold text-slate-900">
                                {link.code}
                              </h3>
                              {link.active ? (
                                <Badge className="bg-green-100 text-green-700">Active</Badge>
                              ) : (
                                <Badge className="bg-slate-100 text-slate-700">Inactive</Badge>
                              )}
                              {link.custom_slug && (
                                <Badge variant="outline">{link.custom_slug}</Badge>
                              )}
                            </div>

                            {program && (
                              <p className="text-sm text-slate-600 mb-3">
                                Program: <span className="font-semibold">{program.name}</span>
                              </p>
                            )}

                            {/* Tracking URL */}
                            <div className="bg-slate-50 p-3 rounded-lg mb-4">
                              <div className="flex items-center justify-between">
                                <code className="text-sm text-slate-700 break-all flex-1">
                                  {link.full_tracking_url}
                                </code>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleCopyLink(link)}
                                  className="ml-2 flex-shrink-0"
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-5 gap-3">
                              <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-xs text-blue-600 mb-1">Clicks</p>
                                <p className="text-xl font-bold text-blue-900">{link.clicks_count || 0}</p>
                              </div>
                              <div className="p-3 bg-purple-50 rounded-lg">
                                <p className="text-xs text-purple-600 mb-1">Conversions</p>
                                <p className="text-xl font-bold text-purple-900">{link.conversions_count || 0}</p>
                              </div>
                              <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-xs text-green-600 mb-1">Conv. Rate</p>
                                <p className="text-xl font-bold text-green-900">{convRate}%</p>
                              </div>
                              <div className="p-3 bg-orange-50 rounded-lg">
                                <p className="text-xs text-orange-600 mb-1">Revenue</p>
                                <p className="text-xl font-bold text-orange-900">
                                  ${((link.revenue_cents || 0) / 100).toFixed(0)}
                                </p>
                              </div>
                              <div className="p-3 bg-emerald-50 rounded-lg">
                                <p className="text-xs text-emerald-600 mb-1">Commission</p>
                                <p className="text-xl font-bold text-emerald-900">
                                  ${((link.commission_cents || 0) / 100).toFixed(2)}
                                </p>
                              </div>
                            </div>

                            {/* Metadata */}
                            {link.metadata && (link.metadata.campaign || link.metadata.source || link.metadata.medium) && (
                              <div className="mt-3 flex gap-2 text-xs">
                                {link.metadata.campaign && (
                                  <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded">
                                    📢 {link.metadata.campaign}
                                  </span>
                                )}
                                {link.metadata.source && (
                                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded">
                                    📍 {link.metadata.source}
                                  </span>
                                )}
                                {link.metadata.medium && (
                                  <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded">
                                    📱 {link.metadata.medium}
                                  </span>
                                )}
                              </div>
                            )}

                            <p className="text-xs text-slate-500 mt-3">
                              Created: {format(new Date(link.created_date), 'MMM d, yyyy')}
                              {link.last_clicked_at && ` • Last click: ${format(new Date(link.last_clicked_at), 'MMM d, yyyy')}`}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateQR(link)}
                            >
                              <QrCode className="w-4 h-4 mr-1" />
                              QR
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(link.landing_url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                            {link.active && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteLink(link.id)}
                                className="text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {myLinks.length === 0 && (
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <LinkIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600 font-medium mb-4">No tracking links yet</p>
              <p className="text-sm text-slate-500 mb-6">
                Links will be automatically generated when your affiliate applications are approved, or you can create custom links manually
              </p>
              <Button
                onClick={() => setShowCreateModal(true)}
                disabled={myPrograms.length === 0}
                className="bg-gradient-to-r from-blue-600 to-purple-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Custom Link
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Link Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">Create Tracking Link</DialogTitle>
            <DialogDescription>
              Generate a unique link to track clicks and conversions
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label className="text-base font-semibold">Select Program *</Label>
              <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Choose a program..." />
                </SelectTrigger>
                <SelectContent>
                  {myPrograms.map(program => (
                    <SelectItem key={program.id} value={program.id}>
                      {program.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Custom Slug (optional)</Label>
              <Input
                value={newLink.custom_slug}
                onChange={(e) => setNewLink({...newLink, custom_slug: e.target.value})}
                placeholder="my-custom-link"
                className="mt-2"
              />
              <p className="text-xs text-slate-500 mt-1">
                Leave empty to use auto-generated code
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label>Campaign</Label>
                <Input
                  value={newLink.campaign}
                  onChange={(e) => setNewLink({...newLink, campaign: e.target.value})}
                  placeholder="summer-sale"
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Source</Label>
                <Input
                  value={newLink.source}
                  onChange={(e) => setNewLink({...newLink, source: e.target.value})}
                  placeholder="instagram"
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Medium</Label>
                <Input
                  value={newLink.medium}
                  onChange={(e) => setNewLink({...newLink, medium: e.target.value})}
                  placeholder="social"
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                value={newLink.notes}
                onChange={(e) => setNewLink({...newLink, notes: e.target.value})}
                placeholder="Internal notes about this link..."
                className="mt-2"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                setSelectedProgram(null);
                setNewLink({ custom_slug: "", campaign: "", source: "", medium: "", notes: "" });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateLink}
              className="bg-gradient-to-r from-blue-600 to-purple-600"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Code Modal */}
      {selectedLink && (
        <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>QR Code</DialogTitle>
              <DialogDescription>
                Scan this code to visit your tracking link
              </DialogDescription>
            </DialogHeader>

            <div className="py-6">
              {selectedLink.qr_code_url ? (
                <div className="text-center">
                  <img 
                    src={selectedLink.qr_code_url} 
                    alt="QR Code"
                    className="mx-auto border-2 border-slate-200 rounded-lg"
                  />
                  <Button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = selectedLink.qr_code_url;
                      link.download = `qr-${selectedLink.code}.png`;
                      link.click();
                    }}
                    className="mt-4"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download QR Code
                  </Button>
                </div>
              ) : (
                <p className="text-center text-slate-600">Generating QR code...</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
