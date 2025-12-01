import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Shield, Lock, Eye, AlertTriangle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function SecuritySettingsTab({ onRefresh }) {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    require_mfa_for_admins: true,
    session_timeout_minutes: 60,
    max_login_attempts: 5,
    lockout_duration_minutes: 30,
    require_strong_passwords: true,
    password_min_length: 8,
    password_expiry_days: 90,
    audit_retention_days: 365,
    enable_ip_whitelist: false,
    allowed_ip_addresses: []
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // In real implementation, save to backend
      localStorage.setItem('securitySettings', JSON.stringify(settings));
      
      toast({
        title: "Settings Saved",
        description: "Security settings have been updated"
      });

      if (onRefresh) onRefresh();

    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Authentication Settings */}
      <Card className="border-2">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-600" />
            Authentication
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-semibold">Require MFA for Admins</Label>
                <p className="text-sm text-slate-600">Force all administrators to enable MFA</p>
              </div>
              <Switch
                checked={settings.require_mfa_for_admins}
                onCheckedChange={(checked) => setSettings({...settings, require_mfa_for_admins: checked})}
              />
            </div>

            <div>
              <Label className="font-semibold">Session Timeout (minutes)</Label>
              <Input
                type="number"
                value={settings.session_timeout_minutes}
                onChange={(e) => setSettings({...settings, session_timeout_minutes: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
            </div>

            <div>
              <Label className="font-semibold">Max Login Attempts</Label>
              <Input
                type="number"
                value={settings.max_login_attempts}
                onChange={(e) => setSettings({...settings, max_login_attempts: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
            </div>

            <div>
              <Label className="font-semibold">Lockout Duration (minutes)</Label>
              <Input
                type="number"
                value={settings.lockout_duration_minutes}
                onChange={(e) => setSettings({...settings, lockout_duration_minutes: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Password Policy */}
      <Card className="border-2">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            Password Policy
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-semibold">Require Strong Passwords</Label>
                <p className="text-sm text-slate-600">Enforce password complexity requirements</p>
              </div>
              <Switch
                checked={settings.require_strong_passwords}
                onCheckedChange={(checked) => setSettings({...settings, require_strong_passwords: checked})}
              />
            </div>

            <div>
              <Label className="font-semibold">Minimum Password Length</Label>
              <Input
                type="number"
                value={settings.password_min_length}
                onChange={(e) => setSettings({...settings, password_min_length: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
            </div>

            <div>
              <Label className="font-semibold">Password Expiry (days)</Label>
              <Input
                type="number"
                value={settings.password_expiry_days}
                onChange={(e) => setSettings({...settings, password_expiry_days: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
              <p className="text-xs text-slate-500 mt-1">0 = never expires</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Settings */}
      <Card className="border-2">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Eye className="w-5 h-5 text-indigo-600" />
            Audit & Compliance
          </h3>
          <div className="space-y-4">
            <div>
              <Label className="font-semibold">Audit Log Retention (days)</Label>
              <Input
                type="number"
                value={settings.audit_retention_days}
                onChange={(e) => setSettings({...settings, audit_retention_days: parseInt(e.target.value)})}
                className="mt-2 w-32"
              />
              <p className="text-xs text-slate-500 mt-1">How long to keep audit logs</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* IP Whitelist */}
      <Card className="border-2 border-amber-200 bg-amber-50/30">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            IP Whitelist (Advanced)
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="font-semibold">Enable IP Whitelist</Label>
                <p className="text-sm text-slate-600">Only allow access from specific IP addresses</p>
              </div>
              <Switch
                checked={settings.enable_ip_whitelist}
                onCheckedChange={(checked) => setSettings({...settings, enable_ip_whitelist: checked})}
              />
            </div>
            {settings.enable_ip_whitelist && (
              <div className="p-4 bg-white rounded-lg">
                <Label className="font-semibold">Allowed IP Addresses</Label>
                <p className="text-xs text-slate-500 mb-2">One IP per line</p>
                <textarea
                  className="w-full h-32 p-2 border rounded text-sm font-mono"
                  placeholder="192.168.1.1&#10;10.0.0.0/24"
                  value={(settings.allowed_ip_addresses || []).join('\n')}
                  onChange={(e) => setSettings({
                    ...settings,
                    allowed_ip_addresses: e.target.value.split('\n').filter(ip => ip.trim())
                  })}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isLoading}
          className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white"
        >
          {isLoading ? "Saving..." : "Save Security Settings"}
        </Button>
      </div>
    </div>
  );
}