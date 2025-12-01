import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { TrendingUp, Users, DollarSign, Eye, Check, X, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function SellerAffiliateDashboard({ sellerEmail }) {
  const [affiliates, setAffiliates] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAffiliate, setSelectedAffiliate] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    loadData();
  }, [sellerEmail]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [allAffiliates, products, courses, jobs] = await Promise.all([
        base44.entities.Affiliate.list(),
        base44.entities.Product.list(),
        base44.entities.Course.list(),
        base44.entities.Job.list()
      ]);

      // Filter affiliates for seller's items
      const sellerAffiliates = allAffiliates.filter(a => a.seller_email === sellerEmail);
      setAffiliates(sellerAffiliates);

      // Get seller's items with affiliate programs
      const sellerProducts = products.filter(p => p.created_by === sellerEmail && p.affiliate_enabled);
      const sellerCourses = courses.filter(c => c.created_by === sellerEmail && c.affiliate_enabled);
      const sellerJobs = jobs.filter(j => j.created_by === sellerEmail && j.affiliate_enabled);

      setMyItems([
        ...sellerProducts.map(p => ({ ...p, type: 'product' })),
        ...sellerCourses.map(c => ({ ...c, type: 'course' })),
        ...sellerJobs.map(j => ({ ...j, type: 'job' }))
      ]);
    } catch (error) {
      console.error("Error loading affiliate data:", error);
    }
    setIsLoading(false);
  };

  const handleApprove = async (affiliate) => {
    try {
      await base44.entities.Affiliate.update(affiliate.id, {
        seller_approved: true,
        seller_approval_date: new Date().toISOString(),
        status: "approved" // Seller approval is enough to activate
      });

      alert(`Approved ${affiliate.affiliate_name} as affiliate!`);
      loadData();
    } catch (error) {
      console.error("Error approving affiliate:", error);
      alert("Failed to approve affiliate");
    }
  };

  const handleReject = async (affiliate) => {
    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }

    try {
      await base44.entities.Affiliate.update(affiliate.id, {
        status: "rejected",
        rejection_reason: rejectionReason
      });

      alert(`Rejected ${affiliate.affiliate_name}'s application`);
      setSelectedAffiliate(null);
      setRejectionReason("");
      loadData();
    } catch (error) {
      console.error("Error rejecting affiliate:", error);
      alert("Failed to reject affiliate");
    }
  };

  const handleSuspend = async (affiliate) => {
    if (!confirm(`Suspend ${affiliate.affiliate_name}? They will lose access to the affiliate program.`)) {
      return;
    }

    try {
      await base44.entities.Affiliate.update(affiliate.id, {
        status: "suspended"
      });

      alert(`Suspended ${affiliate.affiliate_name}`);
      loadData();
    } catch (error) {
      console.error("Error suspending affiliate:", error);
      alert("Failed to suspend affiliate");
    }
  };

  const pendingAffiliates = affiliates.filter(a => a.status === "pending");
  const approvedAffiliates = affiliates.filter(a => a.status === "approved");

  const totalClicks = affiliates.reduce((sum, a) => sum + (a.clicks || 0), 0);
  const totalConversions = affiliates.reduce((sum, a) => sum + (a.conversions || 0), 0);
  const totalPaid = affiliates.reduce((sum, a) => sum + (a.total_earned || 0), 0);

  if (isLoading) {
    return <div className="p-6 text-center">Loading affiliate dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Affiliates</p>
                <p className="text-2xl font-bold text-slate-900">{approvedAffiliates.length}</p>
              </div>
              <Users className="w-8 h-8 text-indigo-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Clicks</p>
                <p className="text-2xl font-bold text-slate-900">{totalClicks}</p>
              </div>
              <Eye className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Conversions</p>
                <p className="text-2xl font-bold text-slate-900">{totalConversions}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Paid</p>
                <p className="text-2xl font-bold text-slate-900">${totalPaid.toFixed(2)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Affiliate Management */}
      <Card>
        <CardHeader>
          <CardTitle>Manage Affiliates</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">
                Pending ({pendingAffiliates.length})
              </TabsTrigger>
              <TabsTrigger value="approved">
                Approved ({approvedAffiliates.length})
              </TabsTrigger>
              <TabsTrigger value="items">
                My Items ({myItems.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4">
              {pendingAffiliates.length === 0 ? (
                <p className="text-center text-slate-600 py-8">No pending applications</p>
              ) : (
                pendingAffiliates.map(affiliate => (
                  <Card key={affiliate.id} className="border-2 border-amber-200 bg-amber-50/30">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">{affiliate.affiliate_name}</h3>
                            <Badge variant="outline">{affiliate.item_type}</Badge>
                          </div>
                          <p className="text-sm text-slate-600 mb-2">
                            <strong>Item:</strong> {affiliate.item_title}
                          </p>
                          <p className="text-sm text-slate-600 mb-2">
                            <strong>Commission:</strong> {affiliate.commission_rate}%
                          </p>
                          {affiliate.affiliate_profile?.bio && (
                            <p className="text-sm text-slate-700 mb-3 p-3 bg-white rounded-lg">
                              {affiliate.affiliate_profile.bio}
                            </p>
                          )}
                          {affiliate.affiliate_profile?.promotional_methods && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {affiliate.affiliate_profile.promotional_methods.map((method, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {method}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2 ml-4">
                          <Button
                            onClick={() => handleApprove(affiliate)}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            onClick={() => setSelectedAffiliate(affiliate)}
                            size="sm"
                            variant="outline"
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>

                      {selectedAffiliate?.id === affiliate.id && (
                        <div className="mt-4 p-4 bg-white rounded-lg border-2 border-red-200">
                          <Label className="text-sm font-semibold mb-2 block">
                            Reason for Rejection
                          </Label>
                          <Textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Explain why this application is being rejected..."
                            rows={3}
                            className="mb-3"
                          />
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleReject(affiliate)}
                              size="sm"
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Confirm Rejection
                            </Button>
                            <Button
                              onClick={() => {
                                setSelectedAffiliate(null);
                                setRejectionReason("");
                              }}
                              size="sm"
                              variant="outline"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="approved" className="space-y-4">
              {approvedAffiliates.length === 0 ? (
                <p className="text-center text-slate-600 py-8">No approved affiliates yet</p>
              ) : (
                approvedAffiliates.map(affiliate => (
                  <Card key={affiliate.id} className="border-2 border-green-200">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">{affiliate.affiliate_name}</h3>
                            <Badge className="bg-green-100 text-green-700">Active</Badge>
                            <Badge variant="outline">{affiliate.item_type}</Badge>
                          </div>
                          <p className="text-sm text-slate-600 mb-2">
                            <strong>Item:</strong> {affiliate.item_title}
                          </p>
                          <div className="grid grid-cols-3 gap-4 mt-4">
                            <div>
                              <p className="text-xs text-slate-600">Clicks</p>
                              <p className="text-lg font-bold">{affiliate.clicks || 0}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-600">Conversions</p>
                              <p className="text-lg font-bold">{affiliate.conversions || 0}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-600">Earned</p>
                              <p className="text-lg font-bold text-green-600">
                                ${(affiliate.total_earned || 0).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleSuspend(affiliate)}
                          size="sm"
                          variant="outline"
                          className="border-orange-300 text-orange-600 hover:bg-orange-50"
                        >
                          Suspend
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="items" className="space-y-4">
              {myItems.length === 0 ? (
                <p className="text-center text-slate-600 py-8">
                  No items with affiliate programs enabled
                </p>
              ) : (
                myItems.map(item => {
                  const itemAffiliates = affiliates.filter(a => a.item_id === item.id);
                  const activeCount = itemAffiliates.filter(a => a.status === "approved").length;
                  
                  return (
                    <Card key={item.id}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-bold text-lg">
                                {item.type === 'product' ? item.name : item.title}
                              </h3>
                              <Badge variant="outline">{item.type}</Badge>
                            </div>
                            <p className="text-sm text-slate-600 mb-2">
                              <strong>Commission Rate:</strong> {item.affiliate_commission_rate}%
                            </p>
                            <div className="flex gap-4 text-sm">
                              <span className="text-slate-600">
                                <strong>{activeCount}</strong> active affiliates
                              </span>
                              <span className="text-slate-600">
                                <strong>{itemAffiliates.filter(a => a.status === "pending").length}</strong> pending
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}