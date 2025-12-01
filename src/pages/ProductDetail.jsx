import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import {
  ArrowLeft, Star, ShoppingCart, Edit, Heart, Share2, TrendingUp,
  MapPin, Plus, Minus
} from "lucide-react";
import ContactSellerButton from "../components/shared/ContactSellerButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";

import PaymentModal from "../components/shared/PaymentModal";
import ImageGallery from "../components/ecommerce/ImageGallery";
import RatingsSummary from "../components/reviews/RatingsSummary";
import ReviewForm from "../components/reviews/ReviewForm";
import ReviewList from "../components/reviews/ReviewList";
import SocialShare from "../components/shared/SocialShare";
import RelatedProducts from "../components/ecommerce/RelatedProducts";
import EmbeddedLiveChat from "../components/shared/EmbeddedLiveChat";
import OrderTrackingCard from "../components/shared/OrderTrackingCard";
import trackActivity from "../components/shared/ActivityTracker";
import OwnerProfileCard from "../components/shared/OwnerProfileCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SalesNotifications } from "@/components/shared/NotificationService";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { sanitizeHTML } from "@/components/shared/DataValidator";
import { 
  calculateAndRecordCommission, 
  trackAffiliateClick, 
  storeReferralCode, 
  getStoredReferralCode,
  clearStoredReferralCode 
} from "@/components/shared/AffiliateCommissionService";

const sendOrderNotification = async (order, product) => {
  try {
    await SalesNotifications.newOrder(order, order.seller_email, product.created_by);
    console.log("✅ Order notification sent to seller");
  } catch (error) {
    console.error("❌ Error sending order notification:", error);
  }
};

const categoryColors = {
  electronics: "bg-blue-100 text-blue-700 border-blue-200",
  clothing: "bg-purple-100 text-purple-700 border-purple-200",
  books: "bg-amber-100 text-amber-700 border-amber-200",
  home: "bg-green-100 text-green-700 border-green-200",
  sports: "bg-orange-100 text-orange-700 border-orange-200",
  toys: "bg-pink-100 text-pink-700 border-pink-200",
  food: "bg-red-100 text-red-700 border-red-200",
  health: "bg-teal-100 text-teal-700 border-teal-200",
  beauty: "bg-rose-100 text-rose-700 border-rose-200",
  other: "bg-slate-100 text-slate-700 border-slate-200"
};



