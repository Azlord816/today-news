import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { 
  CreditCard, DollarSign, Building2, Smartphone, QrCode, Wallet,
  CheckCircle, XCircle, Settings, Eye, EyeOff, AlertCircle, Zap,
  TrendingUp, ArrowRight
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const gatewayConfigs = {
  stripe: {
    name: "Stripe",
    icon: CreditCard,
    color: "from-indigo-500 to-purple-600",
    description: "Accept credit cards globally",
    currencies: ["USD", "EUR", "GBP", "AUD", "CAD"],
    fields: [
      { name: "stripe_publishable_key", label: "Publishable Key", type: "text", required: true },
      { name: "stripe_secret_key", label: "Secret Key", type: "password", required: true },
      { name: "stripe_webhook_secret", label: "Webhook Secret", type: "password", required: false }
    ]
  },
  paypal: {
    name: "PayPal",
    icon: Wallet,
    color: "from-blue-500 to-cyan-600",
    description: "PayPal payments worldwide",
    currencies: ["USD", "EUR", "GBP", "AUD", "CAD"],
    fields: [
      { name: "paypal_client_id", label: "Client ID", type: "text", required: true },
      { name: "paypal_client_secret", label: "Client Secret", type: "password", required: true }
    ]
  },
  vnpay: {
    name: "VNPay",
    icon: Building2,
    color: "from-red-500 to-orange-600",
    description: "Vietnamese payment gateway",
    currencies: ["VND"],
    fields: [
      { name: "vnpay_merchant_id", label: "Merchant ID", type: "text", required: true },
      { name: "vnpay_hash_secret", label: "Hash Secret", type: "password", required: true },
      { name: "vnpay_terminal_id", label: "Terminal ID", type: "text", required: false }
    ]
  },
  momo: {
    name: "Momo",
    icon: Smartphone,
    color: "from-pink-500 to-rose-600",
    description: "Momo e-wallet (Vietnam)",
    currencies: ["VND"],
    fields: [
      { name: "momo_partner_code", label: "Partner Code", type: "text", required: true },
      { name: "momo_access_key", label: "Access Key", type: "text", required: true },
      { name: "momo_secret_key", label: "Secret Key", type: "password", required: true }
    ]
  },
  bank_transfer: {
    name: "Bank Transfer",
    icon: Building2,
    color: "from-emerald-500 to-teal-600",
    description: "Manual bank transfer",
    currencies: ["USD", "VND", "EUR", "GBP"],
    fields: [
      { name: "bank_name", label: "Bank Name", type: "text", required: true },
      { name: "bank_account_holder", label: "Account Holder", type: "text", required: true },
      { name: "bank_account_number", label: "Account Number", type: "text", required: true },
      { name: "bank_swift", label: "SWIFT/BIC Code", type: "text", required: false },
      { name: "bank_qr_code_url", label: "QR Code Image URL", type: "text", required: false }
    ]
  },
  cod: {
    name: "Cash on Delivery",
    icon: DollarSign,
    color: "from-amber-500 to-yellow-600",
    description: "Pay when receiving the order",
    currencies: ["USD", "VND", "EUR", "GBP"],
    fields: []
  }
};

export default function PaymentGatewaySettings({ onRefresh }) {
  const { toast } = useToast();
  const [gateways, setGateways] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeGateway, setActiveGateway] = useState("stripe");
  const [editingGateway, setEditingGateway] = useState(null);
  const [showSecrets, setShowSecrets] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadGateways();
  }, []);

  const loadGateways = async () => {
    setIsLoading(true);
    try {
      const allGateways = await base44.entities.PaymentGateway.list();
      setGateways(allGateways);
    } catch (error) {
      console.error("Error loading gateways:", error);
      toast({
        title: "Error",
        description: "Failed to load payment gateways",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const getGatewayData = (provider) => {
    return gateways.find(g => g.provider === provider);
  };

  const handleSaveGateway = async (provider) => {
    if (!editingGateway) return;

    const config = gatewayConfigs[provider];
    const missingRequired = config.fields
      .filter(f => f.required)
      .find(f => !editingGateway.credentials?.[f.name]);

    if (missingRequired) {
      toast({
        title: "Missing Required Field",
        description: `Please fill in ${missingRequired.label}`,
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const existingGateway = getGatewayData(provider);
      const gatewayData = {
        provider: provider,
        display_name: config.name,
        enabled: editingGateway.enabled ?? false,
        test_mode: editingGateway.test_mode ?? true,
        credentials: editingGateway.credentials || {},
        supported_currencies: config.currencies,
        fee_structure: editingGateway.fee_structure || { percentage: 0, fixed_cents: 0 },
        description: config.description,
        logo_url: editingGateway.logo_url || "",
        display_order: editingGateway.display_order || 0,
        status: editingGateway.enabled ? "active" : "inactive"
      };

      if (existingGateway) {
        await base44.entities.PaymentGateway.update(existingGateway.id, gatewayData);
        toast({
          title: "Gateway Updated",
          description: `${config.name} settings saved successfully`
        });
      } else {
        await base44.entities.PaymentGateway.create(gatewayData);
        toast({
          title: "Gateway Added",
          description: `${config.name} configured successfully`
        });
      }

      setEditingGateway(null);
      loadGateways();
      onRefresh();
    } catch (error) {
      console.error("Error saving gateway:", error);
      toast({
        title: "Error",
        description: "Failed to save gateway settings",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const handleToggleGateway = async (provider, enabled) => {
    try {
      const gateway = getGatewayData(provider);
      if (gateway) {
        await base44.entities.PaymentGateway.update(gateway.id, {
          enabled: enabled,
          status: enabled ? "active" : "inactive"
        });
        
        toast({
          title: enabled ? "Gateway Enabled" : "Gateway Disabled",
          description: `${gatewayConfigs[provider].name} is now ${enabled ? 'active' : 'inactive'}`
        });
        
        loadGateways();
      } else {
        toast({
          title: "Configuration Required",
          description: "Please configure the gateway before enabling it",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error toggling gateway:", error);
      toast({
        title: "Error",
        description: "Failed to toggle gateway",
        variant: "destructive"
      });
    }
  };

  const stats = {
    total: gateways.length,
    enabled: gateways.filter(g => g.enabled).length,
    transactions: gateways.reduce((sum, g) => sum + (g.transaction_count || 0), 0),
    volume: gateways.reduce((sum, g) => sum + (g.total_volume_cents || 0), 0) / 100
  };

  if (isLoading) {
    return <div className="text-center py-8 text-slate-600">Loading payment gateways...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50">
          <CardContent className="p-4 text-center">
            <CreditCard className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
            <p className="text-xs text-blue-700">Total Gateways</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4 text-center">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-green-900">{stats.enabled}</p>
            <p className="text-xs text-green-700">Active Gateways</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-fuchsia-50">
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-purple-900">{stats.transactions}</p>
            <p className="text-xs text-purple-700">Transactions</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-50 to-orange-50">
          <CardContent className="p-4 text-center">
            <DollarSign className="w-8 h-8 text-amber-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-amber-900">${stats.volume.toFixed(0)}</p>
            <p className="text-xs text-amber-700">Total Volume</p>
          </CardContent>
        </Card>
      </div>

      {/* Gateway Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(gatewayConfigs).map(([provider, config]) => {
          const gateway = getGatewayData(provider);
          const Icon = config.icon;
          const isEnabled = gateway?.enabled || false;
          const isConfigured = !!gateway;

          return (
            <motion.div
              key={provider}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Card className={`border-2 transition-all ${
                isEnabled ? 'border-green-300 shadow-lg' : 'border-slate-200'
              }`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-10 h-10 bg-gradient-to-br ${config.color} rounded-xl flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={(checked) => handleToggleGateway(provider, checked)}
                      disabled={!isConfigured}
                    />
                  </div>
                  <CardTitle className="text-lg">{config.name}</CardTitle>
                  <p className="text-xs text-slate-600">{config.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Status:</span>
                      <Badge className={
                        isEnabled ? "bg-green-100 text-green-700" : 
                        isConfigured ? "bg-amber-100 text-amber-700" :
                        "bg-slate-100 text-slate-700"
                      }>
                        {isEnabled ? "Active" : isConfigured ? "Configured" : "Not Setup"}
                      </Badge>
                    </div>

                    {isConfigured && gateway && (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Mode:</span>
                          <Badge variant="outline">
                            {gateway.test_mode ? "Test" : "Live"}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Currencies:</span>
                          <span className="font-medium">{config.currencies.slice(0, 2).join(", ")}</span>
                        </div>
                      </>
                    )}

                    <Button
                      onClick={() => {
                        setEditingGateway(gateway || { 
                          provider, 
                          enabled: false, 
                          test_mode: true,
                          credentials: {},
                          fee_structure: { percentage: 0, fixed_cents: 0 }
                        });
                        setActiveGateway(provider);
                      }}
                      variant={isConfigured ? "outline" : "default"}
                      className="w-full"
                      size="sm"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      {isConfigured ? "Edit Settings" : "Setup Now"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Configuration Modal/Panel */}
      {editingGateway && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/50 to-purple-50/50">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-600" />
                  Configure {gatewayConfigs[activeGateway].name}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingGateway(null)}
                >
                  Cancel
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Settings */}
              <div className="space-y-4 p-4 bg-white rounded-xl border">
                <h4 className="font-semibold text-slate-900">Basic Settings</h4>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-semibold">Test Mode</Label>
                    <p className="text-xs text-slate-600">Use sandbox/test environment</p>
                  </div>
                  <Switch
                    checked={editingGateway.test_mode ?? true}
                    onCheckedChange={(checked) => 
                      setEditingGateway({...editingGateway, test_mode: checked})
                    }
                  />
                </div>

                <div>
                  <Label>Display Order</Label>
                  <Input
                    type="number"
                    value={editingGateway.display_order || 0}
                    onChange={(e) => setEditingGateway({
                      ...editingGateway, 
                      display_order: parseInt(e.target.value)
                    })}
                    placeholder="0"
                  />
                  <p className="text-xs text-slate-500 mt-1">Lower numbers appear first</p>
                </div>

                <div>
                  <Label>Logo URL (Optional)</Label>
                  <Input
                    value={editingGateway.logo_url || ""}
                    onChange={(e) => setEditingGateway({
                      ...editingGateway, 
                      logo_url: e.target.value
                    })}
                    placeholder="https://example.com/logo.png"
                  />
                </div>
              </div>

              {/* API Credentials */}
              {gatewayConfigs[activeGateway].fields.length > 0 && (
                <div className="space-y-4 p-4 bg-white rounded-xl border">
                  <h4 className="font-semibold text-slate-900">API Credentials</h4>
                  
                  {gatewayConfigs[activeGateway].fields.map((field) => (
                    <div key={field.name}>
                      <Label>
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      <div className="relative">
                        <Input
                          type={field.type === "password" && !showSecrets[field.name] ? "password" : "text"}
                          value={editingGateway.credentials?.[field.name] || ""}
                          onChange={(e) => setEditingGateway({
                            ...editingGateway,
                            credentials: {
                              ...editingGateway.credentials,
                              [field.name]: e.target.value
                            }
                          })}
                          placeholder={field.label}
                        />
                        {field.type === "password" && (
                          <button
                            type="button"
                            onClick={() => setShowSecrets({
                              ...showSecrets,
                              [field.name]: !showSecrets[field.name]
                            })}
                            className="absolute right-3 top-1/2 -translate-y-1/2"
                          >
                            {showSecrets[field.name] ? (
                              <EyeOff className="w-4 h-4 text-slate-400" />
                            ) : (
                              <Eye className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Fee Structure */}
              <div className="space-y-4 p-4 bg-white rounded-xl border">
                <h4 className="font-semibold text-slate-900">Fee Structure</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Percentage Fee (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={editingGateway.fee_structure?.percentage || 0}
                      onChange={(e) => setEditingGateway({
                        ...editingGateway,
                        fee_structure: {
                          ...editingGateway.fee_structure,
                          percentage: parseFloat(e.target.value)
                        }
                      })}
                      placeholder="2.9"
                    />
                  </div>
                  <div>
                    <Label>Fixed Fee (cents)</Label>
                    <Input
                      type="number"
                      value={editingGateway.fee_structure?.fixed_cents || 0}
                      onChange={(e) => setEditingGateway({
                        ...editingGateway,
                        fee_structure: {
                          ...editingGateway.fee_structure,
                          fixed_cents: parseInt(e.target.value)
                        }
                      })}
                      placeholder="30"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Gateway processing fees (shown for reference, not charged to buyers)
                </p>
              </div>

              {/* Save Button */}
              <div className="flex gap-3">
                <Button
                  onClick={() => handleSaveGateway(activeGateway)}
                  disabled={isSubmitting}
                  className="flex-1 h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                >
                  {isSubmitting ? "Saving..." : "Save Configuration"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Help Section */}
      <Card className="border-2 border-blue-200 bg-blue-50/50">
        <CardContent className="p-6">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">Important Notes</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Always test gateway configuration in test mode before going live</li>
                <li>• API credentials are encrypted and stored securely</li>
                <li>• Enable only gateways that match your business location and compliance</li>
                <li>• Configure webhooks in your gateway dashboard to receive payment notifications</li>
                <li>• Contact gateway support for API credentials and documentation</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}