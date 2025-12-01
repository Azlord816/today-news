import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Download, Check, X, Clock } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function DataSubjectRequestsTab({ requests, onRefresh }) {
  const { toast } = useToast();
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleReview = (request) => {
    setSelectedRequest(request);
    setAdminNotes(request.admin_notes || "");
    setShowReviewModal(true);
  };

  const handleProcess = async (action) => {
    if (!selectedRequest) return;

    setIsProcessing(true);
    try {
      const currentUser = await base44.auth.me();

      const updateData = {
        status: action === 'approve' ? 'completed' : 'rejected',
        processed_by: currentUser.email,
        processed_at: new Date().toISOString(),
        admin_notes: adminNotes
      };

      // If export request, generate data export
      if (action === 'approve' && selectedRequest.request_type === 'export') {
        // In real implementation, this would trigger data export
        updateData.data_export_url = `https://export.todaynews.app/${selectedRequest.id}`;
      }

      await base44.entities.DataSubjectRequest.update(selectedRequest.id, updateData);

      toast({
        title: "Request Processed",
        description: `Request has been ${action === 'approve' ? 'completed' : 'rejected'}`
      });

      setShowReviewModal(false);
      setSelectedRequest(null);
      await onRefresh();

    } catch (error) {
      console.error("Error processing request:", error);
      toast({
        title: "Error",
        description: "Failed to process request",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const getStatusBadge = (status) => {
    const config = {
      pending: { color: "bg-amber-100 text-amber-700", icon: Clock },
      in_progress: { color: "bg-blue-100 text-blue-700", icon: Clock },
      completed: { color: "bg-green-100 text-green-700", icon: Check },
      rejected: { color: "bg-red-100 text-red-700", icon: X }
    };
    const { color, icon: Icon } = config[status] || config.pending;
    return (
      <Badge className={color}>
        <Icon className="w-3 h-3 mr-1" />
        {status.toUpperCase()}
      </Badge>
    );
  };

  const getRequestTypeBadge = (type) => {
    const colors = {
      export: "bg-blue-100 text-blue-700",
      delete: "bg-red-100 text-red-700",
      rectify: "bg-purple-100 text-purple-700",
      restrict: "bg-amber-100 text-amber-700",
      object: "bg-slate-100 text-slate-700"
    };
    return (
      <Badge className={colors[type]}>
        {type.toUpperCase()}
      </Badge>
    );
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const completedRequests = requests.filter(r => r.status === 'completed' || r.status === 'rejected');

  return (
    <div className="space-y-6">
      {/* Pending Requests */}
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Pending Requests ({pendingRequests.length})
        </h3>
        {pendingRequests.length === 0 ? (
          <Card className="border-2">
            <CardContent className="p-12 text-center">
              <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No pending requests</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map((request) => {
              const daysUntilDeadline = request.deadline ? 
                Math.ceil((new Date(request.deadline) - new Date()) / (1000 * 60 * 60 * 24)) : null;
              
              return (
                <Card key={request.id} className="border-2 border-amber-200 bg-amber-50/30">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusBadge(request.status)}
                          {getRequestTypeBadge(request.request_type)}
                          {daysUntilDeadline !== null && (
                            <Badge className={daysUntilDeadline < 7 ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-700"}>
                              {daysUntilDeadline} days left
                            </Badge>
                          )}
                        </div>
                        <h4 className="font-bold text-lg text-slate-900 mb-1">
                          {request.user_name}
                        </h4>
                        <p className="text-sm text-slate-600 mb-2">{request.user_email}</p>
                        {request.reason && (
                          <div className="bg-white p-3 rounded-lg mb-3">
                            <p className="text-sm font-semibold text-slate-700 mb-1">Reason:</p>
                            <p className="text-sm text-slate-600">{request.reason}</p>
                          </div>
                        )}
                        {request.details && (
                          <div className="bg-indigo-50 p-3 rounded-lg mb-3">
                            <p className="text-sm font-semibold text-indigo-900 mb-1">Details:</p>
                            <p className="text-sm text-indigo-700">{request.details}</p>
                          </div>
                        )}
                        <p className="text-xs text-slate-500">
                          Submitted: {format(new Date(request.created_date), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          onClick={() => handleReview(request)}
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700"
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Review
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed Requests */}
      <div>
        <h3 className="text-lg font-bold text-slate-900 mb-4">
          Completed Requests ({completedRequests.length})
        </h3>
        <div className="space-y-3">
          {completedRequests.slice(0, 10).map((request) => (
            <Card key={request.id} className="border-2">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getStatusBadge(request.status)}
                      {getRequestTypeBadge(request.request_type)}
                    </div>
                    <p className="font-semibold text-slate-900">{request.user_name}</p>
                    <p className="text-sm text-slate-600">{request.user_email}</p>
                    {request.processed_at && (
                      <p className="text-xs text-slate-500 mt-1">
                        Processed: {format(new Date(request.processed_at), 'MMM d, yyyy')}
                        {request.processed_by && ` by ${request.processed_by}`}
                      </p>
                    )}
                  </div>
                  {request.data_export_url && (
                    <Button
                      onClick={() => window.open(request.data_export_url, '_blank')}
                      size="sm"
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedRequest && (
        <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Review Data Subject Request</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                <p><span className="font-semibold">User:</span> {selectedRequest.user_name} ({selectedRequest.user_email})</p>
                <p><span className="font-semibold">Type:</span> {selectedRequest.request_type.toUpperCase()}</p>
                <p><span className="font-semibold">Submitted:</span> {format(new Date(selectedRequest.created_date), 'PPP')}</p>
                {selectedRequest.deadline && (
                  <p><span className="font-semibold">Deadline:</span> {format(new Date(selectedRequest.deadline), 'PPP')}</p>
                )}
              </div>

              {selectedRequest.reason && (
                <div>
                  <Label className="font-semibold">Reason</Label>
                  <p className="text-sm text-slate-600 mt-1">{selectedRequest.reason}</p>
                </div>
              )}

              {selectedRequest.details && (
                <div>
                  <Label className="font-semibold">Details</Label>
                  <p className="text-sm text-slate-600 mt-1">{selectedRequest.details}</p>
                </div>
              )}

              <div>
                <Label htmlFor="admin-notes">Admin Notes</Label>
                <Textarea
                  id="admin-notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about how this request was handled..."
                  className="mt-2"
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowReviewModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => handleProcess('reject')}
                variant="outline"
                className="border-red-300 text-red-600 hover:bg-red-50"
                disabled={isProcessing}
              >
                <X className="w-4 h-4 mr-2" />
                Reject
              </Button>
              <Button
                onClick={() => handleProcess('approve')}
                className="bg-green-600 hover:bg-green-700"
                disabled={isProcessing}
              >
                <Check className="w-4 h-4 mr-2" />
                Complete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}