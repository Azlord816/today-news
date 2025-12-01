import { base44 } from "@/api/base44Client";

/**
 * Centralized service for calculating and recording affiliate commissions.
 * This consolidates the logic that was previously duplicated across
 * ProductDetail.js, CourseDetail.js, and JobDetail.js
 */

export async function calculateAndRecordCommission({ order, affiliateEmail, affiliateLinkId, commissionRate }) {
  console.log("\n========== COMMISSION RECORDING START ==========");
  console.log("Order ID:", order.id);
  console.log("Affiliate Email:", affiliateEmail);
  console.log("Affiliate Link ID:", affiliateLinkId);
  console.log("Commission Rate:", commissionRate);
  
  try {
    // First, get the affiliate link to find the affiliate_account_id
    console.log("🔍 Fetching AffiliateLink...");
    const allLinks = await base44.entities.AffiliateLink.list();
    const link = allLinks.find(l => l.id === affiliateLinkId);
    
    if (!link) {
      console.error("❌ AffiliateLink not found with ID:", affiliateLinkId);
      return false;
    }
    
    console.log("✅ Found AffiliateLink:", {
      id: link.id,
      affiliate_account_id: link.affiliate_account_id,
      affiliate_email: link.affiliate_email
    });

    const referralData = {
      link_id: affiliateLinkId,
      affiliate_account_id: link.affiliate_account_id,
      affiliate_email: affiliateEmail,
      program_id: link.program_id,
      order_id: order.id,
      buyer_email: order.buyer_email,
      buyer_name: order.buyer_name,
      item_id: order.item_id,
      item_type: order.item_type,
      item_name: order.item_name,
      order_amount_cents: order.total_amount_cents,
      commission_cents: order.affiliate_commission_cents || Math.round(order.total_amount_cents * (commissionRate / 100)),
      status: 'pending',
      conversion_timestamp: new Date().toISOString(),
      click_timestamp: new Date().toISOString()
    };

    console.log("📝 Creating AffiliateReferral:", referralData);
    await base44.entities.AffiliateReferral.create(referralData);
    console.log("✅ AffiliateReferral created");

    // Update AffiliateAccount
    console.log("📊 Updating AffiliateAccount...");
    const accounts = await base44.entities.AffiliateAccount.list();
    const account = accounts.find(a => a.id === link.affiliate_account_id);

    if (account) {
      const updatedAccount = {
        total_earnings_cents: (account.total_earnings_cents || 0) + referralData.commission_cents,
        pending_earnings_cents: (account.pending_earnings_cents || 0) + referralData.commission_cents,
        total_conversions: (account.total_conversions || 0) + 1
      };
      console.log("Updating account with:", updatedAccount);
      await base44.entities.AffiliateAccount.update(account.id, updatedAccount);
      console.log("✅ AffiliateAccount updated");
    } else {
      console.warn(`⚠️ AffiliateAccount not found for ID: ${link.affiliate_account_id}. Cannot update earnings.`);
    }

    // Update AffiliateLink stats
    console.log("🔗 Updating AffiliateLink stats...");
    const updatedLink = {
      conversions_count: (link.conversions_count || 0) + 1,
      revenue_cents: (link.revenue_cents || 0) + order.total_amount_cents,
      commission_cents: (link.commission_cents || 0) + referralData.commission_cents
    };
    console.log("Updating link with:", updatedLink);
    await base44.entities.AffiliateLink.update(link.id, updatedLink);
    console.log(`✅ AffiliateLink stats updated: +1 conversion, +$${(order.total_amount_cents / 100).toFixed(2)} revenue, +$${(referralData.commission_cents / 100).toFixed(2)} commission`);

    console.log("========== COMMISSION RECORDING END (SUCCESS) ==========\n");
    return true;
  } catch (error) {
    console.error("========== COMMISSION RECORDING END (ERROR) ==========");
    console.error('❌ Error details:', error);
    console.error('Stack:', error.stack);
    return false;
  }
}

/**
 * Gets earnings summary for an affiliate using server-side filtering
 */
export async function getAffiliateEarningsSummary(affiliateEmail) {
  try {
    // Use server-side filter instead of fetching all and filtering client-side
    const referrals = await base44.entities.AffiliateReferral.filter(
      { affiliate_email: affiliateEmail },
      '-created_date',
      100
    );

    return {
      totalCommission: referrals.reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100,
      pendingCommission: referrals.filter(r => r.status === 'pending' || r.status === 'approved')
        .reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100,
      paidCommission: referrals.filter(r => r.status === 'paid')
        .reduce((sum, r) => sum + (r.commission_cents || 0), 0) / 100,
      totalConversions: referrals.length,
      referrals: referrals
    };
  } catch (error) {
    console.error('Error getting earnings summary:', error);
    return {
      totalCommission: 0,
      pendingCommission: 0,
      paidCommission: 0,
      totalConversions: 0,
      referrals: []
    };
  }
}

/**
 * Tracks an affiliate click
 */
export async function trackAffiliateClick(refCode, itemId, itemType) {
  try {
    const allLinks = await base44.entities.AffiliateLink.list();
    const link = allLinks.find(l => l.code === refCode && l.item_id === itemId && l.item_type === itemType);
    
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
      console.log("✅ Affiliate click tracked for code:", refCode);
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error tracking affiliate click:", error);
    return false;
  }
}

/**
 * Stores referral code in localStorage
 */
export function storeReferralCode(itemId, refCode, expiryDays = 30) {
  const referralData = {
    code: refCode,
    itemId: itemId,
    timestamp: Date.now(),
    expiryDays: expiryDays
  };
  localStorage.setItem(`affiliate_ref_${itemId}`, JSON.stringify(referralData));
  console.log("💾 Stored referral code in localStorage:", refCode);
}

/**
 * Retrieves valid referral code from localStorage
 */
export function getStoredReferralCode(itemId) {
  const stored = localStorage.getItem(`affiliate_ref_${itemId}`);
  if (stored) {
    try {
      const data = JSON.parse(stored);
      const daysSinceClick = (Date.now() - data.timestamp) / (1000 * 60 * 60 * 24);
      if (daysSinceClick <= data.expiryDays) {
        return data.code;
      } else {
        localStorage.removeItem(`affiliate_ref_${itemId}`);
      }
    } catch (e) {
      console.error("Error parsing stored referral:", e);
    }
  }
  return null;
}

/**
 * Clears stored referral code after successful conversion
 */
export function clearStoredReferralCode(itemId) {
  localStorage.removeItem(`affiliate_ref_${itemId}`);
  console.log("🗑️ Cleared stored referral code for item:", itemId);
}