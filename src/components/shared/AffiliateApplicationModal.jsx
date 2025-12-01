import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { TrendingUp, Loader2 } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function AffiliateApplicationModal({ item, itemType, isOpen, onClose, onSuccess }) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [affiliateAccount, setAffiliateAccount] = useState(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(true);
  const [motivation, setMotivation] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadAffiliateAccount();
    }
  }, [isOpen]);

  const loadAffiliateAccount = async () => {
    setIsLoadingAccount(true);
    try {
      const currentUser = await base44.auth.me();
      const accounts = await base44.entities.AffiliateAccount.list();
      const myAccount = accounts.find(a => a.user_email === currentUser.email && a.status === 'active');
      setAffiliateAccount(myAccount);
    } catch (error) {
      console.error("Error loading affiliate account:", error);
    }
    setIsLoadingAccount(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!motivation.trim() || motivation.trim().length < 20) {
      toast({
        title: "Motivation Required",
        description: "Please provide a motivation with at least 20 characters",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const currentUser = await base44.auth.me();

      if (!affiliateAccount) {
        toast({
          title: "Registration Required",
          description: "Please register as an affiliate first",
          variant: "destructive"
        });
        setIsSubmitting(false);
        window.location.href = createPageUrl("AffiliateRegistration");
        return;
      }

      // Find the program for this item
      const programId = item.affiliate_program_ids && item.affiliate_program_ids.length > 0
        ? item.affiliate_program_ids[0]
        : null;

      if (!programId) {
        toast({
          title: "No Program Found",
          description: "This item doesn't have an active affiliate program",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }

      const programs = await base44.entities.AffiliateProgram.list();
      const program = programs.find(p => p.id === programId);

      if (!program) {
        toast({
          title: "Program Not Found",
          description: "The affiliate program could not be found",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }

      // Check for existing application
      const existingApplications = await base44.entities.AffiliateApplication.list();
      const existingApp = existingApplications.find(
        app => app.program_id === programId &&
               app.affiliate_account_id === affiliateAccount.id &&
               ['pending_seller', 'pending_admin', 'approved'].includes(app.status)
      );

      if (existingApp) {
        toast({
          title: "Already Applied",
          description: "You have already applied or been approved for this program",
        });
        setIsSubmitting(false);
        onClose();
        return;
      }

      // Create application
      await base44.entities.AffiliateApplication.create({
        program_id: programId,
        program_name: program.name || item.name || item.title,
        affiliate_account_id: affiliateAccount.id,
        affiliate_email: currentUser.email,
        affiliate_name: currentUser.full_name,
        status: "pending_seller",
        pitch: motivation,
        affiliate_stats: {
          total_clicks: affiliateAccount.total_clicks || 0,
          total_conversions: affiliateAccount.total_conversions || 0,
          total_earnings: affiliateAccount.total_earnings_cents || 0,
          audience_size: affiliateAccount.audience_size || 0
        }
      });

      toast({
        title: "Application Submitted! 🎉",
        description: "The seller will review your application soon"
      });

      if (onSuccess) {
        onSuccess();
      }
      
      setMotivation("");
      onClose();

    } catch (error) {
      console.error("Error submitting application:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit application",
        variant: "destructive"
      });
    }

    setIsSubmitting(false);
  };

  if (!item) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Apply as Affiliate
          </DialogTitle>
          <DialogDescription>
            {item.name || item.title} • Earn {item.affiliate_commission_rate || 10}% commission
          </DialogDescription>
        </DialogHeader>

        {isLoadingAccount ? (
          <div className="py-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600">Loading your affiliate account...</p>
          </div>
        ) : !affiliateAccount ? (
          <div className="py-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-amber-900">
                You need to register as an affiliate first before applying to promote items.
              </p>
            </div>
            <Button
              onClick={() => {
                window.location.href = createPageUrl("AffiliateRegistration");
              }}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600"
            >
              Register as Affiliate
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div>
              <Label htmlFor="motivation" className="text-sm font-semibold">
                Why do you want to promote this {itemType}? *
              </Label>
              <Textarea
                id="motivation"
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Tell us about your audience, marketing channels, and why you're a good fit..."
                className="mt-2 min-h-24"
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !motivation.trim()}
                className="bg-gradient-to-r from-emerald-600 to-teal-600"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Application'
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}