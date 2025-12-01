import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Settings, Save, RefreshCw, Clock, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function PlatformSettingsManager() {
  const { toast } = useToast();
  const [settings, setSettings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editedValues, setEditedValues] = useState({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const allSettings = await base44.entities.PlatformSettings.list();
      setSettings(allSettings);
      
      const values = {};
      allSettings.forEach(s => {
        values[s.setting_key] = s.setting_value;
      });
      setEditedValues(values);
    } catch (error) {
      console.error("Error loading settings:", error);
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Define fee settings that should exist
      const feeKeys = [
        'seller_fee_product',
        'seller_fee_course', 
        'seller_fee_job',
        'affiliate_fee_product',
        'affiliate_fee_course',
        'affiliate_fee_job'
      ];

      // Update existing settings
      for (const setting of settings) {
        const newValue = editedValues[setting.setting_key];
        if (newValue !== setting.setting_value) {
          await base44.entities.PlatformSettings.update(setting.id, {
            setting_value: newValue
          });
        }
      }

      // Create missing fee settings
      const existingKeys = settings.map(s => s.setting_key);
      for (const key of feeKeys) {
        if (!existingKeys.includes(key)) {
          const type = key.includes('product') ? 'E-commerce' : key.includes('course') ? 'Course' : 'Job';
          const feeType = key.includes('seller') ? 'Seller' : 'Affiliate';
          await base44.entities.PlatformSettings.create({
            setting_key: key,
            setting_value: editedValues[key] || (key.includes('seller') ? '5' : '10'),
            description: `${feeType} platform fee for ${type.toLowerCase()}`,
            category: 'platform_fees',
            setting_type: 'number'
          });
        }
      }

      toast({
        title: "Settings Saved ✅",
        description: "Platform settings have been updated"
      });

      await loadSettings();
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive"
      });
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-slate-600">Loading settings...</p>
        </CardContent>
      </Card>
    );
  }

  const escrowSettings = settings.filter(s => s.category === 'escrow');
  const feeSettings = settings.filter(s => s.category === 'platform_fees');
  const otherSettings = settings.filter(s => s.category !== 'escrow' && s.category !== 'platform_fees');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Platform Settings</h3>
            <p className="text-slate-600 mt-1">Configure auto-release durations and system behavior</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadSettings} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-indigo-600">
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-600" />
            Escrow Auto-Release Duration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {escrowSettings.map(setting => (
            <div key={setting.id} className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <Label htmlFor={setting.setting_key} className="text-base font-semibold">
                    {setting.description}
                  </Label>
                  <p className="text-xs text-slate-500 mt-1">
                    Key: {setting.setting_key}
                  </p>
                </div>
                <Badge variant="outline">{setting.category}</Badge>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  id={setting.setting_key}
                  type="number"
                  value={editedValues[setting.setting_key] || ""}
                  onChange={(e) => setEditedValues({
                    ...editedValues,
                    [setting.setting_key]: e.target.value
                  })}
                  className="max-w-xs"
                />
                <span className="text-sm text-slate-600">days</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            Platform Fees (%)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Seller Fees */}
          <div>
            <h4 className="font-bold text-slate-900 mb-4">Seller Platform Fees</h4>
            <div className="grid md:grid-cols-3 gap-4">
              {['product', 'course', 'job'].map(type => {
                const key = `seller_fee_${type}`;
                const setting = feeSettings.find(s => s.setting_key === key);
                return (
                  <div key={key} className="p-4 bg-slate-50 rounded-xl">
                    <Label htmlFor={key} className="text-sm font-semibold capitalize mb-2 block">
                      {type === 'product' ? 'E-commerce' : type} Fee
                    </Label>
                    <p className="text-xs text-slate-500 mb-2">
                      Key: {key}
                    </p>
                    <div className="flex items-center gap-2">
                      <Input
                        id={key}
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={editedValues[key] || "5"}
                        onChange={(e) => setEditedValues({
                          ...editedValues,
                          [key]: e.target.value
                        })}
                        className="w-24"
                      />
                      <span className="text-sm text-slate-600">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Affiliate Fees */}
          <div>
            <h4 className="font-bold text-slate-900 mb-4">Affiliate Platform Fees</h4>
            <div className="grid md:grid-cols-3 gap-4">
              {['product', 'course', 'job'].map(type => {
                const key = `affiliate_fee_${type}`;
                const setting = feeSettings.find(s => s.setting_key === key);
                return (
                  <div key={key} className="p-4 bg-slate-50 rounded-xl">
                    <Label htmlFor={key} className="text-sm font-semibold capitalize mb-2 block">
                      {type === 'product' ? 'E-commerce' : type} Fee
                    </Label>
                    <p className="text-xs text-slate-500 mb-2">
                      Key: {key}
                    </p>
                    <div className="flex items-center gap-2">
                      <Input
                        id={key}
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={editedValues[key] || "10"}
                        onChange={(e) => setEditedValues({
                          ...editedValues,
                          [key]: e.target.value
                        })}
                        className="w-24"
                      />
                      <span className="text-sm text-slate-600">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Platform fees are deducted from seller payouts. Settings will create database records automatically if they don't exist.
            </p>
          </div>
        </CardContent>
      </Card>

      {otherSettings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Other Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {otherSettings.map(setting => (
              <div key={setting.id} className="p-4 bg-slate-50 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <Label htmlFor={setting.setting_key} className="text-base font-semibold">
                      {setting.description}
                    </Label>
                    <p className="text-xs text-slate-500 mt-1">
                      Key: {setting.setting_key}
                    </p>
                  </div>
                  <Badge variant="outline">{setting.category}</Badge>
                </div>
                <Input
                  id={setting.setting_key}
                  type={setting.setting_type === 'number' ? 'number' : 'text'}
                  value={editedValues[setting.setting_key] || ""}
                  onChange={(e) => setEditedValues({
                    ...editedValues,
                    [setting.setting_key]: e.target.value
                  })}
                  className="max-w-md"
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}