import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { CreditCard, Save, AlertCircle, CheckCircle, Edit, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export default function BankAccountManagement({ currentUser }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [bankDetails, setBankDetails] = useState({
    account_holder: currentUser?.bank_account_name || "",
    bank_name: currentUser?.bank_name || "",
    account_number: currentUser?.bank_account_number || "",
    routing_number: currentUser?.bank_routing_number || "",
    paypal_email: currentUser?.paypal_email || ""
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.auth.updateMe({
        bank_account_name: bankDetails.account_holder,
        bank_name: bankDetails.bank_name,
        bank_account_number: bankDetails.account_number,
        bank_routing_number: bankDetails.routing_number,
        paypal_email: bankDetails.paypal_email
      });

      alert("Bank details updated successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving bank details:", error);
      alert("Failed to save bank details");
    }
    setIsSaving(false);
  };

  const hasPaymentMethod = bankDetails.account_number || bankDetails.paypal_email;

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-6 h-6" />
            Payment Information
          </CardTitle>
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)} variant="outline">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving..." : "Save"}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsEditing(false);
                  setBankDetails({
                    account_holder: currentUser?.bank_account_name || "",
                    bank_name: currentUser?.bank_name || "",
                    account_number: currentUser?.bank_account_number || "",
                    routing_number: currentUser?.bank_routing_number || "",
                    paypal_email: currentUser?.paypal_email || ""
                  });
                }}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {!hasPaymentMethod && !isEditing && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900 mb-1">No Payment Method</p>
                <p className="text-sm text-amber-700">
                  Add your bank account or PayPal email to receive payments
                </p>
              </div>
            </div>
          </div>
        )}

        {hasPaymentMethod && !isEditing && (
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-green-900 mb-1">Payment Method Configured</p>
                <p className="text-sm text-green-700">
                  You're all set to receive payments
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {/* Bank Account */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <h3 className="text-lg font-bold text-slate-900">Bank Account</h3>
              <Badge variant="outline" className="text-xs">
                <Shield className="w-3 h-3 mr-1" />
                Encrypted
              </Badge>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="account_holder">Account Holder Name</Label>
                <Input
                  id="account_holder"
                  value={bankDetails.account_holder}
                  onChange={(e) => setBankDetails({...bankDetails, account_holder: e.target.value})}
                  disabled={!isEditing}
                  placeholder="John Doe"
                  className="h-12 rounded-xl border-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  value={bankDetails.bank_name}
                  onChange={(e) => setBankDetails({...bankDetails, bank_name: e.target.value})}
                  disabled={!isEditing}
                  placeholder="Chase Bank"
                  className="h-12 rounded-xl border-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="account_number">Account Number</Label>
                <Input
                  id="account_number"
                  type={isEditing ? "text" : "password"}
                  value={bankDetails.account_number}
                  onChange={(e) => setBankDetails({...bankDetails, account_number: e.target.value})}
                  disabled={!isEditing}
                  placeholder="1234567890"
                  className="h-12 rounded-xl border-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="routing_number">Routing Number</Label>
                <Input
                  id="routing_number"
                  type={isEditing ? "text" : "password"}
                  value={bankDetails.routing_number}
                  onChange={(e) => setBankDetails({...bankDetails, routing_number: e.target.value})}
                  disabled={!isEditing}
                  placeholder="021000021"
                  className="h-12 rounded-xl border-2"
                />
              </div>
            </div>
          </div>

          {/* PayPal */}
          <div className="pt-6 border-t">
            <h3 className="text-lg font-bold text-slate-900 mb-4">PayPal</h3>
            <div className="space-y-2">
              <Label htmlFor="paypal_email">PayPal Email</Label>
              <Input
                id="paypal_email"
                type="email"
                value={bankDetails.paypal_email}
                onChange={(e) => setBankDetails({...bankDetails, paypal_email: e.target.value})}
                disabled={!isEditing}
                placeholder="your@email.com"
                className="h-12 rounded-xl border-2"
              />
              <p className="text-xs text-slate-500">
                Alternative payment method via PayPal
              </p>
            </div>
          </div>
        </div>

        {isEditing && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-sm text-blue-800">
              <Shield className="w-4 h-4 inline mr-1" />
              Your payment information is encrypted and stored securely
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}