const AffiliateApplicationModal = ({ isOpen, onClose, product, currentUser, effectiveCommissionRate }) => {
  const [motivation, setMotivation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [affiliateAccount, setAffiliateAccount] = useState(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(true);

  useEffect(() => {
    if (isOpen && currentUser) {
      loadAffiliateAccount();
    }
  }, [isOpen, currentUser]);

  const loadAffiliateAccount = async () => {
    setIsLoadingAccount(true);
    try {
      const accounts = await base44.entities.AffiliateAccount.list();
      const myAccount = accounts.find(a => a.user_email === currentUser.email && a.status === 'active');
      setAffiliateAccount(myAccount);
    } catch (error) {
      console.error("Error loading affiliate account:", error);
    }
    setIsLoadingAccount(false);
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      alert("Please log in to apply as an affiliate.");
      return;
    }

    if (!affiliateAccount) {
      alert("You need an active affiliate account to apply. Please register first.");
      window.location.href = createPageUrl("AffiliateRegistration");
      return;
    }

    if (!motivation.trim()) {
      alert("Please tell us why you want to promote this product.");
      return;
    }

    const programId = product.affiliate_program_ids && product.affiliate_program_ids.length > 0
      ? product.affiliate_program_ids[0]
      : null;

    if (!programId) {
      alert("This product doesn't have an active affiliate program configured.");
      return;
    }

    setIsSubmitting(true);
    try {
      const programs = await base44.entities.AffiliateProgram.list();
      const program = programs.find(p => p.id === programId);

      const existingApplications = await base44.entities.AffiliateApplication.list();
      const existingApp = existingApplications.find(
        app => app.program_id === programId &&
               app.affiliate_account_id === affiliateAccount.id &&
               (app.status === 'pending_seller' || app.status === 'approved')
      );

      if (existingApp) {
        alert("You have already applied or been approved for this affiliate program.");
        onClose();
        setMotivation("");
        return;
      }

      await base44.entities.AffiliateApplication.create({
        program_id: programId,
        program_name: program?.name || product.name,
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

      alert("Affiliate application submitted successfully! The seller will review it shortly.");
      onClose();
      setMotivation("");
    } catch (error) {
      console.error("Error submitting affiliate application:", error);
      alert("Failed to submit application. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Apply as Affiliate for {product?.name}</DialogTitle>
          <DialogDescription>
            Earn {effectiveCommissionRate}% commission by promoting this product.
          </DialogDescription>
        </DialogHeader>

        {isLoadingAccount ? (
          <div className="py-8 text-center">
            <p className="text-slate-600">Loading your affiliate account...</p>
          </div>
        ) : !affiliateAccount ? (
          <div className="py-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-amber-900">
                You need to register as an affiliate first before applying to promote products.
              </p>
            </div>
            <Button
              onClick={() => {
                window.location.href = createPageUrl("AffiliateRegistration");
              }}
              className="w-full"
            >
              Register as Affiliate
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="motivation">
                  Why do you want to promote this product? *
                </Label>
                <Textarea
                  id="motivation"
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Tell us about your audience, marketing channels, and why you're a good fit..."
                  rows={5}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting || !motivation.trim()}>
                {isSubmitting ? "Submitting..." : "Submit Application"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};


export default function ProductDetail() {
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [referralCode, setReferralCode] = useState(null);
  const [myAffiliateCode, setMyAffiliateCode] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [userOrders, setUserOrders] = useState([]);
  const [showApplicationModal, setShowApplicationModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);

    try {
      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
        console.log("✅ User loaded:", user.email);
      } catch (error) {
        console.log("User not logged in");
      }

      const urlParams = new URLSearchParams(window.location.search);
      const productId = urlParams.get("id");
      const refParam = urlParams.get("ref");

      // CRITICAL: Store referral code in localStorage for conversion tracking
      if (refParam) {
        console.log("🔗 Affiliate link clicked with code:", refParam);
        setReferralCode(refParam);
        
        // Store referral with expiry (30 days default)
        const referralData = {
          code: refParam,
          productId: productId,
          timestamp: Date.now(),
          expiryDays: 30
        };
        localStorage.setItem(`affiliate_ref_${productId}`, JSON.stringify(referralData));
        console.log("💾 Stored referral code in localStorage");
        
        try {
          const allLinks = await base44.entities.AffiliateLink.list();
          const link = allLinks.find(l => l.code === refParam);
          if (link) {
            await base44.entities.AffiliateLink.update(link.id, {
              clicks_count: (link.clicks_count || 0) + 1,
              last_clicked_at: new Date().toISOString()
            });

            await base44.entities.AffiliateClick.create({
              link_id: link.id,
              affiliate_account_id: link.affiliate_account_id,
              program_id: link.program_id,
              session_id: Date.now().toString(),
              ip_address: "unknown",
              user_agent: navigator.userAgent,
              referer: document.referrer || window.location.href,
              device_type: /Mobile|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
            });
            console.log("✅ Affiliate click tracked");
          }
        } catch (error) {
          console.error("Error tracking affiliate click:", error);
        }
      } else {
        // Check for stored referral code
        const storedRef = localStorage.getItem(`affiliate_ref_${productId}`);
        if (storedRef) {
          try {
            const referralData = JSON.parse(storedRef);
            const daysSinceClick = (Date.now() - referralData.timestamp) / (1000 * 60 * 60 * 24);
            
            if (daysSinceClick <= referralData.expiryDays) {
              console.log("🔄 Retrieved stored referral code:", referralData.code);
              setReferralCode(referralData.code);
            } else {
              console.log("⏰ Referral code expired, removing");
              localStorage.removeItem(`affiliate_ref_${productId}`);
            }
          } catch (error) {
            console.error("Error parsing stored referral:", error);
          }
        }
      }

      if (!productId) {
        navigate(createPageUrl("EcommerceHub"));
        return;
      }

      const productsData = await base44.entities.Product.list();
      const foundProduct = productsData.find(p => p.id === productId);

      if (!foundProduct) {
        alert("Product not found");
        navigate(createPageUrl("EcommerceHub"));
        return;
      }

      if (!user && !foundProduct.admin_approved) {
        alert("This product is not yet approved or available.");
        navigate(createPageUrl("EcommerceHub"));
        return;
      }

      setProduct(foundProduct);
      setQuantity(foundProduct.stock_quantity === 0 ? 0 : 1);

      console.log("🔍 Product affiliate status:", {
        affiliate_enabled: foundProduct.affiliate_enabled,
        affiliate_approved: foundProduct.affiliate_approved,
        commission_rate: foundProduct.affiliate_commission_rate
      });

      // CRITICAL: Load affiliate link if user is an approved affiliate
      if (user && foundProduct.affiliate_enabled && foundProduct.affiliate_approved) {
        console.log("🔍 Checking for affiliate links...");
        try {
          const allLinks = await base44.entities.AffiliateLink.list();
          console.log(`📊 Total affiliate links: ${allLinks.length}`);
          
          const myLink = allLinks.find(
            l => l.affiliate_email === user.email &&
                 l.item_id === foundProduct.id &&
                 l.item_type === 'product' &&
                 l.active
          );

          if (myLink) {
            console.log("✅ Found my affiliate link!", myLink.code);
            setMyAffiliateCode(myLink.code);
          } else {
            console.log("❌ No affiliate link found for this user/product combo");
            console.log("Searched for:", {
              affiliate_email: user.email,
              item_id: foundProduct.id,
              item_type: 'product'
            });
          }
        } catch (error) {
          console.error("Error loading affiliate link:", error);
        }
      } else {
        console.log("⚠️ Not checking for affiliate link because:", {
          hasUser: !!user,
          affiliate_enabled: foundProduct.affiliate_enabled,
          affiliate_approved: foundProduct.affiliate_approved
        });
      }

      if (user) {
        try {
          const allOrders = await base44.entities.Order.list();
          const myOrders = allOrders.filter(
            o => o.buyer_email === user.email &&
                 o.item_id === foundProduct.id &&
                 o.item_type === 'product'
          );
          setUserOrders(myOrders);
        } catch (error) {
          console.error("Error loading user orders:", error);
          setUserOrders([]);
        }
      }

      if (user) {
        await trackActivity("viewed", "product", foundProduct.id, foundProduct.name);
      }
      await base44.entities.Product.update(foundProduct.id, {
        view_count: (foundProduct.view_count || 0) + 1
      });

    } catch (error) {
      console.error("Error loading data:", error);
      alert("Failed to load product details. Please try again.");
      navigate(createPageUrl("EcommerceHub"));
    }

    setIsLoading(false);
  };

  const handlePurchase = async () => {
    if (!currentUser) {
      alert("Please log in to purchase");
      return;
    }

    if (quantity < 1) {
      alert("Please select at least one item");
      return;
    }

    if (product.stock_quantity !== undefined && quantity > product.stock_quantity) {
      alert("Not enough stock available");
      return;
    }

    setShowPayment(true);
  };

  const handlePaymentSuccess = async (paymentData) => {
    if (!product || !currentUser) return;

    try {
      const subtotalCents = Math.round(product.price * quantity * 100);
      const totalCents = subtotalCents;

      const deliveryCode = `DEL-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      // Get dynamic platform fee from settings
      let platformFeeRate = 0.05; // default 5%
      try {
        const feeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'seller_fee_product' });
        if (feeSettings.length > 0) {
          platformFeeRate = parseFloat(feeSettings[0].setting_value) / 100;
        }
      } catch (error) {
        console.log("Using default platform fee");
      }
      const platformFeeCents = Math.round(totalCents * platformFeeRate);

      const orderData = {
        order_number: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        buyer_email: currentUser.email,
        buyer_name: currentUser.full_name,
        seller_email: product.created_by,
        seller_name: product.created_by,
        item_id: product.id,
        item_type: 'product',
        item_name: product.name,
        quantity: quantity,
        unit_price_cents: Math.round(product.price * 100),
        subtotal_cents: subtotalCents,
        total_amount_cents: totalCents,
        currency: product.currency || "USD",
        status: 'paid',
        escrow_status: 'held',
        release_type: 'delivery_confirm',
        escrow_amount_cents: totalCents,
        platform_fee_cents: platformFeeCents,
        seller_payout_cents: totalCents - platformFeeCents, // Will be adjusted if affiliate commission exists
        delivery_code: deliveryCode,
        delivery_code_generated_at: new Date().toISOString(),
        payment_intent_id: paymentData.payment_intent_id || 'mock_intent',
        payment_provider: paymentData.payment_provider || 'stripe',
        payment_gateway_used: paymentData.payment_gateway_used,
        paid_at: new Date().toISOString()
      };

      const autoReleaseDate = new Date();
      autoReleaseDate.setDate(autoReleaseDate.getDate() + 7);
      orderData.auto_release_at = autoReleaseDate.toISOString();

      // CRITICAL: Check both state and localStorage for referral code
      const effectiveReferralCode = referralCode || (() => {
        const stored = localStorage.getItem(`affiliate_ref_${product.id}`);
        if (stored) {
          try {
            const data = JSON.parse(stored);
            return data.code;
          } catch (e) {
            return null;
          }
        }
        return null;
      })();

      console.log("🔍 Checking affiliate referral:", {
        referralCode,
        effectiveReferralCode,
        affiliate_enabled: product.affiliate_enabled,
        affiliate_approved: product.affiliate_approved
      });

      if (effectiveReferralCode && product.affiliate_enabled && product.affiliate_approved) {
        console.log("✅ Valid affiliate referral found, processing...");
        const allLinks = await base44.entities.AffiliateLink.list();
        const referredLink = allLinks.find(l => l.code === effectiveReferralCode && l.item_id === product.id);

        if (referredLink) {
          const commissionCents = Math.round(totalCents * (product.affiliate_commission_rate / 100));

          // Get affiliate platform fee
          let affiliateFeeRate = 0.10; // default 10%
          try {
            const affFeeSettings = await base44.entities.PlatformSettings.filter({ setting_key: 'affiliate_fee_product' });
            if (affFeeSettings.length > 0) {
              affiliateFeeRate = parseFloat(affFeeSettings[0].setting_value) / 100;
            }
          } catch (error) {
            console.log("Using default affiliate fee");
          }
          const affiliatePlatformFeeCents = Math.round(commissionCents * affiliateFeeRate);

          orderData.affiliate_email = referredLink.affiliate_email;
          orderData.affiliate_link_id = referredLink.id;
          orderData.affiliate_commission_cents = commissionCents - affiliatePlatformFeeCents; // Net to affiliate
          orderData.affiliate_program_id = referredLink.program_id;
          orderData.affiliate_platform_fee_cents = affiliatePlatformFeeCents;

          // CRITICAL: Adjust seller payout to deduct affiliate commission (gross)
          orderData.seller_payout_cents = totalCents - platformFeeCents - commissionCents;

          console.log("💰 Affiliate commission added to order:", {
            affiliate: referredLink.affiliate_email,
            commission: commissionCents / 100,
            seller_payout: orderData.seller_payout_cents / 100
          });

          // Clear stored referral after successful use
          localStorage.removeItem(`affiliate_ref_${product.id}`);
          console.log("🗑️ Cleared stored referral code");
        } else {
          console.warn("⚠️ Affiliate link not found for code:", effectiveReferralCode);
        }
      } else {
        console.log("ℹ️ No affiliate referral to process");
      }

      console.log("\n🔍 ========== ORDER CREATION START ==========");
      console.log("💰 Order data being created:", {
        item_id: orderData.item_id,
        item_name: orderData.item_name,
        total_amount_cents: orderData.total_amount_cents,
        affiliate_email: orderData.affiliate_email,
        affiliate_link_id: orderData.affiliate_link_id,
        affiliate_commission_cents: orderData.affiliate_commission_cents,
        has_affiliate_data: !!(orderData.affiliate_email && orderData.affiliate_link_id)
      });

      const newOrder = await base44.entities.Order.create(orderData);
      console.log("✅ Order created successfully:", newOrder.id);
      console.log("📦 Order affiliate data:", {
        affiliate_email: newOrder.affiliate_email,
        affiliate_link_id: newOrder.affiliate_link_id,
        affiliate_commission_cents: newOrder.affiliate_commission_cents
      });

      if (newOrder.affiliate_email && newOrder.affiliate_link_id && newOrder.affiliate_commission_cents > 0) {
        console.log("\n🎯 STARTING AFFILIATE COMMISSION RECORDING");
        console.log("Affiliate:", newOrder.affiliate_email);
        console.log("Link ID:", newOrder.affiliate_link_id);
        console.log("Commission:", newOrder.affiliate_commission_cents / 100);

        try {
          const success = await calculateAndRecordCommission({
            order: newOrder,
            affiliateEmail: newOrder.affiliate_email,
            affiliateLinkId: newOrder.affiliate_link_id,
            commissionRate: product.affiliate_commission_rate
          });

          if (success) {
            console.log("✅✅✅ AFFILIATE COMMISSION RECORDED SUCCESSFULLY");
          } else {
            console.error("❌❌❌ FAILED TO RECORD AFFILIATE COMMISSION");
            alert("⚠️ Order created but affiliate commission recording failed. Please contact support.");
          }
        } catch (error) {
          console.error("❌❌❌ EXCEPTION RECORDING AFFILIATE COMMISSION:", error);
          alert("⚠️ Order created but affiliate commission recording failed. Error: " + error.message);
        }
      } else {
        console.log("ℹ️ No affiliate data on order - skipping commission recording");
        if (orderData.affiliate_email || orderData.affiliate_link_id) {
          console.warn("⚠️ PARTIAL AFFILIATE DATA - this might be a bug:");
          console.warn("  - Had affiliate email in orderData:", !!orderData.affiliate_email);
          console.warn("  - Had affiliate link in orderData:", !!orderData.affiliate_link_id);
          console.warn("  - Has affiliate email in newOrder:", !!newOrder.affiliate_email);
          console.warn("  - Has affiliate link in newOrder:", !!newOrder.affiliate_link_id);
        }
      }

      console.log("========== ORDER CREATION END ==========\n");

      if (product.stock_quantity !== undefined) {
        await base44.entities.Product.update(product.id, {
          stock_quantity: Math.max(0, product.stock_quantity - quantity)
        });
      }

      await sendOrderNotification(newOrder, product);

      await trackActivity("purchased", "product", product.id, product.name);

      alert(`🎉 Order placed successfully!\n\nYour delivery code: ${orderData.delivery_code}\n\n📦 View your order status and track delivery in "My Orders" page.`);
      setShowPayment(false);
      setQuantity(1);
      navigate(createPageUrl("OrderManagement"));
    } catch (error) {
      console.error("Order creation error:", error);
      alert("Order was paid but there was an error processing it. Please contact support if your order doesn't appear.");
    }
  };

  const handleLike = async () => {
    if (!currentUser) {
      alert("Please log in to like products");
      return;
    }

    const currentIsLiked = currentUser.liked_products && currentUser.liked_products.includes(product.id);
    const liked_products = currentUser.liked_products || [];
    const newLikedProducts = currentIsLiked
      ? liked_products.filter(id => id !== product.id)
      : [...liked_products, product.id];

    const newLikesCount = currentIsLiked
      ? Math.max(0, (product.likes_count || 0) - 1)
      : (product.likes_count || 0) + 1;

    try {
      await base44.auth.updateMe({ liked_products: newLikedProducts });
      await base44.entities.Product.update(product.id, { likes_count: newLikesCount });

      setCurrentUser({ ...currentUser, liked_products: newLikedProducts });
      setProduct({ ...product, likes_count: newLikesCount });

      if (!currentIsLiked) {
        await trackActivity("liked", "product", product.id, product.name);
      }
    } catch (error) {
      console.error("Error updating like status:", error);
      alert("Failed to update like status. Please try again.");
    }
  };

  const handleShare = async () => {
    const updatedCount = (product.shares_count || 0) + 1;
    await base44.entities.Product.update(product.id, {
      shares_count: updatedCount
    });
    setProduct({...product, shares_count: updatedCount});

    if (currentUser) {
      await trackActivity("shared", "product", product.id, product.name);
    }
  };

  const handleSubmitReview = async (reviewData) => {
    if (!currentUser) {
      alert("Please log in to submit a review.");
      return;
    }
    setIsSubmittingReview(true);

    try {
      const newReview = {
        user_email: currentUser.email,
        user_name: currentUser.full_name,
        rating: reviewData.rating,
        title: reviewData.title,
        comment: reviewData.comment,
        photos: reviewData.photos,
        created_date: new Date().toISOString(),
        helpful_votes: 0
      };

      const updatedReviews = [...(product.reviews || []), newReview];
      const avgRating = updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length;

      await base44.entities.Product.update(product.id, {
        reviews: updatedReviews,
        rating: Math.round(avgRating * 10) / 10,
        reviews_count: updatedReviews.length
      });

      setProduct({
        ...product,
        reviews: updatedReviews,
        rating: Math.round(avgRating * 10) / 10,
        reviews_count: updatedReviews.length
      });

      await trackActivity("reviewed", "product", product.id, product.name);

      setShowReviewForm(false);
      alert("Review submitted successfully!");
    } catch (error) {
      console.error("Error submitting review:", error);
      alert("Error submitting review. Please try again.");
    }

    setIsSubmittingReview(false);
  };

  const handleHelpfulVote = async (reviewIndex) => {
    if (!currentUser) {
      alert("Please log in to vote");
      return;
    }

    const updatedReviews = [...product.reviews];
    updatedReviews[reviewIndex].helpful_votes = (updatedReviews[reviewIndex].helpful_votes || 0) + 1;

    try {
      await base44.entities.Product.update(product.id, { reviews: updatedReviews });
      setProduct({ ...product, reviews: updatedReviews });
    } catch (error) {
      console.error("Error updating helpful vote:", error);
      alert("Failed to record vote. Please try again.");
    }
  };

  const handleSellerResponse = async (reviewIndex, response) => {
    const updatedReviews = [...product.reviews];
    updatedReviews[reviewIndex].seller_response = response;
    updatedReviews[reviewIndex].response_date = new Date().toISOString();

    try {
      await base44.entities.Product.update(product.id, { reviews: updatedReviews });
      setProduct({ ...product, reviews: updatedReviews });
    } catch (error) {
      console.error("Error adding seller response:", error);
      alert("Failed to add response. Please try again.");
    }
  };

  const totalPrice = product ? product.price * quantity : 0;
  const isOwner = currentUser && product?.created_by === currentUser.email;
  const userHasReviewed = product?.reviews?.some(r => r.user_email === currentUser?.email);
  const isAffiliate = myAffiliateCode !== null;
  const hasPurchased = userOrders.length > 0;
  const currentIsLiked = currentUser?.liked_products?.includes(product?.id);
  const effectiveCommissionRate = product?.affiliate_commission_rate || 0;

  const latestPaidOrder = userOrders
    .filter(o => o.status === 'paid' && o.delivery_code_generated_at)
    .sort((a, b) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime())[0];

  // DEBUG LOG
  console.log("🔍 ProductDetail State:", {
    isAffiliate,
    myAffiliateCode,
    affiliate_enabled: product?.affiliate_enabled,
    affiliate_approved: product?.affiliate_approved,
    commission_rate: product?.affiliate_commission_rate
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-96 w-full mb-8 rounded-2xl" />
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-[400px] w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48 w-full rounded-2xl" />
              <Skeleton className="h-[300px] w-full rounded-2xl" />
            </div>
          </div>
          <Skeleton className="h-[500px] w-full mt-8 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <ShoppingCart className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Product not found</p>
          <Button onClick={() => navigate(createPageUrl("EcommerceHub"))} className="mt-4">
            Back to Shop
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("EcommerceHub"))}
            className="rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Shop
          </Button>

          {isOwner && (
            <Button
              variant="outline"
              onClick={() => navigate(createPageUrl("EditProduct") + "?id=" + product.id)}
              className="rounded-xl border-2"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Product
            </Button>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <ImageGallery images={product.images || []} productName={product.name} />

              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    {product.category && (
                      <Badge className={`${categoryColors[product.category] || categoryColors.other} text-sm border`}>
                        {product.category}
                      </Badge>
                    )}
                    {product.status === "out_of_stock" || product.stock_quantity === 0 ? (
                      <Badge variant="outline" className="border-red-200 text-red-600 text-sm">
                        Out of Stock
                      </Badge>
                    ) : product.admin_approved === false && isOwner ? (
                       <Badge variant="outline" className="border-amber-200 text-amber-600 text-sm">
                         Pending Approval
                       </Badge>
                    ) : null}
                    {/* Only show affiliate badge for logged-in users */}
                    {currentUser && product.affiliate_enabled && product.affiliate_approved && (
                      <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Earn {product.affiliate_commission_rate || 10}% Commission
                      </Badge>
                    )}
                  </div>

                  <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4">
                    {product.name}
                  </h1>

                  <div className="flex items-center gap-4 flex-wrap text-sm mb-4">
                    {product.location && (
                      <div className="flex items-center gap-1 text-slate-600">
                        <MapPin className="w-4 h-4" />
                        <span>{product.location}</span>
                      </div>
                    )}
                    {product.rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        <span className="font-bold">{product.rating}</span>
                        <span className="text-slate-600">({product.reviews_count || 0})</span>
                      </div>
                    )}
                    {product.stock_quantity !== undefined && (
                      <span className="text-slate-600">
                        Stock: <span className="font-semibold">{product.stock_quantity}</span>
                      </span>
                    )}
                  </div>

                  {product.description && (
                    <div className="p-4 bg-slate-50 rounded-xl">
                      <h3 className="font-semibold text-slate-900 mb-3">Description</h3>
                      <div
                        className="prose prose-sm max-w-none text-slate-700 break-words"
                        dangerouslySetInnerHTML={{ __html: sanitizeHTML(product.description) }}
                      />
                    </div>
                  )}

                  {product.ai_generated_features && product.ai_generated_features.length > 0 && (
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                      <h3 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
                        <Star className="w-5 h-5" />
                        Key Features
                      </h3>
                      <ul className="space-y-2">
                        {product.ai_generated_features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-purple-800">
                            <span className="text-purple-600 mt-1">•</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {product.ai_marketing_copy && (
                    <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                      <h3 className="font-semibold text-blue-900 mb-2">Why Choose This?</h3>
                      <p className="text-sm text-blue-800 leading-relaxed">{product.ai_marketing_copy}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <EmbeddedLiveChat
                itemId={product.id}
                itemType="product"
                itemTitle={product.name}
                sellerId={product.created_by}
                sellerName={product.created_by}
              />
            </div>

            <div className="space-y-6">
              <div className="sticky top-8">
                <OwnerProfileCard
                  ownerEmail={product.created_by}
                  ownerName={product.created_by?.split('@')[0]}
                  ownerType="seller"
                  currentItemId={product.id}
                  currentUser={currentUser}
                />
              </div>

              {!isOwner && product.status === "active" && (
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-6 space-y-4">
                    {product.price && (
                      <div className="text-center pb-4 border-b border-slate-200">
                        <p className="text-sm font-semibold text-slate-600 mb-1">Unit Price</p>
                        <p className="text-4xl font-bold text-pink-600">
                          {formatPrice(product.price, product.currency, product.currency_symbol)}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">{product.currency || 'USD'}</p>
                      </div>
                    )}

                    <div className="pb-4 border-b border-slate-200">
                      <p className="text-sm font-semibold text-slate-600 mb-2">Quantity</p>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-12 w-12 rounded-xl border-2"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          disabled={quantity <= 1 || product.stock_quantity === 0}
                        >
                          <Minus className="w-5 h-5" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max={product.stock_quantity}
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock_quantity, parseInt(e.target.value) || 1)))}
                          className="h-12 text-center text-xl font-bold rounded-xl border-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          disabled={product.stock_quantity === 0}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-12 w-12 rounded-xl border-2"
                          onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                          disabled={quantity >= product.stock_quantity || product.stock_quantity === 0}
                        >
                          <Plus className="w-5 h-5" />
                        </Button>
                      </div>
                      <p className="text-xs text-slate-500 mt-2 text-center">
                        {product.stock_quantity !== undefined ? `${product.stock_quantity} items available` : 'Stock info not available'}
                      </p>
                    </div>

                    <Button
                      onClick={handlePurchase}
                      disabled={product.stock_quantity === 0 || quantity > product.stock_quantity || !product.admin_approved}
                      className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 rounded-xl shadow-lg"
                    >
                      <ShoppingCart className="w-5 h-5 mr-2" />
                      {product.stock_quantity === 0 ? 'Out of Stock' : `Buy Now - ${formatPrice(product.price * quantity, product.currency, product.currency_symbol)}`}
                    </Button>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 h-12 rounded-xl border-2"
                        onClick={handleLike}
                      >
                        <Heart className={`w-5 h-5 mr-2 ${currentIsLiked ? 'fill-red-500 text-red-500' : ''}`} />
                        {product.likes_count || 0}
                      </Button>

                      <SocialShare
                        item={product}
                        itemType="product"
                        isAffiliateEnabled={product.affiliate_enabled && product.affiliate_approved}
                        commissionRate={product.affiliate_commission_rate}
                        referralCode={myAffiliateCode}
                        onShare={handleShare}
                        className="flex-1 h-12 rounded-xl border-2"
                      />
                    </div>

                    {product.shares_count > 0 && (
                      <p className="text-xs text-center text-slate-500">{product.shares_count} shares</p>
                    )}

                    {product.affiliate_enabled && product.affiliate_approved && !isOwner && !isAffiliate && currentUser && (
                      <div className="mt-3 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl">
                        <div className="flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-semibold text-emerald-900 text-xs mb-1">
                              💰 Earn {product.affiliate_commission_rate}% Commission
                            </p>
                            <p className="text-xs text-emerald-700 mb-2">
                              Share this product and earn money on every sale!
                            </p>
                            <Button
                              onClick={() => setShowApplicationModal(true)}
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs"
                            >
                              Become Affiliate
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {!isOwner && hasPurchased && (
                <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <ContactSellerButton
                      itemType="product"
                      itemId={product.id}
                      itemTitle={product.name}
                      sellerEmail={product.created_by}
                      sellerName={product.created_by?.split('@')[0]}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-8">
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="summary">Ratings Summary</TabsTrigger>
                  <TabsTrigger value="reviews">All Reviews ({product.reviews_count || 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="summary">
                  <RatingsSummary reviews={product.reviews || []} />
                </TabsContent>

                <TabsContent value="reviews" className="space-y-6">
                  {currentUser && !userHasReviewed && !showReviewForm && !isOwner && hasPurchased && (
                    <Button onClick={() => setShowReviewForm(true)} className="w-full h-14 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 rounded-xl text-lg font-semibold">
                      <Star className="w-5 h-5 mr-2" />
                      Write a Review
                    </Button>
                  )}

                  {showReviewForm && (
                    <ReviewForm onSubmit={handleSubmitReview} onCancel={() => setShowReviewForm(false)} isSubmitting={isSubmittingReview} itemType="product" />
                  )}

                  <ReviewList reviews={product.reviews || []} currentUser={currentUser} isOwner={isOwner} onHelpfulVote={handleHelpfulVote} onSellerResponse={handleSellerResponse} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <RelatedProducts currentProduct={product} currentUser={currentUser} />
        </motion.div>
      </div>

      {showPayment && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          amount={totalPrice}
          currency={product.currency || "USD"}
          itemName={`${product.name} (x${quantity})`}
          itemType="product"
          itemId={product.id}
          sellerId={product.created_by}
          onSuccess={handlePaymentSuccess}
          metadata={{ productId: product.id, quantity, referralCode }}
          currentUser={currentUser}
        />
      )}

      {showApplicationModal && product && currentUser && (
        <AffiliateApplicationModal
          isOpen={showApplicationModal}
          onClose={() => setShowApplicationModal(false)}
          product={product}
          currentUser={currentUser}
          effectiveCommissionRate={effectiveCommissionRate}
        />
      )}
    </div>
  );
}