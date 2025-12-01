import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Send, Users, Loader2, Smile, Image as ImageIcon, X, AtSign, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { useMessaging } from "@/components/shared/MessagingNotificationSystem";
import { format, formatDistanceToNow } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getErrorMessage } from "@/components/shared/ErrorHandler";
import { useToast } from "@/components/ui/use-toast";

const EMOJI_CATEGORIES = {
  "Smileys": ["😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘"],
  "Gestures": ["👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👋", "🤚", "✋", "👏", "🙌", "🤝", "🙏", "💪"],
  "Hearts": ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "💕", "💞", "💓", "💗", "💖", "💘"],
  "Objects": ["🎉", "🎊", "🎁", "🎈", "🔥", "⭐", "✨", "💫", "🌟", "💯", "✅", "❌", "📱", "💻", "📷"]
};

export default function EmbeddedLiveChat({ itemId, itemType, itemTitle, sellerId, sellerName }) {
  const { toast } = useToast();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isPolling, setIsPolling] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const previousMessageCount = useRef(0);
  const pollIntervalRef = useRef(null);
  const { markChatAsActive, markChatAsInactive } = useMessaging();

  useEffect(() => {
    loadUser();
    loadOrCreateConversation();
    markChatAsActive(itemId);
    
    // Poll for new messages every 10 seconds
    pollIntervalRef.current = setInterval(() => {
      if (document.visibilityState === 'visible' && !isPolling && conversation) {
        loadMessages(conversation.id, true);
      }
    }, 10000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      markChatAsInactive();
    };
  }, [itemId]);

  useEffect(() => {
    if (conversation) {
      loadMessages(conversation.id);
    }
  }, [conversation]);

  useEffect(() => {
    if (messages.length > previousMessageCount.current) {
      scrollToBottom();
    }
    previousMessageCount.current = messages.length;
  }, [messages]);

  const loadUser = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
    } catch (error) {
      if (error.response?.status !== 429) {
        console.log("User not logged in");
      }
    }
  };

  const loadOrCreateConversation = async () => {
    setIsLoading(true);
    try {
      const allConversations = await base44.entities.Conversation.list();
      
      // Find existing public conversation for this item
      let conv = allConversations.find(c => 
        c.channel_type === 'item_public' &&
        c.visibility === 'public' &&
        c.item_ref_id === itemId
      );

      if (!conv) {
        // Create public conversation for this item
        conv = await base44.entities.Conversation.create({
          channel_type: 'item_public',
          visibility: 'public',
          item_ref_type: itemType,
          item_ref_id: itemId,
          item_title: itemTitle,
          topic: `Discussion: ${itemTitle}`,
          state: 'open',
          participants: [],
          message_count: 0
        });
      }

      setConversation(conv);
    } catch (error) {
      const errorInfo = getErrorMessage(error, 'loading chat');
      if (error.response?.status !== 429) {
        console.error("Error loading conversation:", error);
        setLoadError(errorInfo);
      }
    }
    setIsLoading(false);
  };

  const loadMessages = async (conversationId, silent = false) => {
    if (isPolling) return;
    
    if (!silent) setIsLoading(true);
    setIsPolling(true);
    
    try {
      const allMessages = await base44.entities.Message.list();
      const conversationMessages = allMessages
        .filter(m => m.conversation_id === conversationId && !m.deleted_at)
        .sort((a, b) => new Date(a.created_date) - new Date(b.created_date));

      setMessages(conversationMessages);
      
      // Calculate online users (messaged in last 5 minutes)
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const recentUsers = conversationMessages
        .filter(m => new Date(m.created_date).getTime() > fiveMinutesAgo)
        .map(m => m.sender_email)
        .filter((email, index, self) => self.indexOf(email) === index);
      setOnlineUsers(recentUsers);
    } catch (error) {
      if (error.response?.status === 429) {
        console.log("Rate limited - will retry later");
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
        setTimeout(() => {
          pollIntervalRef.current = setInterval(() => {
            if (document.visibilityState === 'visible' && !isPolling && conversation) {
              loadMessages(conversation.id, true);
            }
          }, 10000);
        }, 30000);
      } else {
        console.error("Error loading messages:", error);
      }
    }
    
    setIsPolling(false);
    if (!silent) setIsLoading(false);
  };

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: "Invalid File", description: "Please upload an image file.", variant: "destructive" });
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File Too Large", description: "Please upload an image smaller than 5MB.", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setUploadedImage(file_url);
    } catch (error) {
      console.error("Upload error:", error);
      const errorInfo = getErrorMessage(error, 'upload');
      toast({ title: errorInfo.title, description: errorInfo.description, variant: "destructive" });
    }
    setIsUploading(false);
  };

  const insertEmoji = (emoji) => {
    setNewMessage(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  const insertMention = () => {
    setNewMessage(prev => prev + `@${sellerName || 'seller'} `);
  };

  const renderMessageText = (text) => {
    const mentionRegex = /@(\w+)/g;
    const parts = text.split(mentionRegex);
    
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <span key={index} className="bg-cyan-100 text-cyan-700 px-1 rounded font-semibold">
            @{part}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  const addUserToConversation = async (userEmail, userName) => {
    if (!conversation) return;

    const participants = conversation.participants || [];
    const alreadyParticipant = participants.some(p => p.user_email === userEmail);
    
    if (!alreadyParticipant) {
      participants.push({
        user_email: userEmail,
        user_name: userName,
        role: userEmail === sellerId ? 'seller' : 'buyer',
        joined_at: new Date().toISOString()
      });

      await base44.entities.Conversation.update(conversation.id, { participants });
      setConversation({ ...conversation, participants });
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !uploadedImage) || !currentUser || isSending || !conversation) return;

    setIsSending(true);
    
    try {
      // Add user to conversation participants if not already
      await addUserToConversation(currentUser.email, currentUser.full_name || currentUser.email);

      // Create message
      const messageData = {
        conversation_id: conversation.id,
        sender_email: currentUser.email,
        sender_name: currentUser.full_name || currentUser.email,
        item_id: itemId,
        item_type: itemType,
        item_title: itemTitle,
        message_text: newMessage,
        visibility: 'public',
        is_read: false,
        metadata: {}
      };

      if (uploadedImage) {
        messageData.attachments = [{
          url: uploadedImage,
          type: 'image',
          name: 'uploaded_image'
        }];
      }

      await base44.entities.Message.create(messageData);

      // Update conversation
      await base44.entities.Conversation.update(conversation.id, {
        last_message_at: new Date().toISOString(),
        message_count: (conversation.message_count || 0) + 1
      });

      setNewMessage("");
      setUploadedImage(null);

      // Reload messages after a short delay
      setTimeout(() => loadMessages(conversation.id, true), 1000);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorInfo = getErrorMessage(error, 'sending message');
      toast({ title: errorInfo.title, description: errorInfo.description, variant: "destructive" });
    }
    
    setIsSending(false);
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6 text-center">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-3" />
          <p className="text-slate-600">Loading chat...</p>
        </CardContent>
      </Card>
    );
  }

  if (loadError) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="font-semibold text-slate-800">{loadError.title}</p>
          <p className="text-sm text-slate-600 mt-1">{loadError.description}</p>
          {loadError.isRetryable && (
            <Button onClick={() => { setLoadError(null); loadOrCreateConversation(); }} className="mt-4">
              Try Again
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-lg">Live Discussion</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-sm text-slate-600">{onlineUsers.length} online</span>
              </div>
            </div>
          </div>
          <Badge variant="outline" className="text-sm">
            {messages.length} messages
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Messages Container - REDUCED HEIGHT BY 30% */}
        <div 
          ref={chatContainerRef}
          className="h-[280px] overflow-y-auto p-6 space-y-4"
        >
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isCurrentUser = msg.sender_email === currentUser?.email;
              const isSeller = msg.sender_email === sellerId;
              
              return (
                <div
                  key={msg.id || idx}
                  className={`flex gap-3 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <Avatar className="h-10 w-10 flex-shrink-0">
                    <AvatarFallback className={`${isSeller ? 'bg-gradient-to-br from-amber-500 to-orange-600' : 'bg-gradient-to-br from-indigo-500 to-purple-600'} text-white text-sm`}>
                      {msg.sender_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>

                  <div className={`flex-1 max-w-[70%] ${isCurrentUser ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-sm font-semibold text-slate-900 ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                        {isCurrentUser ? 'You' : msg.sender_name}
                      </span>
                      {isSeller && (
                        <Badge className="bg-amber-100 text-amber-700 text-xs">
                          Seller
                        </Badge>
                      )}
                    </div>

                    <div className={`rounded-2xl px-4 py-3 ${
                      isCurrentUser 
                        ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white' 
                        : 'bg-slate-100 text-slate-900'
                    }`}>
                      {msg.message_text && (
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {renderMessageText(msg.message_text)}
                        </p>
                      )}
                      {msg.attachments && msg.attachments.length > 0 && msg.attachments[0].url && (
                        <img 
                          src={msg.attachments[0].url} 
                          alt="Shared image" 
                          className="mt-2 rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => window.open(msg.attachments[0].url, '_blank')}
                        />
                      )}
                    </div>

                    <span className="text-xs text-slate-500 mt-1">
                      {formatDistanceToNow(new Date(msg.created_date), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Image Preview */}
        {uploadedImage && (
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50">
            <div className="relative inline-block">
              <img 
                src={uploadedImage} 
                alt="Upload preview" 
                className="h-20 rounded-lg"
              />
              <button
                onClick={() => setUploadedImage(null)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 border-t border-slate-200">
          {currentUser ? (
            <form onSubmit={handleSend} className="flex items-end gap-2">
              <div className="flex-1 relative">
                <Textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message... Use @seller to mention the seller"
                  className="pr-4 resize-none rounded-xl border-2 border-slate-200 focus:border-indigo-500"
                  rows={2}
                  disabled={isSending || isUploading}
                />
              </div>

              {/* Emoji Picker */}
              <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-xl border-2"
                  >
                    <Smile className="w-5 h-5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4">
                  <div className="space-y-4">
                    {Object.entries(EMOJI_CATEGORIES).map(([category, emojis]) => (
                      <div key={category}>
                        <p className="text-xs font-semibold text-slate-600 mb-2">{category}</p>
                        <div className="grid grid-cols-8 gap-2">
                          {emojis.map(emoji => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => insertEmoji(emoji)}
                              className="text-2xl hover:bg-slate-100 rounded p-1 transition-colors"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Mention Button */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-xl border-2"
                onClick={insertMention}
              >
                <AtSign className="w-5 h-5" />
              </Button>

              {/* Image Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-xl border-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <ImageIcon className="w-5 h-5" />
                )}
              </Button>

              {/* Send Button */}
              <Button
                type="submit"
                size="icon"
                className="h-12 w-12 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700"
                disabled={(!newMessage.trim() && !uploadedImage) || isSending}
              >
                {isSending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </form>
          ) : (
            <div className="text-center py-4">
              <p className="text-slate-600 mb-3">Please log in to join the discussion</p>
              <Button
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                className="bg-gradient-to-r from-indigo-600 to-blue-600"
              >
                Log In to Chat
              </Button>
            </div>
          )}

          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
            💡 Tip: Use @seller to get the seller's attention, send images, and use emojis!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}