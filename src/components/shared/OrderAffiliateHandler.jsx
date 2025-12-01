import { base44 } from "@/api/base44Client";
import { getAffiliateCookie } from "./AffiliateTracker";

/**
 * Handle affiliate attribution for orders
 * Call this when an order is created or payment is confirmed
 */
export async function handleOrderAttribution(order) {
  try {
    // Check if affiliate cookie exists
    const affiliateCookie = getAffiliateCookie();
    
    if (!affiliateCookie) {
      console.log("No affiliate cookie found");
      return;
    }

    const { ref_code, link_id } = affiliateCookie;

    // Get the affiliate link
    const link = await base44.entities.AffiliateLink.list();
    const affiliateLink = link.find(l => l.id === link_id);
    
    if (!affiliateLink) {
      console.log("Affiliate link not found");
      return;
    }

    // Get the program
    const programs = await base44.entities.AffiliateProgram.list();
    const program = programs.find(p => p.id === affiliateLink.program_id);
    
    if (!program) {
      console.log("Program not found");
      return;
    }

    // Update order with affiliate link
    await base44.entities.Order.update(order.id, {
      affiliate_link_id: link_id,
      attribution_method: program.attribution || "last_click"
    });

    console.log("✅ Order attributed to affiliate:", ref_code);
    return { link: affiliateLink, program };

  } catch (error) {
    console.error("Error in order attribution:", error);
  }
}

/**
 * Calculate and create commission when order is paid
 */
export async function calculateCommission(order) {
  try {
    if (!order.affiliate_link_id) {
      console.log("Order has no affiliate link");
      return;
    }

    // Get affiliate link
    const link = await base44.entities.AffiliateLink.list();
    const affiliateLink = link.find(l => l.id === order.affiliate_link_id);
    
    if (!affiliateLink) {
      console.log("Affiliate link not found");
      return;
    }

    // Get program
    const programs = await base44.entities.AffiliateProgram.list();
    const program = programs.find(p => p.id === affiliateLink.program_id);
    
    if (!program) {
      console.log("Program not found");
      return;
    }

    // Get affiliate account
    const accounts = await base44.entities.AffiliateAccount.list();
    const affiliateAccount = accounts.find(a => a.id === affiliateLink.affiliate_account_id);
    
    if (!affiliateAccount) {
      console.log("Affiliate account not found");
      return;
    }

    // Calculate commission amount
    let commissionCents = 0;
    
    if (program.commission_type === "percent") {
      commissionCents = Math.round((order.total_amount * program.commission_rate_percent) / 100);
    } else if (program.commission_type === "flat") {
      commissionCents = program.commission_flat_cents;
    } else if (program.commission_type === "tiered") {
      // Get affiliate's performance
      const affiliateReferrals = await base44.entities.AffiliateReferral.filter({
        affiliate_email: affiliateAccount.user_email
      });
      const conversions = affiliateReferrals.filter(r => r.status === "approved").length;
      
      // Find applicable tier
      const tiers = program.tier_structure || [];
      const applicableTier = tiers
        .filter(t => conversions >= t.min_conversions)
        .sort((a, b) => b.min_conversions - a.min_conversions)[0];
      
      if (applicableTier) {
        if (applicableTier.rate_percent) {
          commissionCents = Math.round((order.total_amount * applicableTier.rate_percent) / 100);
        } else if (applicableTier.flat_cents) {
          commissionCents = applicableTier.flat_cents;
        }
      }
    }

    // Apply max commission cap if set
    if (program.max_commission_cents && commissionCents > program.max_commission_cents) {
      commissionCents = program.max_commission_cents;
    }

    // Get click that led to this conversion
    const clicks = await base44.entities.AffiliateClick.filter({
      link_id: order.affiliate_link_id
    });
    const recentClick = clicks
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];

    // Calculate time to conversion
    let timeToConversionHours = 0;
    if (recentClick) {
      const clickTime = new Date(recentClick.created_date);
      const conversionTime = new Date(order.created_date);
      timeToConversionHours = (conversionTime - clickTime) / (1000 * 60 * 60);
    }

    // Create referral record
    const referralData = {
      link_id: order.affiliate_link_id,
      affiliate_account_id: affiliateLink.affiliate_account_id,
      affiliate_email: affiliateAccount.user_email,
      program_id: program.id,
      order_id: order.id,
      buyer_email: order.buyer_email,
      buyer_name: order.buyer_name,
      item_id: order.product_id || null,
      item_type: program.item_type,
      item_name: order.item_name || null,
      order_amount_cents: order.total_amount,
      commission_cents: commissionCents,
      status: "pending",
      attribution_method: order.attribution_method || "last_click",
      click_timestamp: recentClick?.created_date || null,
      conversion_timestamp: order.created_date,
      time_to_conversion_hours: timeToConversionHours
    };

    const referral = await base44.entities.AffiliateReferral.create(referralData);

    // Update link stats
    await base44.entities.AffiliateLink.update(affiliateLink.id, {
      conversions_count: (affiliateLink.conversions_count || 0) + 1,
      revenue_cents: (affiliateLink.revenue_cents || 0) + order.total_amount,
      commission_cents: (affiliateLink.commission_cents || 0) + commissionCents
    });

    // Update program stats
    await base44.entities.AffiliateProgram.update(program.id, {
      total_conversions: (program.total_conversions || 0) + 1,
      total_revenue_cents: (program.total_revenue_cents || 0) + order.total_amount,
      total_commissions_cents: (program.total_commissions_cents || 0) + commissionCents
    });

    // Update affiliate account stats
    await base44.entities.AffiliateAccount.update(affiliateAccount.id, {
      pending_earnings_cents: (affiliateAccount.pending_earnings_cents || 0) + commissionCents,
      total_earnings_cents: (affiliateAccount.total_earnings_cents || 0) + commissionCents,
      total_conversions: (affiliateAccount.total_conversions || 0) + 1
    });

    // Mark click as converted
    if (recentClick) {
      await base44.entities.AffiliateClick.update(recentClick.id, {
        converted: true,
        conversion_id: referral.id
      });
    }

    console.log("✅ Commission calculated:", {
      amount: (commissionCents / 100).toFixed(2),
      affiliate: affiliateAccount.user_email
    });

    return referral;

  } catch (error) {
    console.error("Error calculating commission:", error);
  }
}

