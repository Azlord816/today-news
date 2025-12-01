import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Copy, Check, Facebook, Twitter, Linkedin, MessageCircle, TrendingUp, Link as LinkIcon } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function SocialShare({ 
  item, 
  itemType, 
  isAffiliateEnabled = false,
  commissionRate = 0,
  referralCode = null,
  onShare, 
  className = "",
  url = null,
  title = null,
  description = null
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [copiedAffiliate, setCopiedAffiliate] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  // DEBUG LOG
  useEffect(() => {
    console.log("🔍 SocialShare Debug:", {
      itemType,
      isAffiliateEnabled,
      commissionRate,
      referralCode,
      hasItem: !!item
    });
  }, [itemType, isAffiliateEnabled, commissionRate, referralCode, item]);

  const getShareUrl = () => {
    if (url) return url;
    
    if (!item || !item.id) {
      console.error("SocialShare: item or item.id is missing", item);
      return window.location.href;
    }
    
    // Generate proper detail page URL based on item type
    let pageUrl = "";
    if (itemType === "product") {
      pageUrl = window.location.origin + "/ProductDetail";
    } else if (itemType === "course") {
      pageUrl = window.location.origin + "/CourseDetail";
    } else if (itemType === "job") {
      pageUrl = window.location.origin + "/JobDetail";
    } else if (itemType === "article") {
      pageUrl = window.location.origin + "/ArticleView";
    } else {
      pageUrl = window.location.href.split('?')[0];
    }
    
    return `${pageUrl}?id=${item.id}`;
  };

  const getAffiliateUrl = () => {
    if (!referralCode) {
      console.log("❌ No referralCode provided");
      return null;
    }
    
    const baseUrl = getShareUrl();
    try {
      const urlObj = new URL(baseUrl);
      urlObj.searchParams.set('ref', referralCode);
      const finalUrl = urlObj.toString();
      console.log("✅ Affiliate URL generated:", finalUrl);
      return finalUrl;
    } catch (error) {
      console.error("Error creating affiliate URL:", error);
      return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}ref=${referralCode}`;
    }
  };

  const shareUrl = getShareUrl();
  const affiliateUrl = getAffiliateUrl();
  const shareTitle = title || item?.title || item?.name || "Check this out!";
  const shareDescription = description || item?.description || "";

  const handleCopy = (isAffiliate = false) => {
    const urlToCopy = isAffiliate && affiliateUrl ? affiliateUrl : shareUrl;
    navigator.clipboard.writeText(urlToCopy);
    
    if (isAffiliate) {
      setCopiedAffiliate(true);
      toast({
        title: "Affiliate Link Copied! 💰",
        description: "Share this link to earn commissions"
      });
      setTimeout(() => setCopiedAffiliate(false), 2000);
    } else {
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Link copied to clipboard"
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = (platform) => {
    // FIXED: Use affiliate URL if available
    // The presence of referralCode means an affiliate URL can be generated.
    const urlToShare = referralCode && affiliateUrl ? affiliateUrl : shareUrl;
    const encodedUrl = encodeURIComponent(urlToShare);
    const encodedTitle = encodeURIComponent(shareTitle);
    // const encodedDescription = encodeURIComponent(shareDescription); // Description is not used for all platforms
    let shareLink = "";
    
    switch (platform) {
      case "twitter":
        shareLink = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;
        break;
      case "facebook":
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
        break;
      case "linkedin":
        shareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
        break;
      case "whatsapp":
        shareLink = `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`;
        break;
    }
    
    if (shareLink) {
      window.open(shareLink, '_blank', 'width=600,height=400');
      
      if (onShare) {
        onShare();
      }
      
      setShowMenu(false);
    }
  };

  // Determine button text based on affiliate status
  const getButtonContent = () => {
    if (isAffiliateEnabled && referralCode && commissionRate) {
      return (
        <>
          <TrendingUp className="w-5 h-5 mr-1" />
          Share & Earn {commissionRate}%
        </>
      );
    }
    return (
      <>
        <Share2 className="w-5 h-5 mr-1" />
        Share
      </>
    );
  };

  return (
    <>
      <Button 
        onClick={() => setShowMenu(true)} 
        variant="outline"
        className={className || "h-12 rounded-xl border-2 flex items-center justify-center"}
      >
        {copied ? (
          <>
            <Check className="w-5 h-5 mr-1 text-green-600" />
            Copied!
          </>
        ) : (
          getButtonContent()
        )}
      </Button>

      <Dialog open={showMenu} onOpenChange={setShowMenu}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {isAffiliateEnabled && referralCode ? '💰 Share & Earn' : 'Share this'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {shareTitle && (
              <div>
                <p className="font-semibold text-sm text-slate-900 mb-2">{shareTitle}</p>
                {shareDescription && (
                  <div 
                    className="text-xs text-slate-600 line-clamp-2 break-words"
                    dangerouslySetInnerHTML={{ __html: shareDescription }}
                  />
                )}
              </div>
            )}

            {/* Affiliate Link Section */}
            {referralCode && isAffiliateEnabled && commissionRate > 0 && (
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-900">
                    Your Affiliate Link
                  </p>
                </div>
                <p className="text-xs font-semibold text-emerald-700 mb-2">
                  💰 Earn {commissionRate}% commission on every sale through this link!
                </p>
                
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={affiliateUrl}
                    readOnly
                    className="flex-1 text-xs font-mono bg-white border-emerald-300"
                  />
                  <Button 
                    onClick={() => handleCopy(true)} 
                    size="sm" 
                    className={copiedAffiliate ? 'bg-green-600' : 'bg-emerald-600 hover:bg-emerald-700'}
                  >
                    {copiedAffiliate ? (
                      <>
                        <Check className="w-4 h-4 mr-1" /> 
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>

                <p className="text-xs text-emerald-700">
                  🎯 Use this link when sharing on social media or with friends
                </p>
              </div>
            )}

            {/* Regular Share Section */}
            {!isAffiliateEnabled || !referralCode ? (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Share Link:</p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 text-xs font-mono"
                  />
                  <Button onClick={() => handleCopy(false)} size="sm" className={copied ? 'bg-green-600' : ''}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Regular Link (no commission):</p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 text-xs font-mono"
                  />
                  <Button onClick={() => handleCopy(false)} size="sm" variant="outline" className={copied ? 'bg-green-50' : ''}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            )}

            {/* Social Media Buttons */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                {isAffiliateEnabled && referralCode ? 'Share your affiliate link:' : 'Share on:'}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => handleShare("twitter")}
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Twitter className="w-4 h-4" />
                  Twitter
                </Button>
                <Button
                  onClick={() => handleShare("facebook")}
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Facebook className="w-4 h-4" />
                  Facebook
                </Button>
                <Button
                  onClick={() => handleShare("linkedin")}
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <Linkedin className="w-4 h-4" />
                  LinkedIn
                </Button>
                <Button
                  onClick={() => handleShare("whatsapp")}
                  variant="outline"
                  className="justify-start gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}