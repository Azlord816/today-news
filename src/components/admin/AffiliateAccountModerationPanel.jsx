import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle, XCircle, Clock, Users, TrendingUp, AlertTriangle,
  Eye, Ban, Globe, DollarSign, Search, Filter
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

export default function AffiliateAccountModerationPanel() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const allAccounts = await base44.entities.AffiliateAccount.list();
      setAccounts(allAccounts);
    } catch (error) {
      console.error("Error loading accounts:", error);
      toast({
        title: "Error",
        description: "Failed to load affiliate accounts",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleApprove = async (account) => {
    try {
      // Direct API call to approve account
      await base44.entities.AffiliateAccount.update(account.id, {
        status: "active",
        approved_by: currentUser.email,
        approved_at: new Date().toISOString()
      });
      
      toast({
        title: "Approved! ✅",
        description: `${account.display_name || account.user_name} can now apply to programs`
      });
      
      await loadData();
    } catch (error) {
      console.error("Error approving:", error);
      toast({
        title: "Error",
        description: "Failed to approve account",
        variant: "destructive"
      });
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Required",
        description: "Please provide a rejection reason",
        variant: "destructive"
      });
      return;
    }

    try {
      // Direct API call to reject account
      await base44.entities.AffiliateAccount.update(selectedAccount.id, {
        status: "rejected",
        rejection_reason: rejectionReason
      });
      
      toast({
        title: "Rejected",
        description: "Account has been rejected"
      });
      
      setShowDetailsModal(false);
      setSelectedAccount(null);
      setRejectionReason("");
      await loadData();
    } catch (error) {
      console.error("Error rejecting:", error);
      toast({
        title: "Error",
        description: "Failed to reject account",
        variant: "destructive"
      });
    }
  };

  const handleSuspend = async (account) => {
    if (!confirm("Suspend this affiliate account?")) return;

    try {
      await base44.entities.AffiliateAccount.update(account.id, {
        status: "suspended"
      });
      
      toast({
        title: "Suspended",
        description: "Account has been suspended"
      });
      
      await loadData();
    } catch (error) {
      console.error("Error suspending:", error);
      toast({
        title: "Error",
        description: "Failed to suspend account",
        variant: "destructive"
      });
    }
  };

  const filteredAccounts = accounts.filter(acc => {
    const matchesSearch = !searchTerm ||
      acc.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.user_email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || acc.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const stats = {
    pending: accounts.filter(a => a.status === "pending").length,
    active: accounts.filter(a => a.status === "active").length,
    suspended: accounts.filter(a => a.status === "suspended").length,
    rejected: accounts.filter(a => a.status === "rejected").length
  };

  const getStatusBadge = (status) => {
    const config = {
      pending: { color: "bg-amber-100 text-amber-700", icon: Clock },
      active: { color: "bg-green-100 text-green-700", icon: CheckCircle },
      suspended: { color: "bg-red-100 text-red-700", icon: AlertTriangle },
      rejected: { color: "bg-slate-100 text-slate-700", icon: XCircle }
    };
    const Icon = config[status]?.icon || Clock;
    return (
      <Badge className={config[status]?.color}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </Badge>
    );
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading accounts...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid md:grid-cols-4 gap-4">
        {[
          { label: "Pending Review", value: stats.pending, color: "from-amber-500 to-orange-600", icon: Clock },
          { label: "Active", value: stats.active, color: "from-green-500 to-emerald-600", icon: CheckCircle },
          { label: "Suspended", value: stats.suspended, color: "from-red-500 to-rose-600", icon: AlertTriangle },
          { label: "Rejected", value: stats.rejected, color: "from-slate-500 to-slate-600", icon: XCircle }
        ].map((stat, idx) => (
          <Card key={idx} className="border-0 shadow-lg">
            <CardContent className="p-4">
              <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
              <p className="text-xs text-slate-600">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search affiliates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Accounts List */}
      <div className="space-y-4">
        {filteredAccounts.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No accounts found</p>
            </CardContent>
          </Card>
        ) : (
          filteredAccounts.map(account => (
            <Card key={account.id} className="border-2 hover:border-indigo-200 transition-all">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
                        <span className="text-white font-bold text-lg">
                          {(account.display_name || account.user_name)?.charAt(0) || 'A'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-slate-900">
                          {account.display_name || account.user_name}
                        </h3>
                        <p className="text-sm text-slate-600">{account.user_email}</p>
                      </div>
                      {getStatusBadge(account.status)}
                    </div>

                    {account.bio && (
                      <p className="text-sm text-slate-700 mb-3 p-3 bg-slate-50 rounded-lg">
                        {account.bio}
                      </p>
                    )}

                    <div className="grid md:grid-cols-4 gap-4">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Users className="w-4 h-4 text-blue-600" />
                          <p className="text-xs text-blue-600 font-semibold">Audience</p>
                        </div>
                        <p className="font-bold text-blue-900">
                          {account.audience_size?.toLocaleString() || 0}
                        </p>
                      </div>

                      <div className="p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <TrendingUp className="w-4 h-4 text-green-600" />
                          <p className="text-xs text-green-600 font-semibold">Conversions</p>
                        </div>
                        <p className="font-bold text-green-900">{account.total_conversions || 0}</p>
                      </div>

                      <div className="p-3 bg-purple-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <DollarSign className="w-4 h-4 text-purple-600" />
                          <p className="text-xs text-purple-600 font-semibold">Earned</p>
                        </div>
                        <p className="font-bold text-purple-900">
                          ${((account.total_earnings_cents || 0) / 100).toFixed(2)}
                        </p>
                      </div>

                      <div className="p-3 bg-amber-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Globe className="w-4 h-4 text-amber-600" />
                          <p className="text-xs text-amber-600 font-semibold">Niches</p>
                        </div>
                        <p className="font-bold text-amber-900">
                          {account.niche?.length || 0}
                        </p>
                      </div>
                    </div>

                    {account.niche && account.niche.length > 0 && (
                      <div className="flex gap-2 mt-3 flex-wrap">
                        {account.niche.slice(0, 4).map((n, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {n}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <p className="text-xs text-slate-500 mt-3">
                      Applied: {format(new Date(account.created_date), 'PPP')}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    {account.status === "pending" && (
                      <>
                        <Button
                          onClick={() => handleApprove(account)}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedAccount(account);
                            setShowDetailsModal(true);
                          }}
                          size="sm"
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50 whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </>
                    )}
                    
                    {account.status === "active" && (
                      <Button
                        onClick={() => handleSuspend(account)}
                        size="sm"
                        variant="destructive"
                        className="whitespace-nowrap"
                      >
                        <AlertTriangle className="w-4 h-4 mr-2" />
                        Suspend
                      </Button>
                    )}

                    <Button
                      onClick={() => {
                        setSelectedAccount(account);
                        setShowDetailsModal(true);
                      }}
                      size="sm"
                      variant="outline"
                      className="whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Details
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Details/Rejection Modal */}
      {selectedAccount && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {selectedAccount.display_name || selectedAccount.user_name}
              </DialogTitle>
              <div className="flex items-center gap-2 mt-2">
                {getStatusBadge(selectedAccount.status)}
              </div>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Contact Info */}
              <div>
                <h4 className="font-semibold text-slate-900 mb-3">Contact Information</h4>
                <div className="grid md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                  <div>
                    <p className="text-xs text-slate-600">Email</p>
                    <p className="font-semibold">{selectedAccount.user_email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600">Website</p>
                    <p className="font-semibold">{selectedAccount.website || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Social Media */}
              {selectedAccount.social_media && (
                <div>
                  <h4 className="font-semibold text-slate-900 mb-3">Social Media</h4>
                  <div className="grid md:grid-cols-2 gap-3">
                    {Object.entries(selectedAccount.social_media).map(([platform, handle]) => 
                      handle ? (
                        <div key={platform} className="p-3 bg-blue-50 rounded-lg">
                          <p className="text-xs text-blue-600 capitalize">{platform}</p>
                          <p className="font-semibold text-blue-900">{handle}</p>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              )}

              {/* Payout Preferences */}
              {selectedAccount.payout_prefs && (
                <div>
                  <h4 className="font-semibold text-slate-900 mb-3">Payout Preferences</h4>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-green-600">Method</p>
                        <p className="font-semibold text-green-900 capitalize">
                          {selectedAccount.payout_prefs.method}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-green-600">Minimum Payout</p>
                        <p className="font-semibold text-green-900">
                          ${selectedAccount.payout_prefs.minimum_payout || 50}
                        </p>
                      </div>
                      {selectedAccount.payout_prefs.paypal_email && (
                        <div>
                          <p className="text-xs text-green-600">PayPal Email</p>
                          <p className="font-semibold text-green-900">
                            {selectedAccount.payout_prefs.paypal_email}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Rejection */}
              {selectedAccount.status === "pending" && (
                <div>
                  <Label>Rejection Reason (if rejecting)</Label>
                  <Textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Explain why this account is being rejected..."
                    className="mt-2 min-h-24"
                  />
                </div>
              )}

              {selectedAccount.rejection_reason && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm font-semibold text-red-900 mb-1">Rejection Reason:</p>
                  <p className="text-sm text-red-800">{selectedAccount.rejection_reason}</p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedAccount(null);
                  setRejectionReason("");
                }}
              >
                Close
              </Button>
              {selectedAccount.status === "pending" && (
                <>
                  <Button
                    onClick={() => handleApprove(selectedAccount)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Account
                  </Button>
                  <Button
                    onClick={handleReject}
                    variant="destructive"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Account
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}