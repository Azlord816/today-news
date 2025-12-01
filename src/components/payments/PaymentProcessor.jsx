import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { 
  CreditCard, Building2, Wallet, QrCode, Check, Loader2, 
  Shield, AlertCircle 
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function PaymentProcessor({ order, isOpen, onClose, onSuccess }) {
  const { toast } = useToast();
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentIntent, setPaymentIntent] = useState(null);
  const [step, setStep] = useState("select"); // select, processing, confirm, success

  const providers = [
    {
      id: "stripe",
      name: "Credit/Debit Card",
      icon: CreditCard,
      color: "from-blue-500 to-indigo-600",
      description: "Visa, Mastercard, AmEx"
    },
    {
      id: "paypal",
      name: "PayPal",
      icon: Wallet,
      color: "from-blue-600 to-cyan-500",
      description: "Pay with PayPal balance"
    },
    {
      id: "bank_transfer",
      name: "Bank Transfer",
      icon: Building2,
      color: "from-green-500 to-emerald-600",
      description: "Direct bank transfer"
    },
    {
      id: "momo",
      name: "MoMo Wallet",
      icon: QrCode,
      color: "from-pink-500 to-rose-600",
      description: "Vietnamese mobile wallet"
    }
  ];

  const handleCreatePaymentIntent = async (provider) => {
    setIsProcessing(true);
    setStep("processing");

    try {
      // Create payment intent
      const intent = await base44.entities.PaymentIntent.create({
        order_id: order.id,
        amount: order.total_amount,
        currency: order.currency || "USD",
        provider: provider,
        status: "requires_confirmation"
      });

      setPaymentIntent(intent);

      // Generate QR code for delivery confirmation
      const qrCode = generateQRCode();
      
      // Update order with payment intent
      await base44.entities.Order.update(order.id, {
        status: "paid",
        payment_provider: provider,
        payment_intent_id: intent.id,
        paid_at: new Date().toISOString(),
        escrow_held: true,
        escrow_release_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        delivery_confirmation: {
          qr_code: qrCode
        }
      });

      // Record ledger entries
      await recordLedgerEntries(order, intent);

      setStep("success");
      
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 2000);

    } catch (error) {
      console.error("Payment error:", error);
      toast({
        title: "Payment Failed",
        description: "Failed to process payment. Please try again.",
        variant: "destructive"
      });
      setStep("select");
    }

    setIsProcessing(false);
  };

  const generateQRCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  const recordLedgerEntries = async (order, intent) => {
    const platformFeeRate = 0.05; // 5%
    const platformFee = order.total_amount * platformFeeRate;
    const sellerAmount = order.total_amount - platformFee - (order.commission_amount || 0);

    // Create ledger entries for the transaction
    const entries = [
      {
        order_id: order.id,
        amount: order.total_amount,
        kind: "escrow_in",
        memo: `Payment received for order ${order.order_number}`
      },
      {
        order_id: order.id,
        amount: -platformFee,
        kind: "fee",
        memo: `Platform fee (${(platformFeeRate * 100)}%)`
      }
    ];

    if (order.commission_amount && order.commission_amount > 0) {
      entries.push({
        order_id: order.id,
        amount: -order.commission_amount,
        kind: "commission",
        memo: `Affiliate commission for ${order.affiliate_email}`
      });
    }

    // Update order with ledger entries
    await base44.entities.Order.update(order.id, {
      ledger_entries: entries.map(e => ({
        ...e,
        timestamp: new Date().toISOString()
      }))
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Shield className="w-6 h-6 text-green-600" />
            Secure Payment - ${order.total_amount}
          </DialogTitle>
        </DialogHeader>

        {step === "select" && (
          <div className="space-y-4 py-4">
            <div className="bg-blue-50 p-4 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-blue-900">Escrow Protection</p>
                <p className="text-sm text-blue-700">
                  Your payment is held securely in escrow until you confirm delivery.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {providers.map(provider => (
                <Card 
                  key={provider.id}
                  className="border-2 hover:border-indigo-500 cursor-pointer transition-all"
                  onClick={() => setSelectedProvider(provider.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 bg-gradient-to-br ${provider.color} rounded-xl flex items-center justify-center`}>
                        <provider.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-900">{provider.name}</h4>
                        <p className="text-sm text-slate-600">{provider.description}</p>
                      </div>
                      {selectedProvider === provider.id && (
                        <Check className="w-6 h-6 text-green-600" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button
              onClick={() => handleCreatePaymentIntent(selectedProvider)}
              disabled={!selectedProvider}
              className="w-full h-12 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              Pay ${order.total_amount}
            </Button>
          </div>
        )}

        {step === "processing" && (
          <div className="py-12 text-center">
            <Loader2 className="w-16 h-16 text-indigo-600 animate-spin mx-auto mb-4" />
            <p className="text-lg font-semibold text-slate-900">Processing Payment...</p>
            <p className="text-slate-600 mt-2">Please wait while we secure your transaction</p>
          </div>
        )}

        {step === "success" && (
          <div className="py-12 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h3>
            <p className="text-slate-600 mb-4">Your payment has been processed and held in escrow.</p>
            
            {order.delivery_confirmation?.qr_code && (
              <div className="bg-slate-50 p-6 rounded-xl">
                <p className="text-sm font-semibold text-slate-700 mb-2">Delivery Confirmation Code:</p>
                <p className="text-3xl font-mono font-bold text-indigo-600">
                  {order.delivery_confirmation.qr_code}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Use this code to confirm delivery and release funds
                </p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}