import { base44 } from "@/api/base44Client";

// Generate session ID (persists for browser session)
const getSessionId = () => {
  let sessionId = sessionStorage.getItem('rec_session_id');
  if (!sessionId) {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('rec_session_id', sessionId);
  }
  return sessionId;
};

// Log when recommendations are shown
export const trackImpression = async (userEmail, items, placement, algorithmUsed = 'activity_based_v1') => {
  if (!userEmail || !items || items.length === 0) return;

  try {
    const sessionId = getSessionId();
    const impressions = items.map((item, index) => ({
      user_email: userEmail,
      item_id: item.id,
      item_type: item.type || item.item_type,
      item_title: item.title || item.name,
      placement,
      algorithm_used: algorithmUsed,
      recommendation_score: item.score || 0,
      position: index + 1,
      session_id: sessionId
    }));

    // Batch create impressions
    await base44.entities.RecommendationImpression.bulkCreate(impressions);
  } catch (error) {
    console.error('Error tracking impressions:', error);
  }
};

// Log when user clicks a recommendation
export const trackClick = async (userEmail, itemId, itemType, placement) => {
  if (!userEmail || !itemId) return;

  try {
    const sessionId = getSessionId();
    
    // Find the most recent impression for this item
    const allImpressions = await base44.entities.RecommendationImpression.list();
    const impression = allImpressions
      .filter(i => 
        i.user_email === userEmail && 
        i.item_id === itemId && 
        i.session_id === sessionId
      )
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];

    if (impression) {
      // Update impression
      await base44.entities.RecommendationImpression.update(impression.id, {
        was_clicked: true,
        clicked_at: new Date().toISOString()
      });

      // Create click record
      const timeToClick = Date.now() - new Date(impression.created_date).getTime();
      await base44.entities.RecommendationClick.create({
        impression_id: impression.id,
        user_email: userEmail,
        item_id: itemId,
        item_type: itemType,
        placement: placement || 'unknown',
        time_to_click_ms: timeToClick
      });
    }
  } catch (error) {
    console.error('Error tracking click:', error);
    // Silently fail - don't disrupt user experience
  }
};

// Log when user completes conversion
export const trackConversion = async (userEmail, itemId, itemType, conversionType) => {
  if (!userEmail || !itemId) return;

  try {
    // Find recent click for this item
    const allClicks = await base44.entities.RecommendationClick.list();
    const recentClick = allClicks
      .filter(c => 
        c.user_email === userEmail && 
        c.item_id === itemId &&
        !c.converted
      )
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))[0];

    if (recentClick) {
      await base44.entities.RecommendationClick.update(recentClick.id, {
        converted: true,
        conversion_type: conversionType,
        converted_at: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error tracking conversion:', error);
  }
};

export default {
  trackImpression,
  trackClick,
  trackConversion
};