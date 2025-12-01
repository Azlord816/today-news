/**
 * Centralized Error Handler for consistent error messages and handling
 */

// Standard user-friendly error messages
const ERROR_MESSAGES = {
  NETWORK_ERROR: "Unable to connect. Please check your internet connection and try again.",
  SERVER_ERROR: "Something went wrong on our end. Please try again in a moment.",
  AUTH_REQUIRED: "Please log in to continue.",
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  PERMISSION_DENIED: "You don't have permission to perform this action.",
  NOT_FOUND: "The requested item could not be found.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  VALIDATION_ERROR: "Please check your input and try again.",
  PAYMENT_FAILED: "Payment could not be processed. Please try again or use a different payment method.",
  UPLOAD_FAILED: "File upload failed. Please try again with a smaller file.",
  GENERIC_ERROR: "An unexpected error occurred. Please try again.",
};

/**
 * Determines the type of error and returns a user-friendly message
 * @param {Error} error - The error object
 * @param {string} context - Optional context for more specific messages
 * @returns {{ title: string, description: string, isRetryable: boolean }}
 */
export function getErrorMessage(error, context = '') {
  // Network/Connection errors
  if (!navigator.onLine || error.message === 'Failed to fetch' || error.name === 'TypeError') {
    return {
      title: "Connection Error",
      description: ERROR_MESSAGES.NETWORK_ERROR,
      isRetryable: true
    };
  }

  // HTTP status code errors
  const status = error?.response?.status || error?.status;
  
  if (status === 401) {
    return {
      title: "Authentication Required",
      description: ERROR_MESSAGES.AUTH_REQUIRED,
      isRetryable: false
    };
  }
  
  if (status === 403) {
    return {
      title: "Access Denied",
      description: ERROR_MESSAGES.PERMISSION_DENIED,
      isRetryable: false
    };
  }
  
  if (status === 404) {
    return {
      title: "Not Found",
      description: context ? `${context} could not be found.` : ERROR_MESSAGES.NOT_FOUND,
      isRetryable: false
    };
  }
  
  if (status === 429) {
    return {
      title: "Too Many Requests",
      description: ERROR_MESSAGES.RATE_LIMITED,
      isRetryable: true
    };
  }
  
  if (status === 422 || status === 400) {
    return {
      title: "Validation Error",
      description: error?.response?.data?.message || ERROR_MESSAGES.VALIDATION_ERROR,
      isRetryable: false
    };
  }
  
  if (status >= 500) {
    return {
      title: "Server Error",
      description: ERROR_MESSAGES.SERVER_ERROR,
      isRetryable: true
    };
  }

  // Context-specific errors
  if (context === 'payment') {
    return {
      title: "Payment Failed",
      description: error.message || ERROR_MESSAGES.PAYMENT_FAILED,
      isRetryable: true
    };
  }

  if (context === 'upload') {
    return {
      title: "Upload Failed",
      description: error.message || ERROR_MESSAGES.UPLOAD_FAILED,
      isRetryable: true
    };
  }

  // Generic fallback
  return {
    title: "Error",
    description: error.message || ERROR_MESSAGES.GENERIC_ERROR,
    isRetryable: true
  };
}

/**
 * Wrapper for async operations with standardized error handling
 * @param {Function} asyncFn - The async function to execute
 * @param {Object} options - Options for error handling
 * @returns {Promise<{ data: any, error: object | null }>}
 */
export async function safeAsync(asyncFn, options = {}) {
  const { context = '', onError, showToast, retries = 0 } = options;
  let lastError = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const data = await asyncFn();
      return { data, error: null };
    } catch (error) {
      lastError = error;
      const errorInfo = getErrorMessage(error, context);
      
      // If not retryable or last attempt, handle the error
      if (!errorInfo.isRetryable || attempt === retries) {
        if (onError) {
          onError(errorInfo);
        }
        if (showToast) {
          showToast({
            title: errorInfo.title,
            description: errorInfo.description,
            variant: "destructive"
          });
        }
        return { data: null, error: errorInfo };
      }
      
      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
    }
  }
  
  return { data: null, error: getErrorMessage(lastError, context) };
}

/**
 * Hook-friendly error state manager
 */
export function createErrorState() {
  return {
    hasError: false,
    errorTitle: '',
    errorDescription: '',
    isRetryable: false,
    
    setError(error, context = '') {
      const errorInfo = getErrorMessage(error, context);
      this.hasError = true;
      this.errorTitle = errorInfo.title;
      this.errorDescription = errorInfo.description;
      this.isRetryable = errorInfo.isRetryable;
      return errorInfo;
    },
    
    clearError() {
      this.hasError = false;
      this.errorTitle = '';
      this.errorDescription = '';
      this.isRetryable = false;
    }
  };
}

export default {
  getErrorMessage,
  safeAsync,
  createErrorState,
  ERROR_MESSAGES
};