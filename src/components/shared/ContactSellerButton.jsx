import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { getErrorMessage } from "@/components/shared/ErrorHandler";

export default function ContactSellerButton({ itemType, itemId, itemTitle, sellerEmail, sellerName }) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  React.useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
    } catch (error) {
      console.log("User not logged in");
    }
  };

  const handleSend = async () => {
    if (!message.trim()) {
      toast({
        title: "Empty message",
        description: "Please enter a message",
        variant: "destructive"
      });
      return;
    }

    if (!currentUser) {
      toast({
        title: "Please log in",
        description: "You need to be logged in to send messages",
        variant: "destructive"
      });
      return;
    }

    setIsSending(true);

    try {
      // Find or create private conversation for this buyer-seller-item combo
      const allConversations = await base44.entities.Conversation.list();
      
      let conversation = allConversations.find(c => 
        c.channel_type === 'item_private' &&
        c.visibility === 'private' &&
        c.item_ref_id === itemId &&
        c.participants.some(p => p.user_email === currentUser.email) &&
        c.participants.some(p => p.user_email === sellerEmail)
      );

      if (!conversation) {
        // Create new conversation
        conversation = await base44.entities.Conversation.create({
          channel_type: 'item_private',
          visibility: 'private',
          item_ref_type: itemType,
          item_ref_id: itemId,
          item_title: itemTitle,
          topic: `Inquiry about ${itemTitle}`,
          state: 'open',
          participants: [
            {
              user_email: currentUser.email,
              user_name: currentUser.full_name,
              role: 'buyer',
              joined_at: new Date().toISOString()
            },
            {
              user_email: sellerEmail,
              user_name: sellerName,
              role: 'seller',
              joined_at: new Date().toISOString()
            }
          ],
          message_count: 0
        });
      }

      // Create message
      await base44.entities.Message.create({
        conversation_id: conversation.id,
        sender_email: currentUser.email,
        sender_name: currentUser.full_name,
        recipient_email: sellerEmail,
        recipient_name: sellerName,
        item_id: itemId,
        item_type: itemType,
        item_title: itemTitle,
        message_text: message,
        visibility: 'private',
        is_read: false
      });

      // Update conversation
      await base44.entities.Conversation.update(conversation.id, {
        last_message_at: new Date().toISOString(),
        message_count: (conversation.message_count || 0) + 1
      });

      toast({
        title: "Message sent!",
        description: "The seller will be notified"
      });

      setMessage("");
      setIsOpen(false);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorInfo = getErrorMessage(error, 'sending message');
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive"
      });
    }

    setIsSending(false);
  };

  if (!currentUser || currentUser.email === sellerEmail) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
          <MessageSquare className="w-4 h-4 mr-2" />
          Contact Seller
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Message to Seller</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-slate-600 mb-2">
              Regarding: <strong>{itemTitle}</strong>
            </p>
            <p className="text-sm text-slate-600">
              To: <strong>{sellerName}</strong>
            </p>
          </div>
          <Textarea
            placeholder="Ask about the product, shipping, customization, etc..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-[150px]"
          />
          <Button
            onClick={handleSend}
            disabled={isSending}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600"
          >
            {isSending ? (
              "Sending..."
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Message
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}