
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Package, GraduationCap, Briefcase, Link as LinkIcon, Loader2, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { createPageUrl } from "@/utils";

export default function ProgramItemManager({ program, onUpdate }) {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    loadItems();
  }, [program]);

  const loadItems = async () => {
    // FIXED: Check if program exists before loading
    if (!program || !program.seller_email) {
      console.log("⚠️ Program not loaded yet, skipping item load");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [allProducts, allCourses, allJobs] = await Promise.all([
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      const userProducts = allProducts.filter(p => p.created_by === program.seller_email);
      const userCourses = allCourses.filter(c => c.created_by === program.seller_email);
      const userJobs = allJobs.filter(j => j.created_by === program.seller_email);

      const allItems = [
        ...userProducts.map(p => ({ ...p, type: 'product', icon: Package })),
        ...userCourses.map(c => ({ ...c, type: 'course', icon: GraduationCap })),
        ...userJobs.map(j => ({ ...j, type: 'job', icon: Briefcase }))
      ];

      const itemsAlreadyInProgram = allItems.filter(item =>
        (item.affiliate_program_ids || []).includes(program.id)
      );

      setItems(allItems);
      setSelectedItems(itemsAlreadyInProgram.map(i => i.id));
    } catch (error) {
      console.error("Error loading items:", error);
      toast({
        title: "Error",
        description: "Failed to load items",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  // Auto-generate affiliate links for all approved affiliates
  const generateAffiliateLinksForNewItems = async (newItemIds) => {
    try {
      // Get all approved affiliate applications for this program
      const allApplications = await base44.entities.AffiliateApplication.list();
      const approvedAffiliates = allApplications.filter(app =>
        app.program_id === program.id &&
        app.status === 'approved'
      );

      console.log(`🔗 Generating links for ${newItemIds.length} items, ${approvedAffiliates.length} affiliates`);

      // For each approved affiliate, generate links for the new items
      for (const affiliate of approvedAffiliates) {
        for (const itemId of newItemIds) {
          const item = items.find(i => i.id === itemId);
          if (!item) continue;

          // FIXED: Check for existing link INSIDE the loop to avoid race conditions
          const existingLinks = await base44.entities.AffiliateLink.list();
          const linkExists = existingLinks.some(l =>
            l.affiliate_email === affiliate.affiliate_email &&
            l.item_id === itemId &&
            l.program_id === program.id
          );

          if (linkExists) {
            console.log(`⏭️  Link already exists for ${affiliate.affiliate_email} - ${item.name || item.title}`);
            continue; // Skip if link already exists
          }

          // Generate unique code
          const affiliateEmailPrefix = affiliate.affiliate_email.split('@')[0];
          const itemIdShort = itemId.substring(0, 6);
          const timestamp = Date.now().toString(36).slice(-3);
          const code = `${affiliateEmailPrefix}-${itemIdShort}-${timestamp}`.toUpperCase();

          // Determine detail URL
          let detailUrl = '';
          if (item.type === 'product') {
            detailUrl = createPageUrl("ProductDetail") + "?id=" + itemId;
          } else if (item.type === 'course') {
            detailUrl = createPageUrl("CourseDetail") + "?id=" + itemId;
          } else if (item.type === 'job') {
            detailUrl = createPageUrl("JobDetail") + "?id=" + itemId;
          }

          if (detailUrl) {
            const trackingUrl = `${window.location.origin}${detailUrl}&ref=${code}`;

            await base44.entities.AffiliateLink.create({
              program_id: program.id,
              affiliate_account_id: affiliate.affiliate_account_id,
              affiliate_email: affiliate.affiliate_email,
              item_id: itemId,
              item_type: item.type,
              code: code,
              landing_url: detailUrl,
              full_tracking_url: trackingUrl,
              link_type: 'standard',
              active: true
            });

            console.log(`✅ Created link for ${affiliate.affiliate_email} - ${item.name || item.title} - Code: ${code}`);
          }
        }
      }

      console.log(`✅ Generated affiliate links for ${newItemIds.length} new items`);
      return true;
    } catch (error) {
      console.error("Error generating affiliate links:", error);
      return false;
    }
  };

  const handleToggleItem = (itemId) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSave = async () => {
    setIsUpdating(true);
    try {
      // Track which items are being added (new items not previously in program)
      const previousItems = items.filter(item =>
        (item.affiliate_program_ids || []).includes(program.id)
      ).map(i => i.id);

      const newlyAddedItems = selectedItems.filter(id => !previousItems.includes(id));

      // Update each item to add/remove program ID
      for (const item of items) {
        const isSelected = selectedItems.includes(item.id);
        const currentProgramIds = item.affiliate_program_ids || [];
        const hasProgram = currentProgramIds.includes(program.id);

        if (isSelected && !hasProgram) {
          // Add program ID
          const entityName = item.type === 'product' ? 'Product' : item.type === 'course' ? 'Course' : 'Job';
          await base44.entities[entityName].update(item.id, {
            affiliate_program_ids: [...currentProgramIds, program.id],
            affiliate_enabled: true,
            affiliate_approved: program.status === 'active',
            affiliate_commission_rate: program.commission_rate_percent || 10
          });
        } else if (!isSelected && hasProgram) {
          // Remove program ID
          const entityName = item.type === 'product' ? 'Product' : item.type === 'course' ? 'Course' : 'Job';
          const updatedIds = currentProgramIds.filter(id => id !== program.id);
          await base44.entities[entityName].update(item.id, {
            affiliate_program_ids: updatedIds,
            affiliate_enabled: updatedIds.length > 0,
            affiliate_approved: updatedIds.length > 0 && program.status === 'active',
            affiliate_commission_rate: updatedIds.length > 0 ? (program.commission_rate_percent || 10) : null
          });
        }
      }

      // Auto-generate affiliate links for newly added items
      if (newlyAddedItems.length > 0 && program.status === 'active') {
        console.log(`🔗 Generating links for ${newlyAddedItems.length} new items...`);
        await generateAffiliateLinksForNewItems(newlyAddedItems);
      }

      toast({
        title: "Items Updated! ✅",
        description: `${selectedItems.length} items in this program${newlyAddedItems.length > 0 ? `. Generated ${newlyAddedItems.length} affiliate links!` : ''}`
      });

      if (onUpdate) {
        // FIXED: Wait a moment for DB to update before refreshing
        setTimeout(() => onUpdate(), 500);
      }
    } catch (error) {
      console.error("Error updating items:", error);
      toast({
        title: "Error",
        description: "Failed to update items",
        variant: "destructive"
      });
    }
    setIsUpdating(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading items...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="w-5 h-5 text-purple-600" />
          Manage Program Items
        </CardTitle>
        <p className="text-sm text-slate-600">
          Select which items affiliates can promote in this program
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-96 overflow-y-auto mb-6">
          {items.length === 0 ? (
            <div className="text-center py-8 text-slate-600">
              No items available. Create products, courses, or jobs first.
            </div>
          ) : (
            items.map(item => {
              const isSelected = selectedItems.includes(item.id);
              const Icon = item.icon;
              
              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-50 border-purple-300'
                      : 'bg-white border-slate-200 hover:border-purple-200'
                  }`}
                  onClick={() => handleToggleItem(item.id)}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleToggleItem(item.id)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-4 h-4 text-purple-600" />
                        <h4 className="font-bold text-slate-900">{item.name || item.title}</h4>
                        <Badge variant="outline" className="text-xs">
                          {item.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-2">
                        {item.description}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span>Price: ${item.price || item.budget || 0}</span>
                        {item.status && <Badge variant="outline" className="text-xs">{item.status}</Badge>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <p className="text-sm text-slate-600">
            {selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected
          </p>
          <Button
            onClick={handleSave}
            disabled={isUpdating}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            {isUpdating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        {selectedItems.length > 0 && program.status === 'active' && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-xs text-green-800">
              <LinkIcon className="w-3 h-3 inline mr-1" />
              Affiliate links will be auto-generated for all approved affiliates when you save
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
