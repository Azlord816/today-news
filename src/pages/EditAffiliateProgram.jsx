import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { 
  TrendingUp, ArrowLeft, Save, Trash2, Loader2, 
  Package, GraduationCap, Briefcase, AlertTriangle 
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { AffiliateNotifications } from "@/components/shared/NotificationService";

export default function EditAffiliateProgram() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [program, setProgram] = useState(null);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const programId = urlParams.get("id");

      if (!programId) {
        toast({
          title: "Error",
          description: "No program ID provided",
          variant: "destructive"
        });
        navigate(createPageUrl("SellerAffiliateManagement"));
        return;
      }

      const programs = await base44.entities.AffiliateProgram.list();
      const foundProgram = programs.find(p => p.id === programId);

      if (!foundProgram) {
        toast({
          title: "Not Found",
          description: "Program not found",
          variant: "destructive"
        });
        navigate(createPageUrl("SellerAffiliateManagement"));
        return;
      }

      const user = await base44.auth.me();
      if (foundProgram.seller_email !== user.email && user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "You don't have permission to edit this program",
          variant: "destructive"
        });
        navigate(createPageUrl("SellerAffiliateManagement"));
        return;
      }

      setProgram(foundProgram);

      // Load seller's items
      const [products, courses, jobs] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      const sellerProducts = products.filter(p => p.created_by === user.email);
      const sellerCourses = courses.filter(c => c.created_by === user.email);
      const sellerJobs = jobs.filter(j => j.created_by === user.email);

      setItems({
        products: sellerProducts,
        courses: sellerCourses,
        jobs: sellerJobs
      });
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load program",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const generateAffiliateLinksForItem = async (itemId, itemType, itemName) => {
    try {
      console.log(`🔗 Generating affiliate links for new item: ${itemName}`);
      
      // Get all approved affiliates for this program
      const allApplications = await base44.entities.AffiliateApplication.list();
      const approvedAffiliates = allApplications.filter(app =>
        app.program_id === program.id &&
        app.status === 'approved'
      );

      console.log(`Found ${approvedAffiliates.length} approved affiliates`);

      // Generate links for each approved affiliate
      for (const affiliate of approvedAffiliates) {
        // Check if link already exists
        const existingLinks = await base44.entities.AffiliateLink.list();
        const linkExists = existingLinks.some(l =>
          l.affiliate_email === affiliate.affiliate_email &&
          l.item_id === itemId &&
          l.program_id === program.id
        );

        if (linkExists) {
          console.log(`⏭️  Link already exists for ${affiliate.affiliate_email}`);
          continue;
        }

        // Generate unique code
        const affiliateEmailPrefix = affiliate.affiliate_email.split('@')[0];
        const itemIdShort = itemId.substring(0, 6);
        const timestamp = Date.now().toString(36).slice(-3);
        const code = `${affiliateEmailPrefix}-${itemIdShort}-${timestamp}`.toUpperCase();

        // Determine detail URL
        let detailUrl = '';
        if (itemType === 'product') {
          detailUrl = createPageUrl("ProductDetail") + "?id=" + itemId;
        } else if (itemType === 'course') {
          detailUrl = createPageUrl("CourseDetail") + "?id=" + itemId;
        } else if (itemType === 'job') {
          detailUrl = createPageUrl("JobDetail") + "?id=" + itemId;
        }

        if (detailUrl) {
          const trackingUrl = `${window.location.origin}${detailUrl}&ref=${code}`;

          await base44.entities.AffiliateLink.create({
            program_id: program.id,
            affiliate_account_id: affiliate.affiliate_account_id,
            affiliate_email: affiliate.affiliate_email,
            item_id: itemId,
            item_type: itemType,
            code: code,
            landing_url: detailUrl,
            full_tracking_url: trackingUrl,
            link_type: 'standard',
            active: true
          });

          console.log(`✅ Created link for ${affiliate.affiliate_email} - Code: ${code}`);
        }
      }

      return true;
    } catch (error) {
      console.error("Error generating affiliate links:", error);
      return false;
    }
  };

  const notifyAffiliates = async (changeType, details) => {
    console.log(`\n========== NOTIFICATION START ==========`);
    console.log(`Change Type: ${changeType}`);
    console.log(`Details: ${details}`);
    console.log(`Program ID: ${program?.id}`);
    console.log(`Program Name: ${program?.name}`);

    if (!program) {
      console.error("❌ CRITICAL: No program object");
      return false;
    }

    try {
      // Step 1: Get applications
      console.log(`\n[STEP 1] Fetching applications...`);
      const allApplications = await base44.entities.AffiliateApplication.list();
      console.log(`Total applications in system: ${allApplications.length}`);
      
      const approvedAffiliates = allApplications.filter(app =>
        app.program_id === program.id &&
        app.status === 'approved'
      );
      console.log(`Approved affiliates for this program: ${approvedAffiliates.length}`);
      
      if (approvedAffiliates.length > 0) {
        console.log(`Affiliate emails:`, approvedAffiliates.map(a => a.affiliate_email));
      }

      if (approvedAffiliates.length === 0) {
        console.log("⚠️ No approved affiliates - skipping notification");
        console.log(`========== NOTIFICATION END (NO AFFILIATES) ==========\n`);
        return true;
      }

      let successCount = 0;
      let failCount = 0;

      // Step 2: Send notifications
      console.log(`\n[STEP 2] Sending notifications to ${approvedAffiliates.length} affiliates...`);
      
      for (const app of approvedAffiliates) {
        console.log(`\n  → Processing: ${app.affiliate_email}`);
        
        try {
          // FIXED: Use filter instead of list to avoid permission issues
          const users = await base44.entities.User.filter({ email: app.affiliate_email });
          
          if (!users || users.length === 0) {
            console.error(`    ❌ User entity not found`);
            failCount++;
            continue;
          }

          const user = users[0];
          console.log(`    ✓ User found (ID: ${user.id})`);

          const notifications = Array.isArray(user.notifications) ? [...user.notifications] : [];
          console.log(`    Current notifications count: ${notifications.length}`);
          
          const newNotification = {
            id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'program_update',
            title: `Update: ${program.name}`,
            message: details,
            link: createPageUrl("AffiliateDashboard"),
            read: false,
            created_at: new Date().toISOString(),
            metadata: {
              program_id: program.id,
              change_type: changeType
            }
          };

          console.log(`    Creating notification:`, newNotification);
          
          notifications.unshift(newNotification);
          const trimmedNotifications = notifications.slice(0, 50);
          
          console.log(`    Updating user entity...`);
          await base44.entities.User.update(user.id, {
            notifications: trimmedNotifications
          });
          
          console.log(`    ✅ User updated successfully`);
          successCount++;

          // Send email for critical changes
          if (['commission_decreased', 'program_paused', 'items_removed', 'items_added'].includes(changeType)) {
            console.log(`    📧 Sending email notification...`);
            try {
              await base44.integrations.Core.SendEmail({
                from_name: "TodayNews Affiliate",
                to: app.affiliate_email,
                subject: `Important: Changes to ${program.name}`,
                body: `Hello ${app.affiliate_name},\n\n${details}\n\nPlease review these changes in your Affiliate Dashboard.`
              });
              console.log(`    ✅ Email sent`);
            } catch (emailError) {
              console.error(`    ⚠️ Email failed:`, emailError.message);
            }
          }
        } catch (userError) {
          console.error(`    ❌ Error updating user:`, userError);
          failCount++;
        }
      }

      console.log(`\n[RESULT] Success: ${successCount}/${approvedAffiliates.length}`);
      console.log(`[RESULT] Failed: ${failCount}/${approvedAffiliates.length}`);
      console.log(`========== NOTIFICATION END ==========\n`);
      
      return successCount > 0;
    } catch (error) {
      console.error("❌ CRITICAL ERROR in notifyAffiliates:", error);
      console.error("Error details:", error.message);
      console.error("Error stack:", error.stack);
      console.log(`========== NOTIFICATION END (ERROR) ==========\n`);
      return false;
    }
  };

  const handleSave = async () => {
    if (!program) return;

    setIsSaving(true);
    try {
      const originalProgram = (await base44.entities.AffiliateProgram.list()).find(p => p.id === program.id);
      
      // Track changes
      const changeLog = program.change_log || [];
      let changesDetected = [];

      // Check commission changes
      if (originalProgram.commission_rate_percent !== program.commission_rate_percent) {
        const changeType = program.commission_rate_percent > originalProgram.commission_rate_percent 
          ? 'commission_increased' 
          : 'commission_decreased';
        
        changeLog.push({
          timestamp: new Date().toISOString(),
          change_type: changeType,
          old_value: { rate: originalProgram.commission_rate_percent },
          new_value: { rate: program.commission_rate_percent },
          changed_by: (await base44.auth.me()).email,
          notified_affiliates: true
        });

        changesDetected.push({
          type: changeType,
          details: `Commission rate changed from ${originalProgram.commission_rate_percent}% to ${program.commission_rate_percent}%`
        });
      }

      // Check status changes
      if (originalProgram.status !== program.status) {
        console.log(`🔄 Status changed from ${originalProgram.status} to ${program.status}`);
        
        if (program.status === 'paused') {
          changeLog.push({
            timestamp: new Date().toISOString(),
            change_type: 'program_paused',
            changed_by: (await base44.auth.me()).email,
            notified_affiliates: true
          });

          changesDetected.push({
            type: 'program_paused',
            details: `The affiliate program "${program.name}" has been paused. No new promotions can be started, but existing links remain active.`
          });
        } else if (program.status === 'active' && originalProgram.status === 'paused') {
          changeLog.push({
            timestamp: new Date().toISOString(),
            change_type: 'program_resumed',
            changed_by: (await base44.auth.me()).email,
            notified_affiliates: true
          });

          changesDetected.push({
            type: 'program_resumed',
            details: `Great news! The affiliate program "${program.name}" has been resumed and is now active again.`
          });
        } else if (program.status === 'active' && originalProgram.status === 'draft') {
          changeLog.push({
            timestamp: new Date().toISOString(),
            change_type: 'program_activated',
            changed_by: (await base44.auth.me()).email,
            notified_affiliates: true
          });

          changesDetected.push({
            type: 'program_activated',
            details: `The affiliate program "${program.name}" is now active! Start promoting and earning commissions.`
          });
        }
      }

      // Update program with change log
      await base44.entities.AffiliateProgram.update(program.id, {
        ...program,
        change_log: changeLog
      });

      console.log(`📊 Changes detected: ${changesDetected.length}`);
      
      // Notify affiliates of critical changes
      console.log(`\n🔔 Sending notifications for ${changesDetected.length} changes`);
      const user = await base44.auth.me();
      for (const change of changesDetected) {
        console.log(`\n📢 Processing notification for: ${change.type}`);
        await AffiliateNotifications.programStatusChanged(program.id, program.name, change.type.replace('program_', ''), user.full_name);
      }

      console.log(`\n✅ All affiliate notifications processed`);
      
      // Also notify admin about program changes (only if current user is admin)
      if (changesDetected.length > 0) {
        console.log(`\n👨‍💼 Checking if admin notifications needed...`);
        try {
          const currentUser = await base44.auth.me();
          
          if (currentUser.role === 'admin') {
            console.log(`Current user is admin - sending notifications to all admins`);
            const allUsers = await base44.entities.User.list();
            const admins = allUsers.filter(u => u.role === 'admin');
            console.log(`Found ${admins.length} admins`);
            
            for (const admin of admins) {
              console.log(`  → Notifying admin: ${admin.email}`);
              const notifications = Array.isArray(admin.notifications) ? [...admin.notifications] : [];
              const newNotification = {
                id: `admin-notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                type: 'program_change',
                title: `Program Updated: ${program.name}`,
                message: changesDetected.map(c => c.details).join(' '),
                link: createPageUrl("AdminProgramApproval"),
                read: false,
                created_at: new Date().toISOString(),
                metadata: { program_id: program.id }
              };
              
              notifications.unshift(newNotification);
              await base44.entities.User.update(admin.id, {
                notifications: notifications.slice(0, 50)
              });
              console.log(`  ✅ Admin ${admin.email} notified`);
            }
            console.log(`✅ All admin notifications sent`);
          } else {
            console.log(`⚠️ Current user is not admin - skipping admin notifications (permission restriction)`);
          }
        } catch (error) {
          console.error("❌ Error notifying admins:", error);
        }
      }

      toast({
        title: "Success!",
        description: changesDetected.length > 0 
          ? "Program updated and affiliates notified" 
          : "Program updated successfully"
      });

      navigate(createPageUrl("SellerAffiliateManagement"));
    } catch (error) {
      console.error("Error saving program:", error);
      toast({
        title: "Error",
        description: "Failed to update program",
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  const handleToggleItem = async (itemType, itemId) => {
    const allItems = [...items.products, ...items.courses, ...items.jobs];
    const item = allItems.find(i => i.id === itemId);
    if (!item) return;

    try {
      const currentProgramIds = item.affiliate_program_ids || [];
      const isAdding = !currentProgramIds.includes(program.id);
      
      const newProgramIds = isAdding
        ? [...currentProgramIds, program.id]
        : currentProgramIds.filter(id => id !== program.id);

      // Set affiliate flags when adding/removing items
      const updateData = { affiliate_program_ids: newProgramIds };
      
      if (isAdding) {
        // When adding item to program, enable affiliate features
        updateData.affiliate_enabled = true;
        updateData.affiliate_approved = program.status === 'active';
        updateData.affiliate_commission_rate = program.commission_rate_percent || 10;
      } else {
        // When removing from program, disable if no other programs
        updateData.affiliate_enabled = newProgramIds.length > 0;
        updateData.affiliate_approved = newProgramIds.length > 0 && program.status === 'active';
        updateData.affiliate_commission_rate = newProgramIds.length > 0 ? (program.commission_rate_percent || 10) : null;
      }

      // Update item with proper entity name
      if (itemType === 'product') {
        await base44.entities.Product.update(itemId, updateData);
      } else if (itemType === 'course') {
        await base44.entities.Course.update(itemId, updateData);
      } else if (itemType === 'job') {
        await base44.entities.Job.update(itemId, updateData);
      }

      // Generate affiliate links and notify when adding items to active program
      if (isAdding && program.status === 'active') {
        console.log(`\n🔗 Item added to ACTIVE program - generating links and notifications`);
        console.log(`Item: ${item.name || item.title} (${itemType})`);
        
        await generateAffiliateLinksForItem(itemId, itemType, item.name || item.title);
        console.log(`✅ Links generated`);

        console.log(`\n📢 Notifying affiliates about new item...`);
        await AffiliateNotifications.itemsAdded(program.id, program.name, [item.name || item.title]);
        console.log(`✅ Affiliates notified\n`);
      }

      // Log change and notify when removing items
      if (!isAdding) {
        const changeLog = program.change_log || [];
        changeLog.push({
          timestamp: new Date().toISOString(),
          change_type: 'items_removed',
          old_value: { item_type: itemType, item_id: itemId },
          changed_by: (await base44.auth.me()).email,
          notified_affiliates: true
        });

        await base44.entities.AffiliateProgram.update(program.id, { change_log: changeLog });
        await AffiliateNotifications.programStatusChanged(program.id, program.name, 'items_removed', (await base44.auth.me()).full_name);
      }

      toast({
        title: isAdding ? "Item Added ✅" : "Item Removed",
        description: isAdding 
          ? program.status === 'active' 
            ? "Item added, links generated, and affiliates notified" 
            : "Item added with affiliate features enabled"
          : "Item removed and affiliates notified"
      });

      await loadData();
    } catch (error) {
      console.error("Error toggling item:", error);
      toast({
        title: "Error",
        description: "Failed to update item",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 p-4 md:p-8">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
        </div>
      </div>
    );
  }

  if (!program) return null;

  const getItemsInProgram = () => {
    const allItems = [
      ...items.products.map(p => ({ ...p, type: 'product', icon: Package })),
      ...items.courses.map(c => ({ ...c, type: 'course', icon: GraduationCap })),
      ...items.jobs.map(j => ({ ...j, type: 'job', icon: Briefcase }))
    ];
    
    return allItems.filter(item => 
      (item.affiliate_program_ids || []).includes(program.id)
    );
  };

  const getAvailableItems = () => {
    const allItems = [
      ...items.products.map(p => ({ ...p, type: 'product', icon: Package, label: p.name })),
      ...items.courses.map(c => ({ ...c, type: 'course', icon: GraduationCap, label: c.title })),
      ...items.jobs.map(j => ({ ...j, type: 'job', icon: Briefcase, label: j.title }))
    ];
    
    return allItems.filter(item => 
      !(item.affiliate_program_ids || []).includes(program.id)
    );
  };

  const itemsInProgram = getItemsInProgram();
  const availableItems = getAvailableItems();

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(createPageUrl("SellerAffiliateManagement"))}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Programs
          </Button>

          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Edit Program
              </h1>
              <p className="text-slate-600 mt-1">{program.name}</p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Program Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Program Name *</Label>
                <Input
                  value={program.name}
                  onChange={(e) => setProgram({...program, name: e.target.value})}
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Description</Label>
                <Textarea
                  value={program.description}
                  onChange={(e) => setProgram({...program, description: e.target.value})}
                  className="mt-2 min-h-24"
                />
              </div>

              <div>
                <Label>Terms & Conditions</Label>
                <Textarea
                  value={program.terms}
                  onChange={(e) => setProgram({...program, terms: e.target.value})}
                  className="mt-2 min-h-32"
                />
              </div>
            </CardContent>
          </Card>

          {/* Commission Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Commission Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Commission Type</Label>
                  <Select
                    value={program.commission_type}
                    onValueChange={(value) => setProgram({...program, commission_type: value})}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Percentage</SelectItem>
                      <SelectItem value="flat">Flat Amount</SelectItem>
                      <SelectItem value="tiered">Tiered</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {program.commission_type === 'percent' && (
                  <div>
                    <Label>Commission Rate (%)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={program.commission_rate_percent}
                      onChange={(e) => setProgram({...program, commission_rate_percent: parseFloat(e.target.value)})}
                      className="mt-2"
                    />
                    {program.change_log && program.change_log.find(c => c.change_type.includes('commission')) && (
                      <p className="text-xs text-amber-600 mt-1">
                        ⚠️ Changing commission rate will notify all active affiliates
                      </p>
                    )}
                  </div>
                )}

                {program.commission_type === 'flat' && (
                  <div>
                    <Label>Commission Amount ($)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={(program.commission_flat_cents || 0) / 100}
                      onChange={(e) => setProgram({...program, commission_flat_cents: Math.round(parseFloat(e.target.value) * 100)})}
                      className="mt-2"
                    />
                  </div>
                )}
              </div>

              <div>
                <Label>Cookie Window (days)</Label>
                <Input
                  type="number"
                  min="1"
                  max="365"
                  value={program.cookie_window_days}
                  onChange={(e) => setProgram({...program, cookie_window_days: parseInt(e.target.value)})}
                  className="mt-2"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label className="text-base">Auto-Approve Affiliates</Label>
                  <p className="text-sm text-slate-600">Automatically approve affiliate applications</p>
                </div>
                <Switch
                  checked={program.auto_approve_affiliates}
                  onCheckedChange={(checked) => setProgram({...program, auto_approve_affiliates: checked})}
                />
              </div>
            </CardContent>
          </Card>

          {/* Manage Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Items in Program</span>
                <Badge variant="outline">{itemsInProgram.length} items</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {itemsInProgram.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  <Package className="w-12 h-12 mx-auto mb-2 text-slate-400" />
                  <p>No items in this program yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {itemsInProgram.map(item => {
                    const Icon = item.icon;
                    return (
                      <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Icon className="w-5 h-5 text-emerald-600" />
                          <div>
                            <p className="font-semibold">{item.name || item.title}</p>
                            <p className="text-xs text-slate-600 capitalize">{item.type}</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleToggleItem(item.type, item.id)}
                          variant="destructive"
                          size="sm"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {availableItems.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold mb-3">Add More Items</h4>
                  <div className="space-y-2">
                    {availableItems.map(item => {
                      const Icon = item.icon;
                      return (
                        <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50">
                          <div className="flex items-center gap-3">
                            <Icon className="w-4 h-4 text-slate-600" />
                            <div>
                              <p className="text-sm font-medium">{item.label}</p>
                              <p className="text-xs text-slate-500 capitalize">{item.type}</p>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleToggleItem(item.type, item.id)}
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                          >
                            Add
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Program Status */}
          <Card>
            <CardHeader>
              <CardTitle>Program Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={program.status}
                onValueChange={(value) => setProgram({...program, status: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                </SelectContent>
              </Select>

              {program.status === 'paused' && (
                <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">Program Paused</p>
                    <p className="text-sm text-amber-700">
                      Affiliates will be notified that new applications are temporarily disabled
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex gap-4">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 h-14 bg-emerald-600 hover:bg-emerald-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}