import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Users } from "lucide-react";
import { User } from "@/api/entities";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useMessaging } from "@/components/shared/MessagingNotificationSystem";

export default function LiveChatModal({ isOpen, onClose, itemId, itemType, itemTitle, sellerId }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const { addMessage, playNotificationSound } = useMessaging();

  useEffect(() => {
    if (isOpen) {
      loadUser();
      loadMessages();
    }
  }, [isOpen, itemId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadUser = async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);
    } catch (error) {
      console.log("User not logged in");
    }
  };

  const loadMessages = async () => {
    setIsLoading(true);
    try {
      let item;
      if (itemType === 'product') {
        const products = await Product.list();
        item = products.find(p => p.id === itemId);
      } else if (itemType === 'course') {
        const courses = await Course.list();
        item = courses.find(c => c.id === itemId);
      } else if (itemType === 'job') {
        const jobs = await Job.list();
        item = jobs.find(j => j.id === itemId);
      }

      if (item && item.chat_messages) {
        setMessages(item.chat_messages);
      }
    } catch (error) {
      console.error("Error loading messages:", error);
    }
    setIsLoading(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser) return;

    const message = {
      id: Date.now().toString(),
      user_email: currentUser.email,
      user_name: currentUser.full_name || currentUser.email,
      message: newMessage,
      timestamp: new Date().toISOString(),
      isOwn: true
    };

    const updatedMessages = [...messages, message];
    setMessages(updatedMessages);
    setNewMessage("");

    try {
      // Update the item with new message
      if (itemType === 'product') {
        await Product.update(itemId, { chat_messages: updatedMessages });
      } else if (itemType === 'course') {
        await Course.update(itemId, { chat_messages: updatedMessages });
      } else if (itemType === 'job') {
        await Job.update(itemId, { chat_messages: updatedMessages });
      }

      // Notify the seller ONLY (not the sender)
      if (sellerId && sellerId !== currentUser.email) {
        await addMessage(itemId, itemType, itemTitle, newMessage, currentUser.email, sellerId);
        playNotificationSound();
      }

      // Reload messages to get any responses
      setTimeout(() => loadMessages(), 1000);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try again.");
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative z-10 w-full max-w-2xl max-h-[80vh] flex flex-col"
        >
          <Card className="border-0 shadow-2xl bg-white flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Chat with Seller</h2>
                    <p className="text-sm text-slate-600">{itemTitle}</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
              </div>
              <Badge variant="outline" className="text-xs">
                {itemType}
              </Badge>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {isLoading ? (
                <div className="text-center py-12">
                  <p className="text-slate-600">Loading messages...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-600 font-medium">No messages yet</p>
                  <p className="text-sm text-slate-500 mt-2">Start the conversation with the seller!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOwn = currentUser && msg.user_email === currentUser.email;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[70%]`}>
                        {!isOwn && (
                          <p className="text-xs font-semibold text-slate-600 mb-1">{msg.user_name}</p>
                        )}
                        <div
                          className={`p-4 rounded-2xl ${
                            isOwn
                              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white'
                              : 'bg-slate-100 text-slate-900'
                          }`}
                        >
                          <p className="text-sm">{msg.message}</p>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </motion.div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-6 border-t border-slate-200 flex-shrink-0">
              {currentUser ? (
                <form onSubmit={handleSend} className="flex gap-3">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="h-12 rounded-xl border-2"
                  />
                  <Button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="h-12 px-6 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl"
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </form>
              ) : (
                <div className="text-center py-4">
                  <p className="text-slate-600 mb-4">Please log in to chat with the seller</p>
                  <Button
                    onClick={() => User.login()}
                    className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700"
                  >
                    Log In
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}