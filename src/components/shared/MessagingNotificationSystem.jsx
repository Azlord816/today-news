import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "@/api/entities";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

const MessagingContext = createContext();

export const useMessaging = () => {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error("useMessaging must be used within MessagingProvider");
  }
  return context;
};

export function MessagingProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifiedMessageIds, setNotifiedMessageIds] = useState(new Set());
  const [isChecking, setIsChecking] = useState(false);
  const [activeChatId, setActiveChatId] = useState(null);
  const [lastCheckTime, setLastCheckTime] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  useEffect(() => {
    loadUser();
    
    // Increased interval to 60 seconds to reduce API calls
    const interval = setInterval(() => {
      const now = Date.now();
      // Only check if:
      // 1. Not currently checking
      // 2. Page is visible
      // 3. At least 60 seconds have passed since last check
      // 4. Less than 3 consecutive errors
      if (!isChecking && 
          document.visibilityState === 'visible' && 
          now - lastCheckTime > 60000 &&
          consecutiveErrors < 3) {
        checkForNewMessages();
      }
    }, 60000); // Check every 60 seconds

    const handleVisibilityChange = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible' && 
          !isChecking && 
          now - lastCheckTime > 60000 &&
          consecutiveErrors < 3) {
        checkForNewMessages();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isChecking, lastCheckTime, consecutiveErrors, activeChatId]);

  const loadUser = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
      
      if (user.messages) {
        const unread = user.messages.filter(m => !m.read);
        setUnreadMessages(unread);
      }
      setConsecutiveErrors(0);
    } catch (error) {
      if (error.response?.status !== 429 && error.message !== "Network Error") {
        console.log("User not logged in");
      }
    }
  };

  const checkForNewMessages = async () => {
    if (!currentUser || isChecking) return;

    setIsChecking(true);
    setLastCheckTime(Date.now());
    
    try {
      const user = await User.me();
      const messages = user.messages || [];
      const newUnread = messages.filter(m => !m.read);
      
      // Check for NEW messages that we haven't notified about yet
      // AND that are not from the currently active chat
      newUnread.forEach(message => {
        const isFromActiveChat = activeChatId && message.itemId === activeChatId;
        
        if (!notifiedMessageIds.has(message.id) && !isFromActiveChat) {
          playNotificationSound();
          showNotification(message);
          setNotifiedMessageIds(prev => new Set([...prev, message.id]));
        }
      });
      
      setUnreadMessages(newUnread);
      setConsecutiveErrors(0); // Reset error count on success
    } catch (error) {
      setConsecutiveErrors(prev => prev + 1);
      
      if (error.response?.status === 429) {
        console.log("Rate limited - will retry in 60 seconds");
      } else if (error.message === "Network Error") {
        console.log("Network error - will retry in 60 seconds");
      } else {
        console.error("Error checking messages:", error.message || error);
      }
    } finally {
      setIsChecking(false);
    }
  };

  const playNotificationSound = () => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.error("Error playing sound:", error);
    }
  };

  const showNotification = (message) => {
    const notification = {
      id: message.id,
      ...message,
      timestamp: new Date()
    };
    
    setNotifications(prev => [...prev, notification]);

    setTimeout(() => {
      removeNotification(notification.id);
    }, 5000);
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const markChatAsActive = (chatId) => {
    setActiveChatId(chatId);
    // Auto-mark messages from this chat as read
    if (currentUser && currentUser.messages) {
      const messages = currentUser.messages.map(m => 
        m.itemId === chatId ? { ...m, read: true } : m
      );
      User.updateMyUserData({ messages }).catch(err => {
        if (err.response?.status !== 429) {
          console.error("Error marking as read:", err);
        }
      });
    }
  };

  const markChatAsInactive = () => {
    setActiveChatId(null);
  };

  const addMessage = async (itemId, itemType, itemTitle, message, fromUser, toUserEmail) => {
    if (!toUserEmail) return;

    try {
      const users = await User.list();
      const recipient = users.find(u => u.email === toUserEmail);
      
      if (!recipient) return;

      const newMessage = {
        id: Date.now().toString(),
        itemId,
        itemType,
        itemTitle,
        message,
        fromUser,
        toUser: toUserEmail,
        read: false,
        timestamp: new Date().toISOString()
      };

      const messages = recipient.messages || [];
      messages.push(newMessage);

      await User.update(recipient.id, { messages });
    } catch (error) {
      if (error.response?.status !== 429) {
        console.error("Error adding message:", error);
      }
    }
  };

  const markAsRead = async (messageId) => {
    if (!currentUser) return;

    const messages = (currentUser.messages || []).map(m => 
      m.id === messageId ? { ...m, read: true } : m
    );

    try {
      await User.updateMyUserData({ messages });
      setUnreadMessages(messages.filter(m => !m.read));
      setCurrentUser({ ...currentUser, messages });
      
      setNotifiedMessageIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(messageId);
        return newSet;
      });
    } catch (error) {
      if (error.response?.status !== 429) {
        console.error("Error marking message as read:", error);
      }
    }
  };

  const markAllAsRead = async () => {
    if (!currentUser) return;

    const messages = (currentUser.messages || []).map(m => ({ ...m, read: true }));

    try {
      await User.updateMyUserData({ messages });
      setUnreadMessages([]);
      setCurrentUser({ ...currentUser, messages });
      setNotifiedMessageIds(new Set());
    } catch (error) {
      if (error.response?.status !== 429) {
        console.error("Error marking all messages as read:", error);
      }
    }
  };

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
  };

  const value = {
    unreadMessages,
    unreadCount: unreadMessages.length,
    notifications,
    addMessage,
    markAsRead,
    markAllAsRead,
    removeNotification,
    soundEnabled,
    toggleSound,
    playNotificationSound,
    markChatAsActive,
    markChatAsInactive
  };

  return (
    <MessagingContext.Provider value={value}>
      {children}
      <NotificationToasts 
        notifications={notifications}
        onClose={removeNotification}
      />
    </MessagingContext.Provider>
  );
}

function NotificationToasts({ notifications, onClose }) {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm">
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 100, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.8 }}
            className="bg-white rounded-xl shadow-2xl border-2 border-indigo-200 overflow-hidden"
          >
            <div className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 animate-pulse">
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-bold text-slate-900 text-sm">New Message</h4>
                    <button
                      onClick={() => onClose(notification.id)}
                      className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors flex-shrink-0"
                    >
                      <X className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-indigo-600 mb-1">{notification.fromUser}</p>
                  <p className="text-sm text-slate-700 mb-2 line-clamp-2">{notification.message}</p>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      {notification.itemType}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-indigo-600 to-blue-600" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function MessageCounterBadge({ className = "" }) {
  const { unreadCount } = useMessaging();

  if (unreadCount === 0) return null;

  return (
    <div className={`absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center shadow-lg ${className}`}>
      <span className="text-white text-xs font-bold">
        {unreadCount > 9 ? '9+' : unreadCount}
      </span>
    </div>
  );
}

export default MessagingProvider;