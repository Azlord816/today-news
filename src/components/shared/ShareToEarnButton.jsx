import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Loader2, Check, Clock, X, Copy, Share2 } from "lucide-react";
import AffiliateApplicationModal from "./AffiliateApplicationModal";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ShareToEarnButton({ item, itemType, currentUser }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [existingApplication, setExistingApplication] = useState(null);

  const checkExistingApplication = useCallback(async () => {
    if (!currentUser || !item?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const allAffiliates = await base44.entities.Affiliate.list();
      const myApplication = allAffiliates.find(
        a => a.affiliate_email === currentUser.email && 
             a.item_id === item.id &&
             a.item_type === itemType
      );
      
      setExistingApplication(myApplication);
    } catch (error) {
      console.error("Error checking application:", error);
    }
    setIsLoading(false);
  }, [currentUser?.email, item?.id, itemType]);

  useEffect(() => {
    checkExistingApplication();
  }, [checkExistingApplication]);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    // If approved, show share modal with affiliate link
    if (existingApplication && existingApplication.status === 'approved') {
      setShowShareModal(true);
      return;
    }

    // Check if user is registered as affiliate
    if (!currentUser?.affiliate_registered) {
      toast({
        title: "Registration Required",
        description: "Please complete affiliate registration first"
      });
      
      const returnUrl = window.location.href;
      navigate(createPageUrl("AffiliateRegistration") + `?returnUrl=${encodeURIComponent(returnUrl)}`);
      return;
    }

    // If already registered, show application modal
    setShowModal(true);
  };

  const handleApplicationSuccess = useCallback(() => {
    setShowModal(false);
    toast({
      title: "Application Submitted!",
      description: "The seller will review your application soon."
    });
    checkExistingApplication();
  }, [toast, checkExistingApplication]);

  const getAffiliateLink = () => {
    if (!existingApplication?.referral_code) return "";
    
    const baseUrl = window.location.origin;
    let detailPage = "";
    
    if (itemType === "product") {
      detailPage = createPageUrl("ProductDetail");
    } else if (itemType === "course") {
      detailPage = createPageUrl("CourseDetail");
    } else if (itemType === "job") {
      detailPage = createPageUrl("JobDetail");
    }
    
    return `${baseUrl}${detailPage}?id=${item.id}&ref=${existingApplication.referral_code}`;
  };

  const copyAffiliateLink = () => {
    const link = getAffiliateLink();
    navigator.clipboard.writeText(link);
    toast({
      title: "Link Copied!",
      description: "Share this link to earn commissions"
    });
  };

  const shareToSocial = (platform) => {
    const link = getAffiliateLink();
    const title = item.name || item.title;
    
    let shareUrl = "";
    
    switch(platform) {
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
        break;
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}&text=${encodeURIComponent(title)}`;
        break;
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`;
        break;
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${encodeURIComponent(title + ' ' + link)}`;
        break;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  if (!currentUser || !item?.affiliate_enabled || !item?.affiliate_approved) {
    return null;
  }

  const isOwner = item.created_by === currentUser.email;
  if (isOwner) return null;

  if (isLoading) {
    return (
      <Badge className="bg-slate-100 text-slate-400">
        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
        Checking...
      </Badge>
    );
  }

  if (existingApplication) {
    if (existingApplication.status === 'approved') {
      return (
        <>
          <Badge
            onClick={handleClick}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold shadow-lg cursor-pointer hover:shadow-xl transition-all"
          >
            <Share2 className="w-4 h-4 mr-1" />
            Share & Earn {item.affiliate_commission_rate}%
          </Badge>

          <Dialog open={showShareModal} onOpenChange={setShowShareModal}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="text-2xl flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-emerald-600" />
                  Your Affiliate Link
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="bg-emerald-50 p-4 rounded-lg">
                  <p className="text-sm text-emerald-700 mb-2">Earn {item.affiliate_commission_rate}% on every sale!</p>
                  <p className="text-xs text-emerald-600">Your referral code: <span className="font-mono font-bold">{existingApplication.referral_code}</span></p>
                </div>

                <div>
                  <Label className="text-sm font-semibold mb-2 block">Your Affiliate Link:</Label>
                  <div className="flex gap-2">
                    <Input
                      value={getAffiliateLink()}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button onClick={copyAffiliateLink} variant="outline">
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-semibold mb-2 block">Share on Social Media:</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button onClick={() => shareToSocial("facebook")} variant="outline" className="justify-start">
                      📘 Facebook
                    </Button>
                    <Button onClick={() => shareToSocial("twitter")} variant="outline" className="justify-start">
                      🐦 Twitter
                    </Button>
                    <Button onClick={() => shareToSocial("linkedin")} variant="outline" className="justify-start">
                      💼 LinkedIn
                    </Button>
                    <Button onClick={() => shareToSocial("whatsapp")} variant="outline" className="justify-start">
                      💬 WhatsApp
                    </Button>
                  </div>
                </div>

                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-xs text-blue-700">
                    💡 Tip: Share this link on your social media, blog, or with friends. You'll earn commission on every purchase made through your link!
                  </p>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </>
      );
    } else if (existingApplication.status === 'pending') {
      return (
        <Badge className="bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold shadow-lg">
          <Clock className="w-4 h-4 mr-1" />
          Application Pending
        </Badge>
      );
    } else if (existingApplication.status === 'rejected') {
      return (
        <Badge className="bg-gradient-to-r from-red-500 to-rose-600 text-white font-bold shadow-lg">
          <X className="w-4 h-4 mr-1" />
          Application Rejected
        </Badge>
      );
    }
  }

  return (
    <>
      <Badge
        onClick={handleClick}
        className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold shadow-lg cursor-pointer hover:shadow-xl transition-all"
      >
        <TrendingUp className="w-4 h-4 mr-1" />
        Share to Earn {item.affiliate_commission_rate}%
      </Badge>

      {showModal && (
        <AffiliateApplicationModal
          item={item}
          itemType={itemType}
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSuccess={handleApplicationSuccess}
        />
      )}
    </>
  );
}