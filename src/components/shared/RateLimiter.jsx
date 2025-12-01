/**
 * Client-side Rate Limiter
 * Helps prevent excessive API calls from the frontend
 * 
 * Note: This is a client-side implementation for UX improvement.
 * True rate limiting should be implemented server-side.
 */

// Store for tracking request timestamps per action
const requestStore = new Map();

// Configuration for different action types
const RATE_LIMITS = {
  default: { maxRequests: 30, windowMs: 60000 }, // 30 requests per minute
  payment: { maxRequests: 5, windowMs: 60000 },  // 5 payment attempts per minute
  delivery_confirm: { maxRequests: 10, windowMs: 60000 }, // 10 delivery confirmations per minute
  order_create: { maxRequests: 10, windowMs: 60000 }, // 10 orders per minute
  message_send: { maxRequests: 30, windowMs: 60000 }, // 30 messages per minute
  review_submit: { maxRequests: 5, windowMs: 300000 }, // 5 reviews per 5 minutes
  affiliate_click: { maxRequests: 100, windowMs: 60000 }, // 100 affiliate clicks per minute
  login_attempt: { maxRequests: 5, windowMs: 300000 }, // 5 login attempts per 5 minutes
  file_upload: { maxRequests: 10, windowMs: 60000 }, // 10 file uploads per minute
  search: { maxRequests: 60, windowMs: 60000 }, // 60 searches per minute
};

/**
 * Check if an action is allowed based on rate limits
 * @param {string} actionType - Type of action (e.g., 'payment', 'order_create')
 * @param {string} identifier - Unique identifier (e.g., user email, IP)
 * @returns {{ allowed: boolean, retryAfter: number, remaining: number }}
 */
export function checkRateLimit(actionType = 'default', identifier = 'anonymous') {
  const config = RATE_LIMITS[actionType] || RATE_LIMITS.default;
  const key = `${actionType}:${identifier}`;
  const now = Date.now();
  
  // Get or initialize request history
  let history = requestStore.get(key) || [];
  
  // Filter out expired requests
  history = history.filter(timestamp => now - timestamp < config.windowMs);
  
  // Check if limit exceeded
  if (history.length >= config.maxRequests) {
    const oldestRequest = Math.min(...history);
    const retryAfter = Math.ceil((oldestRequest + config.windowMs - now) / 1000);
    return {
      allowed: false,
      retryAfter,
      remaining: 0
    };
  }
  
  return {
    allowed: true,
    retryAfter: 0,
    remaining: config.maxRequests - history.length
  };
}

/**
 * Record a request for rate limiting
 * @param {string} actionType - Type of action
 * @param {string} identifier - Unique identifier
 */
export function recordRequest(actionType = 'default', identifier = 'anonymous') {
  const config = RATE_LIMITS[actionType] || RATE_LIMITS.default;
  const key = `${actionType}:${identifier}`;
  const now = Date.now();
  
  let history = requestStore.get(key) || [];
  
  // Filter out expired requests and add new one
  history = history.filter(timestamp => now - timestamp < config.windowMs);
  history.push(now);
  
  requestStore.set(key, history);
}

/**
 * Wrapper function for rate-limited API calls
 * @param {Function} apiCall - The API function to call
 * @param {string} actionType - Type of action for rate limiting
 * @param {string} identifier - Unique identifier
 * @returns {Promise<any>} - Result of the API call
 * @throws {Error} - If rate limited
 */
export async function rateLimitedCall(apiCall, actionType = 'default', identifier = 'anonymous') {
  const { allowed, retryAfter, remaining } = checkRateLimit(actionType, identifier);
  
  if (!allowed) {
    const error = new Error(`Rate limit exceeded. Please try again in ${retryAfter} seconds.`);
    error.code = 'RATE_LIMIT_EXCEEDED';
    error.retryAfter = retryAfter;
    throw error;
  }
  
  // Record the request
  recordRequest(actionType, identifier);
  
  // Execute the API call
  return await apiCall();
}

/**
 * React hook for rate limiting
 * @param {string} actionType - Type of action
 * @param {string} identifier - Unique identifier
 * @returns {{ canProceed: Function, remaining: number, isLimited: boolean }}
 */
export function useRateLimit(actionType = 'default', identifier = 'anonymous') {
  const canProceed = () => {
    const { allowed, retryAfter, remaining } = checkRateLimit(actionType, identifier);
    
    if (!allowed) {
      return { 
        allowed: false, 
        message: `Rate limit exceeded. Please wait ${retryAfter} seconds.`,
        retryAfter
      };
    }
    
    recordRequest(actionType, identifier);
    return { allowed: true, message: '', retryAfter: 0 };
  };
  
  const status = checkRateLimit(actionType, identifier);
  
  return {
    canProceed,
    remaining: status.remaining,
    isLimited: !status.allowed,
    retryAfter: status.retryAfter
  };
}

/**
 * Clear rate limit history for an action/identifier
 * @param {string} actionType - Type of action
 * @param {string} identifier - Unique identifier
 */
export function clearRateLimit(actionType, identifier) {
  const key = `${actionType}:${identifier}`;
  requestStore.delete(key);
}

/**
 * Clear all rate limit history
 */
export function clearAllRateLimits() {
  requestStore.clear();
}

export default {
  checkRateLimit,
  recordRequest,
  rateLimitedCall,
  useRateLimit,
  clearRateLimit,
  clearAllRateLimits
};