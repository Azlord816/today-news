import React, { useState } from "react";
import { Product } from "@/api/entities";
import { Course } from "@/api/entities";
import { Job } from "@/api/entities";
import { Article } from "@/api/entities";
import { motion } from "framer-motion";
import { X, Save, MessageSquare, CheckCircle, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ContentModerationModal({ content, isOpen, onClose, onSave }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [editedContent, setEditedContent] = useState(content);
  const [adminComment, setAdminComment] = useState("");

  const handleSaveChanges = async () => {
    setIsProcessing(true);
    try {
      const Entity = {
        product: Product,
        course: Course,
        job: Job,
        article: Article
      }[content.contentType];

      const adminComments = editedContent.admin_comments || [];
      if (adminComment.trim()) {
        adminComments.push({
          comment: adminComment,
          admin_email: editedContent.currentAdminEmail || "admin",
          timestamp: new Date().toISOString()
        });
      }

      const updateData = {
        ...editedContent,
        admin_comments: adminComments
      };

      delete updateData.contentType;
      delete updateData.currentAdminEmail;

      await Entity.update(content.id, updateData);
      alert("Content updated successfully!");
      onSave();
      onClose();
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save changes");
    }
    setIsProcessing(false);
  };

  const handleApprove = async () => {
    setIsProcessing(true);
    try {
      const Entity = {
        product: Product,
        course: Course,
        job: Job,
        article: Article
      }[content.contentType];

      const statusMap = {
        product: 'active',
        course: 'published',
        job: 'active',
        article: null
      };

      const updateData = { admin_approved: true };
      if (statusMap[content.contentType]) {
        updateData.status = statusMap[content.contentType];
      }

      await Entity.update(content.id, updateData);
      alert("Content approved!");
      onSave();
      onClose();
    } catch (error) {
      console.error("Approve error:", error);
      alert("Failed to approve content");
    }
    setIsProcessing(false);
  };

  const handleReject = async () => {
    if (!confirm("Are you sure you want to reject this content?")) return;
    
    setIsProcessing(true);
    try {
      const Entity = {
        product: Product,
        course: Course,
        job: Job,
        article: Article
      }[content.contentType];

      await Entity.update(content.id, {
        admin_approved: false,
        status: 'draft',
        admin_rejection_reason: adminComment || "Content does not meet quality standards"
      });
      alert("Content rejected");
      onSave();
      onClose();
    } catch (error) {
      console.error("Reject error:", error);
      alert("Failed to reject content");
    }
    setIsProcessing(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-indigo-600" />
            Moderate {content.contentType.charAt(0).toUpperCase() + content.contentType.slice(1)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Content Status */}
          <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
            <div className="flex-1">
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Status</Label>
              <Select
                value={editedContent.status || 'draft'}
                onValueChange={(value) => setEditedContent({...editedContent, status: value})}
              >
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {content.contentType === 'product' && (
                    <>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                      <SelectItem value="discontinued">Discontinued</SelectItem>
                    </>
                  )}
                  {content.contentType === 'course' && (
                    <>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </>
                  )}
                  {content.contentType === 'job' && (
                    <>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">Approval Status</Label>
              <Badge className={editedContent.admin_approved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}>
                {editedContent.admin_approved ? "Approved" : "Pending"}
              </Badge>
            </div>
          </div>

          {/* Edit Fields */}
          <div className="space-y-4">
            {content.contentType === 'product' && (
              <>
                <div>
                  <Label>Product Name</Label>
                  <Input
                    value={editedContent.name || ''}
                    onChange={(e) => setEditedContent({...editedContent, name: e.target.value})}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={editedContent.description || ''}
                    onChange={(e) => setEditedContent({...editedContent, description: e.target.value})}
                    className="mt-2 min-h-32"
                    rows={6}
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Price</Label>
                    <Input
                      type="number"
                      value={editedContent.price || 0}
                      onChange={(e) => setEditedContent({...editedContent, price: parseFloat(e.target.value)})}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Stock Quantity</Label>
                    <Input
                      type="number"
                      value={editedContent.stock_quantity || 0}
                      onChange={(e) => setEditedContent({...editedContent, stock_quantity: parseInt(e.target.value)})}
                      className="mt-2"
                    />
                  </div>
                </div>
              </>
            )}

            {content.contentType === 'course' && (
              <>
                <div>
                  <Label>Course Title</Label>
                  <Input
                    value={editedContent.title || ''}
                    onChange={(e) => setEditedContent({...editedContent, title: e.target.value})}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={editedContent.description || ''}
                    onChange={(e) => setEditedContent({...editedContent, description: e.target.value})}
                    className="mt-2 min-h-32"
                    rows={6}
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Instructor</Label>
                    <Input
                      value={editedContent.instructor || ''}
                      onChange={(e) => setEditedContent({...editedContent, instructor: e.target.value})}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Price</Label>
                    <Input
                      type="number"
                      value={editedContent.price || 0}
                      onChange={(e) => setEditedContent({...editedContent, price: parseFloat(e.target.value)})}
                      className="mt-2"
                    />
                  </div>
                </div>
              </>
            )}

            {content.contentType === 'job' && (
              <>
                <div>
                  <Label>Job Title</Label>
                  <Input
                    value={editedContent.title || ''}
                    onChange={(e) => setEditedContent({...editedContent, title: e.target.value})}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Company</Label>
                  <Input
                    value={editedContent.company || ''}
                    onChange={(e) => setEditedContent({...editedContent, company: e.target.value})}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={editedContent.description || ''}
                    onChange={(e) => setEditedContent({...editedContent, description: e.target.value})}
                    className="mt-2 min-h-32"
                    rows={6}
                  />
                </div>
              </>
            )}

            {content.contentType === 'article' && (
              <>
                <div>
                  <Label>Article Title</Label>
                  <Input
                    value={editedContent.title || ''}
                    onChange={(e) => setEditedContent({...editedContent, title: e.target.value})}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Summary</Label>
                  <Textarea
                    value={editedContent.summary || ''}
                    onChange={(e) => setEditedContent({...editedContent, summary: e.target.value})}
                    className="mt-2 min-h-24"
                    rows={4}
                  />
                </div>
              </>
            )}
          </div>

          {/* Admin Comment */}
          <div>
            <Label className="text-sm font-semibold text-slate-900 mb-2 block">
              Add Admin Comment
            </Label>
            <Textarea
              value={adminComment}
              onChange={(e) => setAdminComment(e.target.value)}
              placeholder="Add notes or feedback for the creator..."
              className="min-h-24"
              rows={4}
            />
          </div>

          {/* Previous Admin Comments */}
          {editedContent.admin_comments && editedContent.admin_comments.length > 0 && (
            <div>
              <Label className="text-sm font-semibold text-slate-900 mb-3 block">
                Previous Comments
              </Label>
              <div className="space-y-2">
                {editedContent.admin_comments.map((comment, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-sm text-slate-700">{comment.comment}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      By {comment.admin_email} on {new Date(comment.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              onClick={handleSaveChanges}
              disabled={isProcessing}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
            {!editedContent.admin_approved && (
              <Button
                onClick={handleApprove}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve
              </Button>
            )}
            <Button
              onClick={handleReject}
              disabled={isProcessing}
              variant="destructive"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reject
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}