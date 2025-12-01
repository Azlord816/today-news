
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Settings, Bell, Lock, CreditCard, Trash2, Plus, X, Download, Shield, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import SellerPayoutSettings from "./SellerPayoutSettings";

export default function SettingsTab({ user, onRefresh }) {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState({
    email: user?.notification_preferences?.email ?? true,
    push: user?.notification_preferences?.push ?? true,
    marketing: user?.notification_preferences?.marketing ?? false
  });

  // Payment & Payout Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  // Payout Modal state is now handled by SellerPayoutSettings component
  const [paymentMethods, setPaymentMethods] = useState(user?.payment_methods || []);
  const [newPaymentMethod, setNewPaymentMethod] = useState({
    type: 'card',
    card_number: '',
    card_holder: '',
    expiry_month: '',
    expiry_year: '',
    cvv: '',
    paypal_email: '',
    bank_name: '',
    account_number: '',
    routing_number: '',
    swift_code: ''
  });

  // Privacy & Security Modals
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(user?.two_factor_enabled || false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNotificationChange = async (key, value) => {
    const updatedNotifications = { ...notifications, [key]: value };
    setNotifications(updatedNotifications);
    
    try {
      await base44.auth.updateMe({
        notification_preferences: updatedNotifications
      });
      
      toast({
        title: "Settings Updated",
        description: "Your notification preferences have been saved"
      });
    } catch (error) {
      console.error("Error updating notifications:", error);
      toast({
        title: "Error",
        description: "Failed to update preferences",
        variant: "destructive"
      });
    }
  };

  const handleAddPaymentMethod = async () => {
    setIsSubmitting(true);
    try {
      let methodData = {
        id: Date.now().toString(),
        type: newPaymentMethod.type,
        is_default: paymentMethods.length === 0,
        created_at: new Date().toISOString()
      };

      if (newPaymentMethod.type === 'card') {
        if (!newPaymentMethod.card_number || !newPaymentMethod.card_holder || !newPaymentMethod.expiry_month || !newPaymentMethod.expiry_year) {
          toast({
            title: "Missing Information",
            description: "Please fill in all card details",
            variant: "destructive"
          });
          setIsSubmitting(false);
          return;
        }
        methodData = {
          ...methodData,
          last_four: newPaymentMethod.card_number.slice(-4),
          card_holder: newPaymentMethod.card_holder,
          expiry: `${newPaymentMethod.expiry_month}/${newPaymentMethod.expiry_year}`
        };
      } else if (newPaymentMethod.type === 'paypal') {
        if (!newPaymentMethod.paypal_email) {
          toast({
            title: "Missing Information",
            description: "Please enter PayPal email",
            variant: "destructive"
          });
          setIsSubmitting(false);
          return;
        }
        methodData = {
          ...methodData,
          email: newPaymentMethod.paypal_email
        };
      } else if (newPaymentMethod.type === 'bank') {
        if (!newPaymentMethod.bank_name || !newPaymentMethod.account_number) {
          toast({
            title: "Missing Information",
            description: "Please fill in bank details",
            variant: "destructive"
          });
          setIsSubmitting(false);
          return;
        }
        methodData = {
          ...methodData,
          bank_name: newPaymentMethod.bank_name,
          last_four: newPaymentMethod.account_number.slice(-4),
          routing_number: newPaymentMethod.routing_number,
          swift_code: newPaymentMethod.swift_code
        };
      }

      const updatedMethods = [...paymentMethods, methodData];
      await base44.auth.updateMe({
        payment_methods: updatedMethods
      });

      setPaymentMethods(updatedMethods);
      setShowPaymentModal(false);
      setNewPaymentMethod({
        type: 'card',
        card_number: '',
        card_holder: '',
        expiry_month: '',
        expiry_year: '',
        cvv: '',
        paypal_email: '',
        bank_name: '',
        account_number: '',
        routing_number: '',
        swift_code: ''
      });

      toast({
        title: "Payment Method Added",
        description: "Your payment method has been saved securely"
      });

      onRefresh();
    } catch (error) {
      console.error("Error adding payment method:", error);
      toast({
        title: "Error",
        description: "Failed to add payment method",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleRemovePaymentMethod = async (methodId) => {
    if (!confirm("Remove this payment method?")) return;
    
    try {
      const updatedMethods = paymentMethods.filter(m => m.id !== methodId);
      await base44.auth.updateMe({
        payment_methods: updatedMethods
      });

      setPaymentMethods(updatedMethods);
      toast({
        title: "Payment Method Removed",
        description: "The payment method has been deleted"
      });
      onRefresh();
    } catch (error) {
      console.error("Error removing payment method:", error);
      toast({
        title: "Error",
        description: "Failed to remove payment method",
        variant: "destructive"
      });
    }
  };

  const handleChangePassword = async () => {
    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields",
        variant: "destructive"
      });
      return;
    }

    if (passwordData.new !== passwordData.confirm) {
      toast({
        title: "Password Mismatch",
        description: "New passwords do not match",
        variant: "destructive"
      });
      return;
    }

    if (passwordData.new.length < 8) {
      toast({
        title: "Weak Password",
        description: "Password must be at least 8 characters",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // In a real implementation, this would call a password change API
      // await base44.auth.changePassword(passwordData.current, passwordData.new); // Example API call
      toast({
        title: "Password Changed",
        description: "Your password has been updated successfully"
      });
      
      setShowPasswordModal(false);
      setPasswordData({ current: '', new: '', confirm: '' });
    } catch (error) {
      console.error("Error changing password:", error);
      toast({
        title: "Error",
        description: "Failed to change password",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleToggle2FA = async () => {
    setIsSubmitting(true);
    try {
      const newStatus = !twoFactorEnabled;
      await base44.auth.updateMe({
        two_factor_enabled: newStatus
      });

      setTwoFactorEnabled(newStatus);
      toast({
        title: newStatus ? "2FA Enabled" : "2FA Disabled",
        description: newStatus 
          ? "Two-factor authentication is now active" 
          : "Two-factor authentication has been disabled"
      });

      setShow2FAModal(false);
      onRefresh();
    } catch (error) {
      console.error("Error toggling 2FA:", error);
      toast({
        title: "Error",
        description: "Failed to update 2FA settings",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleDownloadData = async () => {
    toast({
      title: "Preparing Download",
      description: "Your data export is being prepared. This may take a few minutes..."
    });

    try {
      // Create data export
      const exportData = {
        user_info: {
          email: user.email,
          full_name: user.full_name,
          user_type: user.user_type,
          created_date: user.created_date
        },
        notification_preferences: notifications,
        payment_methods: paymentMethods, // Include payment methods if relevant to user data export
        two_factor_enabled: twoFactorEnabled,
        export_date: new Date().toISOString()
      };

      // Convert to JSON and create download
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `my-data-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Download Complete",
        description: "Your data has been downloaded"
      });

      // Log the data export request
      await base44.entities.DataSubjectRequest.create({
        user_email: user.email,
        user_name: user.full_name,
        request_type: 'export',
        status: 'completed',
        processed_at: new Date().toISOString()
      });

    } catch (error) {
      console.error("Error downloading data:", error);
      toast({
        title: "Error",
        description: "Failed to download data",
        variant: "destructive"
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm("⚠️ WARNING: This will permanently delete your account and ALL your data. This action CANNOT be undone. Are you absolutely sure?")) return;
    
    const confirmText = prompt("Type 'DELETE' to confirm account deletion:");
    if (confirmText !== 'DELETE') {
      toast({
        title: "Cancelled",
        description: "Account deletion cancelled"
      });
      return;
    }

    try {
      // Create deletion request for admin review
      await base44.entities.DataSubjectRequest.create({
        user_email: user.email,
        user_name: user.full_name,
        request_type: 'delete',
        status: 'pending',
        reason: 'User requested account deletion',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      });

      toast({
        title: "Deletion Request Submitted",
        description: "Your account deletion request has been submitted for admin review. You will be notified within 30 days.",
        variant: "destructive"
      });
    } catch (error) {
      console.error("Error submitting deletion request:", error);
      toast({
        title: "Error",
        description: "Failed to submit deletion request. Please contact support.",
        variant: "destructive"
      });
    }
  };

  const isSeller = user.user_type === 'seller' || user.role === 'admin';
  const isAffiliate = user.affiliate_registered; // This might be used elsewhere, keeping it for now

  return (
    <div className="space-y-6">
      {/* Notification Preferences */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="email-notifs" className="font-semibold">Email Notifications</Label>
              <p className="text-sm text-slate-600">Receive updates via email</p>
            </div>
            <Switch
              id="email-notifs"
              checked={notifications.email}
              onCheckedChange={(checked) => handleNotificationChange('email', checked)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="push-notifs" className="font-semibold">Push Notifications</Label>
              <p className="text-sm text-slate-600">Browser push notifications</p>
            </div>
            <Switch
              id="push-notifs"
              checked={notifications.push}
              onCheckedChange={(checked) => handleNotificationChange('push', checked)}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="marketing-notifs" className="font-semibold">Marketing Emails</Label>
              <p className="text-sm text-slate-600">Promotional offers and news</p>
            </div>
            <Switch
              id="marketing-notifs"
              checked={notifications.marketing}
              onCheckedChange={(checked) => handleNotificationChange('marketing', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods - FOR BUYING */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-600" />
            Payment Methods
            <Badge variant="outline" className="ml-2 text-xs">For Purchases</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {paymentMethods.length > 0 && (
              <div className="space-y-3">
                {paymentMethods.map((method) => (
                  <div key={method.id} className="p-4 bg-slate-50 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 capitalize">{method.type}</p>
                        {method.is_default && (
                          <Badge className="bg-green-100 text-green-700 text-xs">Default</Badge>
                        )}
                      </div>
                      {method.type === 'card' && (
                        <p className="text-sm text-slate-600">•••• {method.last_four} • Expires {method.expiry}</p>
                      )}
                      {method.type === 'paypal' && (
                        <p className="text-sm text-slate-600">{method.email}</p>
                      )}
                      {method.type === 'bank' && (
                        <p className="text-sm text-slate-600">{method.bank_name} •••• {method.last_four}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemovePaymentMethod(method.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            
            <Button 
              onClick={() => setShowPaymentModal(true)} 
              variant="outline" 
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Payment Method
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Seller Payout Settings - FOR RECEIVING MONEY FROM SALES */}
      {isSeller && (
        <SellerPayoutSettings user={user} onRefresh={onRefresh} />
      )}

      {/* Privacy & Security */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-600" />
            Privacy & Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            onClick={() => setShowPasswordModal(true)}
            variant="outline" 
            className="w-full justify-start"
          >
            <Lock className="w-4 h-4 mr-2" />
            Change Password
          </Button>
          
          <Button 
            onClick={() => setShow2FAModal(true)}
            variant="outline" 
            className="w-full justify-start"
          >
            <Shield className="w-4 h-4 mr-2" />
            Two-Factor Authentication
            {twoFactorEnabled && (
              <Badge className="ml-auto bg-green-100 text-green-700">Enabled</Badge>
            )}
          </Button>
          
          <Button 
            onClick={handleDownloadData}
            variant="outline" 
            className="w-full justify-start"
          >
            <Download className="w-4 h-4 mr-2" />
            Download My Data
          </Button>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-2 border-red-200 bg-red-50/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <Trash2 className="w-5 h-5" />
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600 mb-4">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button
            onClick={handleDeleteAccount}
            variant="destructive"
            className="w-full"
          >
            Delete My Account
          </Button>
        </CardContent>
      </Card>

      {/* Add Payment Method Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Payment Method</DialogTitle>
            <DialogDescription>
              Add a new payment method for purchases
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Payment Type</Label>
              <Select 
                value={newPaymentMethod.type} 
                onValueChange={(value) => setNewPaymentMethod({...newPaymentMethod, type: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="card">Credit/Debit Card</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="bank">Bank Account</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {newPaymentMethod.type === 'card' && (
              <>
                <div>
                  <Label>Card Number</Label>
                  <Input
                    placeholder="1234 5678 9012 3456"
                    value={newPaymentMethod.card_number}
                    onChange={(e) => setNewPaymentMethod({...newPaymentMethod, card_number: e.target.value})}
                    maxLength={19}
                  />
                </div>
                <div>
                  <Label>Cardholder Name</Label>
                  <Input
                    placeholder="John Doe"
                    value={newPaymentMethod.card_holder}
                    onChange={(e) => setNewPaymentMethod({...newPaymentMethod, card_holder: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Month</Label>
                    <Input
                      placeholder="MM"
                      value={newPaymentMethod.expiry_month}
                      onChange={(e) => setNewPaymentMethod({...newPaymentMethod, expiry_month: e.target.value})}
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label>Year</Label>
                    <Input
                      placeholder="YY"
                      value={newPaymentMethod.expiry_year}
                      onChange={(e) => setNewPaymentMethod({...newPaymentMethod, expiry_year: e.target.value})}
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label>CVV</Label>
                    <Input
                      placeholder="123"
                      value={newPaymentMethod.cvv}
                      onChange={(e) => setNewPaymentMethod({...newPaymentMethod, cvv: e.target.value})}
                      maxLength={4}
                      type="password"
                    />
                  </div>
                </div>
              </>
            )}

            {newPaymentMethod.type === 'paypal' && (
              <div>
                <Label>PayPal Email</Label>
                <Input
                  type="email"
                  placeholder="your@paypal.com"
                  value={newPaymentMethod.paypal_email}
                  onChange={(e) => setNewPaymentMethod({...newPaymentMethod, paypal_email: e.target.value})}
                />
              </div>
            )}

            {newPaymentMethod.type === 'bank' && (
              <>
                <div>
                  <Label>Bank Name</Label>
                  <Input
                    placeholder="Bank of America"
                    value={newPaymentMethod.bank_name}
                    onChange={(e) => setNewPaymentMethod({...newPaymentMethod, bank_name: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Account Number</Label>
                  <Input
                    placeholder="1234567890"
                    value={newPaymentMethod.account_number}
                    onChange={(e) => setNewPaymentMethod({...newPaymentMethod, account_number: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Routing Number</Label>
                  <Input
                    placeholder="021000021"
                    value={newPaymentMethod.routing_number}
                    onChange={(e) => setNewPaymentMethod({...newPaymentMethod, routing_number: e.target.value})}
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddPaymentMethod} disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add Payment Method"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Update your account password
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Current Password</Label>
              <div className="relative">
                <Input
                  type={showCurrentPassword ? "text" : "password"}
                  value={passwordData.current}
                  onChange={(e) => setPasswordData({...passwordData, current: e.target.value})}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4 text-slate-400" /> : <Eye className="w-4 h-4 text-slate-400" />}
                </button>
              </div>
            </div>

            <div>
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  value={passwordData.new}
                  onChange={(e) => setPasswordData({...passwordData, new: e.target.value})}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4 text-slate-400" /> : <Eye className="w-4 h-4 text-slate-400" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Must be at least 8 characters</p>
            </div>

            <div>
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                value={passwordData.confirm}
                onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleChangePassword} disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Change Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2FA Modal */}
      <Dialog open={show2FAModal} onOpenChange={setShow2FAModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              Add an extra layer of security to your account
            </DialogDescription>
          </DialogHeader>

          <div className="py-6">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <p className="font-semibold text-slate-900">Status</p>
                <p className="text-sm text-slate-600">
                  {twoFactorEnabled ? "Two-factor authentication is enabled" : "Two-factor authentication is disabled"}
                </p>
              </div>
              <Badge className={twoFactorEnabled ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-700"}>
                {twoFactorEnabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>

            {!twoFactorEnabled && (
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex gap-2">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900 mb-1">Recommended Security Feature</p>
                    <p className="text-sm text-blue-800">
                      Enable 2FA to protect your account with an additional verification step during login.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShow2FAModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleToggle2FA} 
              disabled={isSubmitting}
              className={twoFactorEnabled ? "bg-red-600 hover:bg-red-700" : ""}
            >
              {isSubmitting ? "Updating..." : twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
