import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { MessageSquare, Send, Search, Users, Eye, EyeOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function MessagesCenter() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const allConversations = await base44.entities.Conversation.list();
      
      // Get conversations where user is a participant
      const userConversations = allConversations.filter(c => 
        c.participants.some(p => p.user_email === user.email && !p.left_at)
      );

      // Sort by last message time
      userConversations.sort((a, b) => {
        const aTime = a.last_message_at ? new Date(a.last_message_at) : new Date(a.created_date);
        const bTime = b.last_message_at ? new Date(b.last_message_at) : new Date(b.created_date);
        return bTime - aTime;
      });

      setConversations(userConversations);

      // Auto-select first conversation if exists
      if (userConversations.length > 0 && !selectedConversation) {
        setSelectedConversation(userConversations[0]);
      }
    } catch (error) {
      console.error("Error loading conversations:", error);
      toast({
        title: "Error",
        description: "Failed to load conversations",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const loadMessages = async (conversationId) => {
    try {
      const allMessages = await base44.entities.Message.list();
      const conversationMessages = allMessages
        .filter(m => m.conversation_id === conversationId && !m.deleted_at)
        .sort((a, b) => new Date(a.created_date) - new Date(b.created_date));

      setMessages(conversationMessages);

      // Mark unread messages as read
      const unreadMessages = conversationMessages.filter(
        m => m.recipient_email === currentUser?.email && !m.is_read
      );
      
      for (const msg of unreadMessages) {
        await base44.entities.Message.update(msg.id, { is_read: true });
      }

      if (unreadMessages.length > 0) {
        loadData(); // Refresh to update unread counts
      }
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    setIsSending(true);

    try {
      // Find other participant (seller/buyer)
      const otherParticipant = selectedConversation.participants.find(
        p => p.user_email !== currentUser.email
      );

      await base44.entities.Message.create({
        conversation_id: selectedConversation.id,
        sender_email: currentUser.email,
        sender_name: currentUser.full_name,
        recipient_email: otherParticipant.user_email,
        recipient_name: otherParticipant.user_name,
        item_id: selectedConversation.item_ref_id,
        item_type: selectedConversation.item_ref_type,
        item_title: selectedConversation.item_title,
        message_text: newMessage,
        visibility: selectedConversation.visibility,
        is_read: false
      });

      // Update conversation
      await base44.entities.Conversation.update(selectedConversation.id, {
        last_message_at: new Date().toISOString(),
        message_count: (selectedConversation.message_count || 0) + 1
      });

      setNewMessage("");
      loadMessages(selectedConversation.id);
      loadData();
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Failed to send",
        description: "Please try again",
        variant: "destructive"
      });
    }

    setIsSending(false);
  };

  const getUnreadCount = (conversation) => {
    return messages.filter(
      m => m.conversation_id === conversation.id && 
      m.recipient_email === currentUser?.email && 
      !m.is_read
    ).length;
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants.find(p => p.user_email !== currentUser?.email);
  };

  const filteredConversations = conversations.filter(c => {
    if (!searchTerm) return true;
    const other = getOtherParticipant(c);
    return (
      c.topic?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.item_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      other?.user_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const privateConversations = filteredConversations.filter(c => c.visibility === 'private');
  const publicConversations = filteredConversations.filter(c => c.visibility === 'public');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Messages
              </h1>
              <p className="text-slate-600 mt-1">Your conversations and inquiries</p>
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Conversations List */}
          <div className="lg:col-span-1">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Tabs defaultValue="private" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="private">
                      <EyeOff className="w-4 h-4 mr-2" />
                      Private ({privateConversations.length})
                    </TabsTrigger>
                    <TabsTrigger value="public">
                      <Eye className="w-4 h-4 mr-2" />
                      Public ({publicConversations.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="private" className="mt-4 space-y-2">
                    {privateConversations.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-8">
                        No private conversations yet
                      </p>
                    ) : (
                      privateConversations.map((conv) => {
                        const other = getOtherParticipant(conv);
                        const unread = getUnreadCount(conv);
                        const isSelected = selectedConversation?.id === conv.id;

                        return (
                          <div
                            key={conv.id}
                            onClick={() => setSelectedConversation(conv)}
                            className={`p-4 rounded-xl cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-indigo-100 border-2 border-indigo-500'
                                : 'bg-slate-50 hover:bg-slate-100'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <p className="font-semibold text-sm text-slate-900 line-clamp-1">
                                {other?.user_name || 'Unknown'}
                              </p>
                              {unread > 0 && (
                                <Badge className="bg-red-500 text-white">{unread}</Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                              {conv.item_title}
                            </p>
                            {conv.last_message_at && (
                              <p className="text-xs text-slate-500">
                                {format(new Date(conv.last_message_at), 'MMM d, h:mm a')}
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </TabsContent>

                  <TabsContent value="public" className="mt-4 space-y-2">
                    {publicConversations.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-8">
                        No public threads yet
                      </p>
                    ) : (
                      publicConversations.map((conv) => {
                        const isSelected = selectedConversation?.id === conv.id;

                        return (
                          <div
                            key={conv.id}
                            onClick={() => setSelectedConversation(conv)}
                            className={`p-4 rounded-xl cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-indigo-100 border-2 border-indigo-500'
                                : 'bg-slate-50 hover:bg-slate-100'
                            }`}
                          >
                            <p className="font-semibold text-sm text-slate-900 line-clamp-1 mb-2">
                              {conv.topic || conv.item_title}
                            </p>
                            <div className="flex items-center gap-2">
                              <Users className="w-3 h-3 text-slate-500" />
                              <p className="text-xs text-slate-600">
                                {conv.message_count || 0} messages
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </TabsContent>
                </Tabs>
              </CardHeader>
            </Card>
          </div>

          {/* Messages Panel */}
          <div className="lg:col-span-2">
            {selectedConversation ? (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm h-[600px] flex flex-col">
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {selectedConversation.visibility === 'private' ? (
                          <>
                            <EyeOff className="w-5 h-5 text-slate-600" />
                            {getOtherParticipant(selectedConversation)?.user_name || 'Chat'}
                          </>
                        ) : (
                          <>
                            <Eye className="w-5 h-5 text-slate-600" />
                            {selectedConversation.topic || 'Public Chat'}
                          </>
                        )}
                      </CardTitle>
                      {selectedConversation.item_title && (
                        <p className="text-sm text-slate-600 mt-1">
                          Re: {selectedConversation.item_title}
                        </p>
                      )}
                    </div>
                    {selectedConversation.item_ref_id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const pageMap = {
                            product: "ProductDetail",
                            course: "CourseDetail",
                            job: "JobDetail"
                          };
                          const pageName = pageMap[selectedConversation.item_ref_type];
                          if (pageName) {
                            navigate(`${createPageUrl(pageName)}?id=${selectedConversation.item_ref_id}`);
                          }
                        }}
                      >
                        View Item
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.map((msg) => {
                    const isOwn = msg.sender_email === currentUser?.email;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl p-4 ${
                            isOwn
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-900'
                          }`}
                        >
                          <p className="text-sm font-semibold mb-1">
                            {msg.sender_name}
                          </p>
                          <p className="text-sm mb-2">{msg.message_text}</p>
                          <p className={`text-xs ${isOwn ? 'text-indigo-200' : 'text-slate-500'}`}>
                            {format(new Date(msg.created_date), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>

                <div className="border-t p-4">
                  <div className="flex gap-3">
                    <Textarea
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      className="flex-1 resize-none"
                      rows={2}
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={isSending || !newMessage.trim()}
                      className="bg-gradient-to-r from-indigo-600 to-blue-600"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm h-[600px] flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">Select a conversation to start messaging</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}