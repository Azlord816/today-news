import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  CheckCircle, XCircle, Clock, Search, Filter, 
  Building2, Mail, Eye, DollarSign, User, Calendar
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";

export default function SellerPayoutManagement({ onRefresh }) {
  const { toast } = useToast();
  const [sellers, setSellers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verificationNote, setVerificationNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadSellers();
  }, []);

  const loadSellers = async () => {
    setIsLoading(true);
    try {
      const allUsers = await base44.entities.User.list();
      
      // Filter users who are sellers/affiliates and have payout settings
      const sellersWithPayouts = allUsers.filter(u => 
        (u.user_type === 'seller' || u.affiliate_registered || u.role === 'admin') &&
        u.payout_settings
      );

      setSellers(sellersWithPayouts);
    } catch (error) {
      console.error("Error loading sellers:", error);
      toast({
        title: "Error",
        description: "Failed to load seller payout data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleVerify = async (seller, status, note) => {
    setIsProcessing(true);
    try {
      const updatedSettings = {
        ...seller.payout_settings,
        verification_status: status,
        verified_at: new Date().toISOString(),
        verified_by: (await base44.auth.me()).email,
        verification_note: note
      };

      await base44.entities.User.update(seller.id, {
        payout_settings: updatedSettings
      });

      toast({
        title: status === "verified" ? "Payout Verified" : "Payout Rejected",
        description: `${seller.full_name}'s payout settings have been ${status}`
      });

      setShowVerifyModal(false);
      setVerificationNote("");
      loadSellers();
      onRefresh();
    } catch (error) {
      console.error("Error verifying payout:", error);
      toast({
        title: "Error",
        description: "Failed to update verification status",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const filteredSellers = sellers.filter(seller => {
    const matchesSearch = !searchTerm || 
      seller.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      seller.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === "all" || 
      seller.payout_settings?.verification_status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: sellers.length,
    pending: sellers.filter(s => s.payout_settings?.verification_status === "pending").length,
    verified: sellers.filter(s => s.payout_settings?.verification_status === "verified").length,
    rejected: sellers.filter(s => s.payout_settings?.verification_status === "rejected").length
  };

  if (isLoading) {
    return <div className="text-center py-8 text-slate-600">Loading seller payouts...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
            <p className="text-xs text-blue-700">Total Sellers</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-50 to-orange-50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-900">{stats.pending}</p>
            <p className="text-xs text-amber-700">Pending Verification</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-900">{stats.verified}</p>
            <p className="text-xs text-green-700">Verified</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-red-50 to-rose-50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-900">{stats.rejected}</p>
            <p className="text-xs text-red-700">Rejected</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search sellers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          {["all", "pending", "verified", "rejected"].map(status => (
            <Button
              key={status}
              onClick={() => setFilterStatus(status)}
              variant={filterStatus === status ? "default" : "outline"}
              size="sm"
              className="capitalize"
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      {/* Sellers List */}
      <div className="space-y-3">
        {filteredSellers.map((seller, idx) => {
          const settings = seller.payout_settings;
          const status = settings.verification_status;

          return (
            <motion.div
              key={seller.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-2 hover:shadow-lg transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <User className="w-6 h-6 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-slate-900">{seller.full_name}</h4>
                          <Badge 
                            className={
                              status === "verified" ? "bg-green-100 text-green-700" :
                              status === "rejected" ? "bg-red-100 text-red-700" :
                              "bg-amber-100 text-amber-700"
                            }
                          >
                            {status === "verified" ? <CheckCircle className="w-3 h-3 mr-1" /> :
                             status === "rejected" ? <XCircle className="w-3 h-3 mr-1" /> :
                             <Clock className="w-3 h-3 mr-1" />}
                            {status}
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-slate-600 mb-2">{seller.email}</p>
                        
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          {settings.method === "bank_transfer" && (
                            <span className="flex items-center gap-1">
                              <Building2 className="w-3 h-3" />
                              {settings.bank_details?.bank_name}
                            </span>
                          )}
                          {settings.method === "paypal" && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {settings.paypal_email}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            Min: ${settings.minimum_payout}
                          </span>
                          {settings.verified_at && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(settings.verified_at), "MMM d, yyyy")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => {
                          setSelectedSeller(seller);
                          setShowDetailModal(true);
                        }}
                        variant="outline"
                        size="sm"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>

                      {status === "pending" && (
                        <>
                          <Button
                            onClick={() => {
                              setSelectedSeller(seller);
                              setShowVerifyModal(true);
                            }}
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Verify
                          </Button>
                          <Button
                            onClick={() => {
                              setSelectedSeller(seller);
                              setShowVerifyModal(true);
                            }}
                            size="sm"
                            variant="destructive"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}

        {filteredSellers.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <Filter className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No sellers found matching your criteria</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payout Details - {selectedSeller?.full_name}</DialogTitle>
            <DialogDescription>{selectedSeller?.email}</DialogDescription>
          </DialogHeader>

          {selectedSeller && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Payout Method</p>
                  <p className="font-semibold capitalize">
                    {selectedSeller.payout_settings.method.replace('_', ' ')}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Status</p>
                  <Badge className={
                    selectedSeller.payout_settings.verification_status === "verified" 
                      ? "bg-green-100 text-green-700" 
                      : "bg-amber-100 text-amber-700"
                  }>
                    {selectedSeller.payout_settings.verification_status}
                  </Badge>
                </div>
              </div>

              {selectedSeller.payout_settings.method === "bank_transfer" && (
                <div className="p-4 bg-blue-50 rounded-lg space-y-2">
                  <h4 className="font-semibold text-blue-900 mb-3">Bank Account Details</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-blue-600">Account Holder</p>
                      <p className="font-medium">{selectedSeller.payout_settings.bank_details.account_holder}</p>
                    </div>
                    <div>
                      <p className="text-blue-600">Bank Name</p>
                      <p className="font-medium">{selectedSeller.payout_settings.bank_details.bank_name}</p>
                    </div>
                    <div>
                      <p className="text-blue-600">Account Number</p>
                      <p className="font-medium">••••{selectedSeller.payout_settings.bank_details.account_number?.slice(-4)}</p>
                    </div>
                    <div>
                      <p className="text-blue-600">Routing Number</p>
                      <p className="font-medium">{selectedSeller.payout_settings.bank_details.routing_number || 'N/A'}</p>
                    </div>
                    {selectedSeller.payout_settings.bank_details.swift_code && (
                      <div>
                        <p className="text-blue-600">SWIFT Code</p>
                        <p className="font-medium">{selectedSeller.payout_settings.bank_details.swift_code}</p>
                      </div>
                    )}
                    {selectedSeller.payout_settings.bank_details.tax_id && (
                      <div>
                        <p className="text-blue-600">Tax ID</p>
                        <p className="font-medium">{selectedSeller.payout_settings.bank_details.tax_id}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedSeller.payout_settings.method === "paypal" && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold text-blue-900 mb-2">PayPal Account</h4>
                  <p className="text-sm">
                    <span className="text-blue-600">Email: </span>
                    <span className="font-medium">{selectedSeller.payout_settings.paypal_email}</span>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Minimum Payout</p>
                  <p className="text-lg font-bold text-indigo-600">
                    ${selectedSeller.payout_settings.minimum_payout}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-1">Currency</p>
                  <p className="text-lg font-bold text-indigo-600">
                    {selectedSeller.payout_settings.currency}
                  </p>
                </div>
              </div>

              {selectedSeller.payout_settings.verified_at && (
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-xs text-green-600 mb-1">Verified</p>
                  <p className="text-sm font-medium">
                    {format(new Date(selectedSeller.payout_settings.verified_at), "PPpp")}
                  </p>
                  {selectedSeller.payout_settings.verified_by && (
                    <p className="text-xs text-green-600 mt-1">
                      by {selectedSeller.payout_settings.verified_by}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowDetailModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verify/Reject Modal */}
      <Dialog open={showVerifyModal} onOpenChange={setShowVerifyModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify Payout Settings</DialogTitle>
            <DialogDescription>
              Review and verify {selectedSeller?.full_name}'s payout details
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Admin Note (Optional)</Label>
              <Textarea
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                placeholder="Add any notes about this verification..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowVerifyModal(false);
                setVerificationNote("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleVerify(selectedSeller, "rejected", verificationNote)}
              disabled={isProcessing}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reject
            </Button>
            <Button
              onClick={() => handleVerify(selectedSeller, "verified", verificationNote)}
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Verify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}