/**
 * Approve referral and move commission from pending to approved
 * Call this when order status changes to "delivered" or "released"
 */
export async function approveReferral(referralId) {
  try {
    const referrals = await base44.entities.AffiliateReferral.list();
    const referral = referrals.find(r => r.id === referralId);
    
    if (!referral) {
      console.log("Referral not found");
      return;
    }

    if (referral.status !== "pending") {
      console.log("Referral already processed");
      return;
    }

    // Update referral status
    await base44.entities.AffiliateReferral.update(referralId, {
      status: "approved",
      approved_at: new Date().toISOString()
    });

    // No need to update pending_earnings as it's already counted
    // Commission becomes eligible for payout

    console.log("✅ Referral approved:", referralId);

  } catch (error) {
    console.error("Error approving referral:", error);
  }
}

/**
 * Handle order status changes
 */
export async function handleOrderStatusChange(order, newStatus) {
  try {
    if (newStatus === "paid") {
      // Calculate commission when order is paid
      await calculateCommission(order);
    } else if (newStatus === "delivered" || newStatus === "released") {
      // Approve referral when order is delivered/released
      const referrals = await base44.entities.AffiliateReferral.filter({
        order_id: order.id
      });
      
      if (referrals && referrals.length > 0) {
        await approveReferral(referrals[0].id);
      }
    } else if (newStatus === "refunded" || newStatus === "canceled") {
      // Cancel referral if order is refunded/canceled
      const referrals = await base44.entities.AffiliateReferral.filter({
        order_id: order.id
      });
      
      if (referrals && referrals.length > 0) {
        const referral = referrals[0];
        
        await base44.entities.AffiliateReferral.update(referral.id, {
          status: "voided",
          void_reason: `Order ${newStatus}`
        });

        // Reverse commission from affiliate account
        const accounts = await base44.entities.AffiliateAccount.list();
        const account = accounts.find(a => a.id === referral.affiliate_account_id);
        
        if (account) {
          await base44.entities.AffiliateAccount.update(account.id, {
            pending_earnings_cents: Math.max(0, (account.pending_earnings_cents || 0) - referral.commission_cents),
            total_earnings_cents: Math.max(0, (account.total_earnings_cents || 0) - referral.commission_cents)
          });
        }

        console.log("✅ Referral canceled:", referral.id);
      }
    }
  } catch (error) {
    console.error("Error handling order status change:", error);
  }
}