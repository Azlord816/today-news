import { base44 } from "@/api/base44Client";

// Debounce mechanism to prevent too many requests
let activityQueue = [];
let isProcessing = false;
let lastProcessTime = 0;
const MIN_PROCESS_INTERVAL = 10000; // 10 seconds

const processActivityQueue = async () => {
  if (isProcessing || activityQueue.length === 0) return;
  
  isProcessing = true;
  lastProcessTime = Date.now();
  
  const activitiesToSave = [...activityQueue];

  try {
    const user = await base44.auth.me();
    const activities = user.activities || [];
    
    activities.push(...activitiesToSave);
    
    const trimmedActivities = activities.slice(-100);
    
    await base44.auth.updateMe({ activities: trimmedActivities });
    
    console.log(`Tracked ${activitiesToSave.length} activities`);
    activityQueue = []; 
  } catch (error) {
    if (error.response?.status === 429) {
      console.log("Rate limited - activities will be retried later.");
    } else {
      console.error("Failed to process activity queue:", error.message || error);
    }
  } finally {
    isProcessing = false;
  }
};

// Export as a utility function, not a component
export default async function trackActivity(action, itemType, itemId, itemTitle) {
  if (!action || !itemType || !itemId || !itemTitle) return;

  try {
    const newActivity = {
      action,
      item_type: itemType,
      item_id: itemId,
      item_title: itemTitle,
      timestamp: new Date().toISOString()
    };
    
    activityQueue.push(newActivity);
    
    const now = Date.now();
    if (!isProcessing && (now - lastProcessTime) >= MIN_PROCESS_INTERVAL) {
      await processActivityQueue();
    }
  } catch (error) {
    if (error.response?.status !== 429) {
      console.error("Failed to track activity:", error.message || error);
    }
  }
}

// Process any remaining activities periodically
if (typeof window !== 'undefined') {
  setInterval(() => {
    if (activityQueue.length > 0 && !isProcessing) {
      processActivityQueue();
    }
  }, MIN_PROCESS_INTERVAL);
}