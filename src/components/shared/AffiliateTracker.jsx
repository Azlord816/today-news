import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";

/**
 * Global Affiliate Tracker Component
 * Add this to Layout.jsx to track affiliate clicks and handle ended programs
 */
export default function AffiliateTracker() {
  const { toast } = useToast();

  useEffect(() => {
    const trackAffiliateClick = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref');
      
      if (!refCode) return;

      try {
        // Find the affiliate link by code
        const links = await base44.entities.AffiliateLink.filter({ code: refCode });
        
        if (!links || links.length === 0) {
          toast({
            title: "Invalid Affiliate Link",
            description: "This affiliate link could not be found",
            variant: "destructive"
          });
          return;
        }

        const link = links[0];

        // CRITICAL: Check program status
        const programs = await base44.entities.AffiliateProgram.list();
        const program = programs.find(p => p.id === link.program_id);

        if (!program) {
          toast({
            title: "Affiliate Program Not Found",
            description: "This affiliate program no longer exists",
            variant: "destructive"
          });
          return;
        }

        // HANDLE ENDED PROGRAMS
        if (program.status === 'ended' || program.status === 'rejected') {
          toast({
            title: "⚠️ Affiliate Program Ended",
            description: `The affiliate program for this item has been closed. You can still browse and purchase, but no commission will be earned.`,
            duration: 8000
          });

          // Notify the affiliate that someone clicked their old link
          try {
            const users = await base44.entities.User.list();
            const affiliate = users.find(u => u.email === link.affiliate_email);
            
            if (affiliate) {
              const notifications = affiliate.notifications || [];
              notifications.unshift({
                id: Date.now().toString(),
                type: "program_ended_click",
                title: "Click on Ended Program",
                message: `Someone clicked your affiliate link for ${program.name}, but the program has ended. No commission will be earned.`,
                link: null,
                created_at: new Date().toISOString(),
                read: false,
                metadata: { program_id: program.id, link_id: link.id }
              });

              await base44.entities.User.update(affiliate.id, {
                notifications: notifications.slice(0, 50)
              });
            }
          } catch (error) {
            console.error("Error notifying affiliate:", error);
          }

          // Still allow browsing, just don't set cookie
          return;
        }

        // HANDLE PAUSED PROGRAMS
        if (program.status === 'paused') {
          toast({
            title: "Affiliate Program Paused",
            description: "This affiliate program is temporarily paused. Commissions are not being tracked at this time.",
            duration: 6000
          });
          return;
        }

        // Check if link is active
        if (!link.active) {
          toast({
            title: "Inactive Affiliate Link",
            description: "This affiliate link is no longer active",
            variant: "destructive"
          });
          return;
        }

        // Store ref code in cookie (30 days default)
        const cookieDays = program.cookie_window_days || 30;
        
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + cookieDays);
        
        document.cookie = `aff_ref=${refCode}; expires=${expiryDate.toUTCString()}; path=/`;
        document.cookie = `aff_link_id=${link.id}; expires=${expiryDate.toUTCString()}; path=/`;

        // Generate visitor fingerprint
        const fingerprint = generateFingerprint();

        // Detect bot traffic
        const userAgent = navigator.userAgent.toLowerCase();
        const isBot = /bot|crawler|spider|scraper/i.test(userAgent) || navigator.webdriver;

        const deviceType = getDeviceType();
        const browserInfo = getBrowserInfo();

        // Record the click
        const clickData = {
          link_id: link.id,
          affiliate_account_id: link.affiliate_account_id,
          program_id: link.program_id,
          session_id: getSessionId(),
          visitor_id: fingerprint,
          ip_address: null,
          user_agent: navigator.userAgent,
          referer: document.referrer || null,
          device_type: deviceType,
          browser: browserInfo.browser,
          os: browserInfo.os,
          utm_params: {
            campaign: urlParams.get('utm_campaign') || null,
            source: urlParams.get('utm_source') || null,
            medium: urlParams.get('utm_medium') || null,
            term: urlParams.get('utm_term') || null,
            content: urlParams.get('utm_content') || null
          },
          converted: false,
          is_bot: isBot
        };

        await base44.entities.AffiliateClick.create(clickData);

        // Update link click count
        await base44.entities.AffiliateLink.update(link.id, {
          clicks_count: (link.clicks_count || 0) + 1,
          last_clicked_at: new Date().toISOString()
        });

        console.log("✅ Affiliate click tracked:", refCode);

      } catch (error) {
        console.error("Error tracking affiliate click:", error);
      }
    };

    trackAffiliateClick();
  }, []);

  return null;
}

// Helper functions
function generateFingerprint() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'top';
  ctx.font = '14px Arial';
  ctx.fillText('fingerprint', 2, 2);
  const canvasData = canvas.toDataURL();
  
  let hash = 0;
  for (let i = 0; i < canvasData.length; i++) {
    const char = canvasData.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  return `fp_${Math.abs(hash)}_${Date.now()}`;
}

function getSessionId() {
  let sessionId = sessionStorage.getItem('aff_session_id');
  if (!sessionId) {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('aff_session_id', sessionId);
  }
  return sessionId;
}

function getDeviceType() {
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getBrowserInfo() {
  const ua = navigator.userAgent;
  let browser = 'unknown';
  let os = 'unknown';

  if (ua.indexOf('Chrome') > -1 && ua.indexOf('Edg') === -1) browser = 'Chrome';
  else if (ua.indexOf('Safari') > -1 && ua.indexOf('Chrome') === -1) browser = 'Safari';
  else if (ua.indexOf('Firefox') > -1) browser = 'Firefox';
  else if (ua.indexOf('Edg') > -1) browser = 'Edge';
  else if (ua.indexOf('MSIE') > -1 || ua.indexOf('Trident') > -1) browser = 'IE';

  if (ua.indexOf('Windows') > -1) os = 'Windows';
  else if (ua.indexOf('Mac') > -1) os = 'macOS';
  else if (ua.indexOf('Linux') > -1) os = 'Linux';
  else if (ua.indexOf('Android') > -1) os = 'Android';
  else if (ua.indexOf('iOS') > -1 || ua.indexOf('iPhone') > -1 || ua.indexOf('iPad') > -1) os = 'iOS';

  return { browser, os };
}

export function getAffiliateCookie() {
  const cookies = document.cookie.split(';');
  const affRef = cookies.find(c => c.trim().startsWith('aff_ref='));
  const affLinkId = cookies.find(c => c.trim().startsWith('aff_link_id='));
  
  if (affRef && affLinkId) {
    return {
      ref_code: affRef.split('=')[1],
      link_id: affLinkId.split('=')[1]
    };
  }
  
  return null;
}