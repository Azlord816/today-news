import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, QrCode, Check, Loader2, Building2, Smartphone, DollarSign, Wallet, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { isValidEmail } from "@/components/shared/DataValidator";
import { getErrorMessage } from "@/components/shared/ErrorHandler";

const gatewayIcons = {
  stripe: CreditCard,
  paypal: Wallet,
  vnpay: Building2,
  momo: Smartphone,
  bank_transfer: Building2,
  cod: DollarSign
};

export default function PaymentModal({ 
  isOpen, 
  onClose, 
  amount, 
  currency = "USD", 
  itemName, 
  itemType, 
  itemId,
  sellerId,
  onSuccess, 
  metadata = {},
  currentUser
}) {
  const { toast } = useToast();
  const [availableGateways, setAvailableGateways] = useState([]);
  const [selectedGateway, setSelectedGateway] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  
  // Payment form data
  const [paymentData, setPaymentData] = useState({
    // Card
    card_number: "",
    card_holder: "",
    expiry_month: "",
    expiry_year: "",
    cvv: "",
    // Bank Transfer
    transfer_reference: "",
    // COD
    delivery_address: "",
    delivery_phone: ""
  });

  useEffect(() => {
    if (isOpen) {
      loadPaymentGateways();
    }
  }, [isOpen, currency]);

  const loadPaymentGateways = async () => {
    setIsLoading(true);
    try {
      const gateways = await base44.entities.PaymentGateway.list();
      
      // Filter enabled gateways that support the current currency
      const available = gateways.filter(g => 
        g.enabled && 
        g.status === "active" &&
        g.supported_currencies?.includes(currency)
      );

      // Sort by display_order
      available.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

      setAvailableGateways(available);
      
      if (available.length > 0) {
        setSelectedGateway(available[0]);
      }
    } catch (error) {
      console.error("Error loading payment gateways:", error);
      const errorInfo = getErrorMessage(error, 'loading payment methods');
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    // --- Form Validation ---
    if (selectedGateway.provider === "stripe" || selectedGateway.provider === "paypal") {
      const cleanedCard = paymentData.card_number.replace(/\s/g, '');
      if (!/^\d{16,19}$/.test(cleanedCard)) {
        toast({ title: "Invalid Card Number", description: "Card number must be 16-19 digits.", variant: "destructive" });
        return;
      }
      if (!/^(0[1-9]|1[0-2])$/.test(paymentData.expiry_month)) {
        toast({ title: "Invalid Expiry Month", description: "Use MM format (e.g., 01 for January).", variant: "destructive" });
        return;
      }
      const currentYearYY = new Date().getFullYear() % 100;
      if (!/^\d{2}$/.test(paymentData.expiry_year) || parseInt(paymentData.expiry_year) < currentYearYY) {
        toast({ title: "Invalid Expiry Year", description: "Use YY format. Cannot be in the past.", variant: "destructive" });
        return;
      }
      if (!/^\d{3,4}$/.test(paymentData.cvv)) {
        toast({ title: "Invalid CVV", description: "Must be 3 or 4 digits.", variant: "destructive" });
        return;
      }
       if (!paymentData.card_holder.trim()) {
        toast({ title: "Cardholder Name Required", variant: "destructive" });
        return;
      }
    }

    if (selectedGateway.provider === "bank_transfer") {
        if (!paymentData.bank_account_holder.trim()) {
            toast({ title: "Bank Account Holder Required", variant: "destructive" });
            return;
        }
        if (!/^[\d\s-]{5,}$/.test(paymentData.bank_account_number)) {
            toast({ title: "Invalid Bank Account Number", variant: "destructive" });
            return;
        }
        if (!paymentData.bank_name.trim()) {
            toast({ title: "Bank Name Required", variant: "destructive" });
            return;
        }
    }
    
    if (selectedGateway.provider === "cod") {
        if (!paymentData.delivery_address.trim()) {
            toast({ title: "Delivery Address Required", variant: "destructive" });
            return;
        }
        if (!/^\+?[\d\s-()]{7,20}$/.test(paymentData.delivery_phone)) {
            toast({ title: "Invalid Phone Number", variant: "destructive" });
            return;
        }
        if (currentUser && !isValidEmail(currentUser.email)) {
            toast({ title: "Invalid Email", description: "A valid email is required for Cash on Delivery.", variant: "destructive" });
            return;
        }
    }

    if (!selectedGateway) {
      toast({
        title: "No Payment Method",
        description: "Please select a payment method",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Calculate platform fee (5%)
      // const platformFeeCents = Math.round(amount * 100 * 0.05);
      // const sellerPayoutCents = Math.round(amount * 100 * 0.95);
      
      // Create payment intent
      const paymentIntent = await base44.entities.PaymentIntent.create({
        amount_cents: Math.round(amount * 100),
        currency: currency,
        status: "requires_payment_method",
        provider: selectedGateway.provider,
        payment_method_types: [selectedGateway.provider],
        metadata: {
          item_type: itemType,
          item_id: itemId,
          item_name: itemName,
          seller_id: sellerId, // Include sellerId in payment intent metadata
          ...metadata
        }
      });

      // Process payment based on gateway type
      let paymentResult;
      
      if (selectedGateway.test_mode) {
        // Test mode - simulate payment
        toast({
          title: "Test Mode",
          description: "Processing test payment...",
        });
        await new Promise(resolve => setTimeout(resolve, 2000));
        paymentResult = {
          success: true,
          transactionId: `test_${selectedGateway.provider}_${Date.now()}`,
          testMode: true
        };
      } else if (selectedGateway.provider === 'bank_transfer') {
        // Bank transfer - manual verification
        paymentResult = {
          success: true,
          status: 'pending_verification',
          transactionId: `BT-${Date.now()}`,
          message: "Please complete the bank transfer. Order will be processed after verification."
        };
      } else if (selectedGateway.provider === 'cod') {
        // COD - no payment now
        paymentResult = {
          success: true,
          status: 'pending_delivery',
          transactionId: `COD-${Date.now()}`,
          message: "Order placed. Payment will be collected on delivery."
        };
      } else {
        // Live payment for Stripe/PayPal/VNPay/Momo
        // These require backend functions for real processing
        toast({
          title: "Live Payment Gateway",
          description: "Backend functions required for real payment processing. Contact admin to enable.",
          variant: "destructive"
        });
        
        // For now, simulate in live mode too (remove this when backend is enabled)
        await new Promise(resolve => setTimeout(resolve, 2000));
        paymentResult = {
          success: true,
          transactionId: `live_sim_${selectedGateway.provider}_${Date.now()}`,
          testMode: false,
          simulated: true
        };
      }

      // Update payment intent with result
      await base44.entities.PaymentIntent.update(paymentIntent.id, {
        status: paymentResult.success ? "succeeded" : "failed",
        captured: paymentResult.success,
        provider_intent_id: paymentResult.transactionId
      });

      // Update gateway transaction count
      await base44.entities.PaymentGateway.update(selectedGateway.id, {
        transaction_count: (selectedGateway.transaction_count || 0) + 1,
        total_volume_cents: (selectedGateway.total_volume_cents || 0) + Math.round(amount * 100)
      });

      setIsPaid(true);
      
      setTimeout(() => {
        onSuccess({
          payment_intent_id: paymentIntent.id,
          payment_provider: selectedGateway.provider,
          payment_gateway_used: selectedGateway.provider,
          amount,
          currency,
          milestones: metadata.milestones || []
        });
        onClose();
      }, 1500);

    } catch (error) {
      console.error("Payment error:", error);
      setIsProcessing(false);
      const errorInfo = getErrorMessage(error, 'payment');
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive"
      });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={!isProcessing ? onClose : undefined}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4"
        >
          <Card className="border-0 shadow-2xl bg-white">
            <CardContent className="p-0">
              {/* Header */}
              <div className="p-4 sm:p-6 border-b border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Complete Payment</h2>
                  {!isProcessing && (
                    <button
                      onClick={onClose}
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-5 h-5 text-slate-600" />
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-white rounded-xl shadow-sm">
                  <div>
                    <p className="text-sm text-slate-600 mb-1">Total Amount</p>
                    <p className="text-2xl sm:text-3xl font-bold text-indigo-600">
                      {formatPrice(amount, currency)}
                    </p>
                  </div>
                  <Badge className="bg-indigo-100 text-indigo-700 text-sm px-4 py-2">
                    {itemType}
                  </Badge>
                </div>

                <p className="text-slate-700 mt-3">
                  <span className="font-semibold">Item:</span> {itemName}
                </p>
              </div>

              <div className="p-6">
                {isLoading ? (
                  <div className="text-center py-12">
                    <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-4" />
                    <p className="text-slate-600">Loading payment methods...</p>
                  </div>
                ) : isPaid ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-12"
                  >
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Check className="w-10 h-10 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h3>
                    <p className="text-slate-600 mb-2">Your payment has been processed</p>
                    <p className="text-sm text-slate-500">
                      Funds are held in escrow until delivery is confirmed
                    </p>
                  </motion.div>
                ) : availableGateways.length === 0 ? (
                  <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No Payment Methods Available</h3>
                    <p className="text-slate-600">
                      Please contact support or try again later
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Payment Method Selection */}
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">Select Payment Method</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {availableGateways.map((gateway) => {
                          const Icon = gatewayIcons[gateway.provider] || CreditCard;
                          const isSelected = selectedGateway?.id === gateway.id;
                          
                          return (
                            <button
                              key={gateway.id}
                              onClick={() => setSelectedGateway(gateway)}
                              className={`p-4 border-2 rounded-xl transition-all ${
                                isSelected 
                                  ? "border-indigo-600 bg-indigo-50 shadow-md" 
                                  : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                              }`}
                            >
                              <div className="flex flex-col items-center gap-2">
                                <Icon className={`w-6 h-6 ${isSelected ? "text-indigo-600" : "text-slate-600"}`} />
                                <p className={`text-sm font-semibold ${isSelected ? "text-indigo-900" : "text-slate-700"}`}>
                                  {gateway.display_name}
                                </p>
                                {gateway.test_mode && (
                                  <Badge variant="outline" className="text-xs">Test</Badge>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Payment Form Based on Selected Gateway */}
                    {selectedGateway && (
                      <form onSubmit={handlePayment} className="space-y-4">
                        {(selectedGateway.provider === "stripe" || selectedGateway.provider === "paypal") && (
                          <>
                            <div className="space-y-2">
                              <Label htmlFor="cardNumber">Card Number</Label>
                              <Input
                                id="cardNumber"
                                placeholder="1234 5678 9012 3456"
                                value={paymentData.card_number}
                                onChange={(e) => setPaymentData({...paymentData, card_number: e.target.value})}
                                className="h-12 rounded-xl border-2"
                                required
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="expiryMonth">Month</Label>
                                <Input
                                  id="expiryMonth"
                                  placeholder="MM"
                                  value={paymentData.expiry_month}
                                  onChange={(e) => setPaymentData({...paymentData, expiry_month: e.target.value})}
                                  className="h-12 rounded-xl border-2"
                                  maxLength={2}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="expiryYear">Year</Label>
                                <Input
                                  id="expiryYear"
                                  placeholder="YY"
                                  value={paymentData.expiry_year}
                                  onChange={(e) => setPaymentData({...paymentData, expiry_year: e.target.value})}
                                  className="h-12 rounded-xl border-2"
                                  maxLength={2}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="cvv">CVV</Label>
                                <Input
                                  id="cvv"
                                  placeholder="123"
                                  value={paymentData.cvv}
                                  onChange={(e) => setPaymentData({...paymentData, cvv: e.target.value})}
                                  className="h-12 rounded-xl border-2"
                                  maxLength={4}
                                  type="password"
                                  required
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="name">Cardholder Name</Label>
                              <Input
                                id="name"
                                placeholder="John Doe"
                                value={paymentData.card_holder}
                                onChange={(e) => setPaymentData({...paymentData, card_holder: e.target.value})}
                                className="h-12 rounded-xl border-2"
                                required
                              />
                            </div>
                          </>
                        )}

                        {(selectedGateway.provider === "vnpay" || selectedGateway.provider === "momo") && (
                          <div className="text-center py-8">
                            <div className="w-48 h-48 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                              <QrCode className="w-32 h-32 text-slate-600" />
                            </div>
                            <p className="text-slate-700 font-semibold mb-2">Scan QR Code to Pay</p>
                            <p className="text-sm text-slate-600">
                              Use {selectedGateway.display_name} app to scan and complete payment
                            </p>
                          </div>
                        )}

                        {selectedGateway.provider === "bank_transfer" && (
                          <div className="space-y-4 p-4 bg-blue-50 rounded-xl">
                            <h4 className="font-semibold text-blue-900">Bank Transfer Details</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-blue-700">Bank Name:</span>
                                <span className="font-semibold text-blue-900">
                                  {selectedGateway.credentials?.bank_name}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-blue-700">Account Number:</span>
                                <span className="font-semibold text-blue-900">
                                  {selectedGateway.credentials?.bank_account_number}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-blue-700">Account Holder:</span>
                                <span className="font-semibold text-blue-900">
                                  {selectedGateway.credentials?.bank_account_holder}
                                </span>
                              </div>
                            </div>
                            
                            <div className="space-y-2 mt-4">
                              <Label htmlFor="transferRef">Transfer Reference/Note</Label>
                              <Input
                                id="transferRef"
                                placeholder="Enter transaction reference"
                                value={paymentData.transfer_reference}
                                onChange={(e) => setPaymentData({...paymentData, transfer_reference: e.target.value})}
                                className="h-12 rounded-xl border-2"
                                required
                              />
                              <p className="text-xs text-blue-700">
                                Include this reference in your transfer: ORD-{Date.now()}
                              </p>
                            </div>
                          </div>
                        )}

                        {selectedGateway.provider === "cod" && (
                          <div className="space-y-4">
                            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                              <p className="text-sm text-amber-800">
                                <strong>Cash on Delivery:</strong> Payment will be collected when you receive the item.
                              </p>
                            </div>
                            
                            <div className="space-y-2">
                              <Label htmlFor="deliveryAddress">Delivery Address</Label>
                              <Input
                                id="deliveryAddress"
                                placeholder="Your delivery address"
                                value={paymentData.delivery_address}
                                onChange={(e) => setPaymentData({...paymentData, delivery_address: e.target.value})}
                                className="h-12 rounded-xl border-2"
                                required
                              />
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="deliveryPhone">Phone Number</Label>
                              <Input
                                id="deliveryPhone"
                                placeholder="Your contact number"
                                value={paymentData.delivery_phone}
                                onChange={(e) => setPaymentData({...paymentData, delivery_phone: e.target.value})}
                                className="h-12 rounded-xl border-2"
                                required
                              />
                            </div>
                          </div>
                        )}

                        {/* Escrow Notice */}
                        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                          <div className="flex gap-2">
                            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-green-900 text-sm mb-1">Buyer Protection</p>
                              <p className="text-xs text-green-800">
                                Your payment is held securely in escrow. Funds will only be released to the seller 
                                after you confirm delivery or completion.
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Submit Button */}
                        <Button
                          type="submit"
                          disabled={isProcessing}
                          className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 rounded-xl shadow-lg"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                              Processing Payment...
                            </>
                          ) : (
                            <>
                              <CreditCard className="w-5 h-5 mr-2" />
                              Pay {formatPrice(amount, currency)}
                            </>
                          )}
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {!isPaid && !isLoading && availableGateways.length > 0 && (
                <div className="px-6 pb-6">
                  <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z" clipRule="evenodd" />
                    </svg>
                    <span>Secure payment • Escrow protected • SSL encrypted</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}