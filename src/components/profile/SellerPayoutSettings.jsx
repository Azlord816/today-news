import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";
import { 
  Wallet, AlertCircle, CheckCircle, Clock, DollarSign, 
  Building2, Mail, CreditCard, Shield 
} from "lucide-react";
import { Slider } from "@/components/ui/slider";

export default function SellerPayoutSettings({ user, onRefresh }) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const existingSettings = user.payout_settings || {};
  
  const [payoutData, setPayoutData] = useState({
    method: existingSettings.method || "bank_transfer",
    bank_details: {
      account_holder: existingSettings.bank_details?.account_holder || "",
      bank_name: existingSettings.bank_details?.bank_name || "",
      account_number: existingSettings.bank_details?.account_number || "",
      routing_number: existingSettings.bank_details?.routing_number || "",
      swift_code: existingSettings.bank_details?.swift_code || "",
      tax_id: existingSettings.bank_details?.tax_id || ""
    },
    paypal_email: existingSettings.paypal_email || "",
    minimum_payout: existingSettings.minimum_payout || 50,
    currency: existingSettings.currency || "USD",
    auto_payout: existingSettings.auto_payout ?? true,
    verification_status: existingSettings.verification_status || "pending"
  });

  const handleSave = async () => {
    // Validation
    if (payoutData.method === "bank_transfer") {
      if (!payoutData.bank_details.account_holder || !payoutData.bank_details.bank_name || 
          !payoutData.bank_details.account_number) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required bank details",
          variant: "destructive"
        });
        return;
      }
    } else if (payoutData.method === "paypal") {
      if (!payoutData.paypal_email) {
        toast({
          title: "Missing Information",
          description: "Please enter your PayPal email",
          variant: "destructive"
        });
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const updatedSettings = {
        ...payoutData,
        verification_status: existingSettings.verification_status === "verified" 
          ? "verified" // Keep verified status
          : "pending", // New/updated settings need verification
        updated_at: new Date().toISOString()
      };

      // If settings changed from verified, reset to pending
      const hasChanges = JSON.stringify(existingSettings) !== JSON.stringify(updatedSettings);
      if (hasChanges && existingSettings.verification_status === "verified") {
        updatedSettings.verification_status = "pending";
        toast({
          title: "Verification Required",
          description: "Your changes require admin verification before payouts can be processed",
          variant: "default"
        });
      }

      await base44.auth.updateMe({
        payout_settings: updatedSettings
      });

      toast({
        title: "Payout Settings Saved",
        description: hasChanges && existingSettings.verification_status === "verified"
          ? "Changes submitted for admin verification"
          : "Your payout settings have been updated"
      });

      setIsEditing(false);
      onRefresh();
    } catch (error) {
      console.error("Error saving payout settings:", error);
      toast({
        title: "Error",
        description: "Failed to save payout settings",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const getVerificationBadge = () => {
    const status = payoutData.verification_status;
    
    if (status === "verified") {
      return (
        <Badge className="bg-green-100 text-green-700 border-green-200">
          <CheckCircle className="w-3 h-3 mr-1" />
          Verified
        </Badge>
      );
    } else if (status === "rejected") {
      return (
        <Badge className="bg-red-100 text-red-700 border-red-200">
          <AlertCircle className="w-3 h-3 mr-1" />
          Rejected
        </Badge>
      );
    } else {
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200">
          <Clock className="w-3 h-3 mr-1" />
          Pending Verification
        </Badge>
      );
    }
  };

  return (
    <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/50 to-purple-50/50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-indigo-600" />
            <span>Payout Settings (Seller)</span>
          </div>
          {!isEditing ? (
            <Button 
              onClick={() => setIsEditing(true)} 
              variant="outline"
              size="sm"
            >
              {Object.keys(existingSettings).length > 0 ? "Edit Settings" : "Configure Payouts"}
            </Button>
          ) : (
            <Button 
              onClick={() => {
                setIsEditing(false);
                setPayoutData({
                  method: existingSettings.method || "bank_transfer",
                  bank_details: existingSettings.bank_details || {},
                  paypal_email: existingSettings.paypal_email || "",
                  minimum_payout: existingSettings.minimum_payout || 50,
                  currency: existingSettings.currency || "USD",
                  auto_payout: existingSettings.auto_payout ?? true,
                  verification_status: existingSettings.verification_status || "pending"
                });
              }}
              variant="ghost"
              size="sm"
            >
              Cancel
            </Button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Verification Status */}
        {Object.keys(existingSettings).length > 0 && (
          <div className="flex items-center justify-between p-4 bg-white rounded-xl border">
            <div>
              <p className="font-semibold text-slate-900 mb-1">Verification Status</p>
              <p className="text-sm text-slate-600">
                {payoutData.verification_status === "verified" 
                  ? "Your payout details have been verified by admin"
                  : payoutData.verification_status === "rejected"
                  ? "Your payout details were rejected. Please update and resubmit."
                  : "Awaiting admin verification to process payouts"}
              </p>
            </div>
            {getVerificationBadge()}
          </div>
        )}

        {/* Warning for first-time setup */}
        {Object.keys(existingSettings).length === 0 && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <div className="flex gap-3">
              <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-blue-900 mb-1">Configure Your Payouts</p>
                <p className="text-sm text-blue-800">
                  Set up how you want to receive payments from your sales. All payout details 
                  require admin verification for security purposes.
                </p>
              </div>
            </div>
          </div>
        )}

        {isEditing ? (
          <div className="space-y-6">
            {/* Payout Method Selection */}
            <div>
              <Label className="text-base font-semibold mb-2 block">Payout Method *</Label>
              <Select 
                value={payoutData.method} 
                onValueChange={(value) => setPayoutData({...payoutData, method: value})}
              >
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      Bank Transfer
                    </div>
                  </SelectItem>
                  <SelectItem value="paypal">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      PayPal
                    </div>
                  </SelectItem>
                  <SelectItem value="stripe">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Stripe Connect
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bank Transfer Details */}
            {payoutData.method === "bank_transfer" && (
              <div className="space-y-4 p-4 bg-white rounded-xl border">
                <h4 className="font-semibold text-slate-900">Bank Account Details</h4>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Account Holder Name *</Label>
                    <Input
                      value={payoutData.bank_details.account_holder}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, account_holder: e.target.value}
                      })}
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <Label>Bank Name *</Label>
                    <Input
                      value={payoutData.bank_details.bank_name}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, bank_name: e.target.value}
                      })}
                      placeholder="Bank of America"
                    />
                  </div>

                  <div>
                    <Label>Account Number *</Label>
                    <Input
                      value={payoutData.bank_details.account_number}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, account_number: e.target.value}
                      })}
                      placeholder="1234567890"
                      type="password"
                    />
                  </div>

                  <div>
                    <Label>Routing Number</Label>
                    <Input
                      value={payoutData.bank_details.routing_number}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, routing_number: e.target.value}
                      })}
                      placeholder="021000021"
                    />
                  </div>

                  <div>
                    <Label>SWIFT/BIC Code (International)</Label>
                    <Input
                      value={payoutData.bank_details.swift_code}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, swift_code: e.target.value}
                      })}
                      placeholder="BOFAUS3N"
                    />
                  </div>

                  <div>
                    <Label>Tax ID / EIN (Optional)</Label>
                    <Input
                      value={payoutData.bank_details.tax_id}
                      onChange={(e) => setPayoutData({
                        ...payoutData,
                        bank_details: {...payoutData.bank_details, tax_id: e.target.value}
                      })}
                      placeholder="XX-XXXXXXX"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PayPal Details */}
            {payoutData.method === "paypal" && (
              <div className="space-y-4 p-4 bg-white rounded-xl border">
                <h4 className="font-semibold text-slate-900">PayPal Account</h4>
                <div>
                  <Label>PayPal Email *</Label>
                  <Input
                    type="email"
                    value={payoutData.paypal_email}
                    onChange={(e) => setPayoutData({...payoutData, paypal_email: e.target.value})}
                    placeholder="your@paypal.com"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Make sure this email is associated with a verified PayPal account
                  </p>
                </div>
              </div>
            )}

            {/* Stripe Connect */}
            {payoutData.method === "stripe" && (
              <div className="p-4 bg-white rounded-xl border">
                <h4 className="font-semibold text-slate-900 mb-2">Stripe Connect</h4>
                <p className="text-sm text-slate-600 mb-4">
                  Connect your Stripe account to receive payouts directly
                </p>
                <Button variant="outline" className="w-full">
                  Connect Stripe Account
                </Button>
              </div>
            )}

            {/* Payout Preferences */}
            <div className="space-y-4 p-4 bg-white rounded-xl border">
              <h4 className="font-semibold text-slate-900">Payout Preferences</h4>
              
              <div>
                <Label className="mb-2 block">
                  Minimum Payout Amount: ${payoutData.minimum_payout}
                </Label>
                <Slider
                  value={[payoutData.minimum_payout]}
                  onValueChange={([value]) => setPayoutData({...payoutData, minimum_payout: value})}
                  min={10}
                  max={500}
                  step={10}
                  className="w-full"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Payouts are processed when your balance reaches this amount
                </p>
              </div>

              <div>
                <Label>Currency</Label>
                <Select 
                  value={payoutData.currency} 
                  onValueChange={(value) => setPayoutData({...payoutData, currency: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD - US Dollar</SelectItem>
                    <SelectItem value="EUR">EUR - Euro</SelectItem>
                    <SelectItem value="GBP">GBP - British Pound</SelectItem>
                    <SelectItem value="VND">VND - Vietnamese Dong</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex gap-3">
              <Button
                onClick={handleSave}
                disabled={isSubmitting}
                className="flex-1 h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
              >
                {isSubmitting ? "Saving..." : "Save Payout Settings"}
              </Button>
            </div>
          </div>
        ) : Object.keys(existingSettings).length > 0 ? (
          // Display Mode
          <div className="space-y-4">
            <div className="p-4 bg-white rounded-xl border">
              <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-slate-900">Payout Method</p>
                <Badge variant="outline" className="capitalize">
                  {payoutData.method.replace('_', ' ')}
                </Badge>
              </div>

              {payoutData.method === "bank_transfer" && payoutData.bank_details && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Bank Name:</span>
                    <span className="font-medium">{payoutData.bank_details.bank_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Account Holder:</span>
                    <span className="font-medium">{payoutData.bank_details.account_holder}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Account:</span>
                    <span className="font-medium">
                      ••••{payoutData.bank_details.account_number?.slice(-4)}
                    </span>
                  </div>
                </div>
              )}

              {payoutData.method === "paypal" && (
                <div className="text-sm">
                  <span className="text-slate-600">PayPal Email: </span>
                  <span className="font-medium">{payoutData.paypal_email}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-white rounded-lg border">
                <p className="text-xs text-slate-600 mb-1">Minimum Payout</p>
                <p className="text-lg font-bold text-indigo-600">
                  ${payoutData.minimum_payout}
                </p>
              </div>
              <div className="p-3 bg-white rounded-lg border">
                <p className="text-xs text-slate-600 mb-1">Currency</p>
                <p className="text-lg font-bold text-indigo-600">
                  {payoutData.currency}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <Wallet className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 mb-4">No payout settings configured yet</p>
            <Button onClick={() => setIsEditing(true)}>
              Configure Payout Settings
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}