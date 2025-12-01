
import React, { useState } from "react";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import {
  Package, Truck, CheckCircle, Edit, Upload, Image as ImageIcon,
  Copy, Eye, QrCode, Printer
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"; // Added Label
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import ContactSellerButton from "./ContactSellerButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, // Added AlertDialog
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const STATUS_CONFIG = {
  paid: {
    label: "Order Placed",
    color: "bg-blue-100 text-blue-700 border-blue-200",
    icon: CheckCircle,
    gradient: "from-blue-500 to-cyan-600"
  },
  preparing: {
    label: "Preparing",
    color: "bg-amber-100 text-amber-700 border-amber-200",
    icon: Package,
    gradient: "from-amber-500 to-orange-600"
  },
  shipped: {
    label: "Shipped",
    color: "bg-purple-100 text-purple-700 border-purple-200",
    icon: Truck,
    gradient: "from-purple-500 to-fuchsia-600"
  },
  delivered: {
    label: "Delivered",
    color: "bg-green-100 text-green-700 border-green-200",
    icon: CheckCircle,
    gradient: "from-green-500 to-emerald-600"
  }
};

const STATUS_STEPS = ['paid', 'preparing', 'shipped', 'delivered'];

export default function OrderTrackingCard({ order, product, currentUser, onUpdate }) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || "");
  const [shippingCarrier, setShippingCarrier] = useState(order.shipping_carrier || "");
  const [estimatedDelivery, setEstimatedDelivery] = useState(order.estimated_delivery_date || "");
  const [deliveryNotes, setDeliveryNotes] = useState(order.delivery_notes || "");
  const [isUploading, setIsUploading] = useState(false);
  
  // Delivery confirmation states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deliveryCode, setDeliveryCode] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);

  // Add new state for QR modal
  const [showQRModal, setShowQRModal] = useState(false);

  const isSeller = currentUser && order.seller_email === currentUser.email; // Changed from product.created_by
  const isBuyer = currentUser && order.buyer_email === currentUser.email; // Changed from order.buyer_email

  const currentStatusIndex = STATUS_STEPS.indexOf(order.status);

  const handleStatusUpdate = async (newStatus) => {
    try {
      const updates = {
        status: newStatus,
        [`${newStatus}_at`]: new Date().toISOString()
      };

      await base44.entities.Order.update(order.id, updates);

      toast({
        title: "Status Updated",
        description: `Order status changed to ${STATUS_CONFIG[newStatus].label}`
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update order status",
        variant: "destructive"
      });
    }
  };

  const handleConfirmDelivery = async () => {
    if (!deliveryCode.trim()) {
      toast({
        title: "Code Required",
        description: "Please enter the delivery code",
        variant: "destructive"
      });
      return;
    }

    // Verify delivery code - FIXED: remove maxLength restriction
    if (deliveryCode.toUpperCase() !== order.delivery_code) {
      toast({
        title: "Invalid Code",
        description: "The delivery code you entered is incorrect",
        variant: "destructive"
      });
      return;
    }

    setIsConfirming(true);
    try {
      // Update order to delivered and mark for escrow release
      await base44.entities.Order.update(order.id, {
        status: 'delivered',
        delivered_at: new Date().toISOString(),
        delivery_confirmed_at: new Date().toISOString(),
        delivery_confirmed_by: currentUser.email,
        escrow_status: 'release_pending'
      });

      // Send notification to seller
      try {
        const users = await base44.entities.User.list();
        const seller = users.find(u => u.email === order.seller_email);
        
        if (seller) {
          await base44.integrations.Core.SendEmail({
            from_name: "TodayNews Marketplace",
            to: order.seller_email,
            subject: `✅ Delivery Confirmed - Order #${order.order_number}`,
            body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #10b981;">✅ Delivery Confirmed!</h2>
                <p>Great news! The buyer has confirmed delivery for order #${order.order_number}.</p>
                <div style="background: #f0fdf4; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <p><strong>Item:</strong> ${order.item_name}</p>
                  <p><strong>Amount:</strong> $${((order.seller_payout_cents || 0) / 100).toFixed(2)}</p>
                </div>
                <p style="color: #059669;">Payment will be released to you shortly.</p>
              </div>
            `
          });

          const notifications = seller.notifications || [];
          notifications.unshift({
            id: Date.now().toString(),
            type: "delivery_confirmed",
            title: "Delivery Confirmed!",
            message: `Order #${order.order_number} delivered. Payment release pending.`,
            link: "/SellerOrderManagement",
            created_at: new Date().toISOString(),
            read: false,
            metadata: { order_id: order.id }
          });

          await base44.entities.User.update(seller.id, {
            notifications: notifications.slice(0, 50)
          });
        }
      } catch (notifError) {
        console.error("Error sending notification:", notifError);
      }

      toast({
        title: "Delivery Confirmed! ✅",
        description: "Payment will be released to the seller"
      });

      setShowConfirmModal(false);
      setDeliveryCode("");
      if (onUpdate) onUpdate();

    } catch (error) {
      console.error("Error confirming delivery:", error);
      toast({
        title: "Error",
        description: "Failed to confirm delivery",
        variant: "destructive"
      });
    }
    setIsConfirming(false);
  };

  const handleSaveTracking = async () => {
    try {
      await base44.entities.Order.update(order.id, {
        tracking_number: trackingNumber,
        shipping_carrier: shippingCarrier,
        estimated_delivery_date: estimatedDelivery,
        delivery_notes: deliveryNotes
      });

      toast({
        title: "Success",
        description: "Tracking information updated"
      });

      setIsEditing(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error updating tracking:", error);
      toast({
        title: "Error",
        description: "Failed to update tracking information",
        variant: "destructive"
      });
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);

      const existingPhotos = order.delivery_photos || [];
      await base44.entities.Order.update(order.id, {
        delivery_photos: [...existingPhotos, ...urls]
      });

      toast({
        title: "Success",
        description: "Delivery photos uploaded"
      });

      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error uploading photos:", error);
      toast({
        title: "Error",
        description: "Failed to upload photos",
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
      <CardHeader className="border-b bg-gradient-to-r from-indigo-50 to-purple-50">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Package className="w-6 h-6 text-indigo-600" />
              Order Tracking
            </CardTitle>
            <p className="text-sm text-slate-600 mt-1">
              Order #{order.order_number || order.id.substring(0, 12)}
            </p>
          </div>
          <Badge className={STATUS_CONFIG[order.status].color}>
            {STATUS_CONFIG[order.status].label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {/* Status Timeline */}
        <div className="relative">
          <div className="absolute top-6 left-0 right-0 h-1 bg-slate-200" />
          <div 
            className="absolute top-6 left-0 h-1 bg-gradient-to-r from-indigo-600 to-purple-600 transition-all duration-500"
            style={{ width: `${(currentStatusIndex / (STATUS_STEPS.length - 1)) * 100}%` }}
          />
          
          <div className="relative grid grid-cols-4 gap-2">
            {STATUS_STEPS.map((status, idx) => {
              const config = STATUS_CONFIG[status];
              const isCompleted = idx <= currentStatusIndex;
              const Icon = config.icon;

              return (
                <div key={status} className="flex flex-col items-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 z-10 ${
                      isCompleted
                        ? `bg-gradient-to-br ${config.gradient} text-white shadow-lg`
                        : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </motion.div>
                  <p className={`text-xs font-semibold text-center ${
                    isCompleted ? 'text-slate-900' : 'text-slate-500'
                  }`}>
                    {config.label}
                  </p>
                  {order[`${status}_at`] && (
                    <p className="text-xs text-slate-500 mt-1">
                      {format(new Date(order[`${status}_at`]), 'MMM d, HH:mm')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* DELIVERY CODE SECTION - Modified */}
        {order.delivery_code && (
          <div className="p-4 bg-amber-50 rounded-xl border-2 border-amber-200 mb-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 mb-2">
                  📦 Delivery Verification Code
                </p>
                <div className="flex items-center gap-3">
                  <code className="text-2xl font-bold text-amber-900 px-4 py-2 bg-white rounded-lg border-2 border-amber-300">
                    {order.delivery_code}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(order.delivery_code);
                      toast({ title: "Copied!", description: "Delivery code copied to clipboard" });
                    }}
                    className="border-amber-300"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                {isSeller && (
                  <p className="text-xs text-amber-700 mt-2">
                    💡 Share this code with your delivery person or show the QR code
                  </p>
                )}
                {isBuyer && !order.delivery_confirmed_at && (
                  <p className="text-xs text-amber-700 mt-2">
                    ⚠️ Verify this code with the delivery person before confirming delivery
                  </p>
                )}
              </div>
              
              {/* QR Code Button */}
              {(isSeller || isBuyer) && (
                <Button
                  onClick={() => setShowQRModal(true)}
                  variant="outline"
                  className="ml-3 border-2 border-amber-300 text-amber-900 hover:bg-amber-100"
                >
                  <QrCode className="w-5 h-5 mr-2" />
                  Show QR
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Confirm Delivery Button for Buyer */}
        {isBuyer && order.status === 'shipped' && order.delivery_code && (
          <div className="p-4 bg-green-50 border-2 border-green-300 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-green-900 mb-1">Received your order?</h4>
                <p className="text-sm text-green-700">
                  Confirm delivery to release payment to seller
                </p>
              </div>
              <Button
                onClick={() => setShowConfirmModal(true)}
                className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirm Delivery
              </Button>
            </div>
          </div>
        )}

        {/* Tracking Information */}
        <div className="grid md:grid-cols-2 gap-4">
          {isEditing && isSeller ? (
            <>
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Tracking Number
                </Label>
                <Input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter tracking number"
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Shipping Carrier
                </Label>
                <Input
                  value={shippingCarrier}
                  onChange={(e) => setShippingCarrier(e.target.value)}
                  placeholder="e.g., Vietnam Post, Giao Hang Nhanh"
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Estimated Delivery
                </Label>
                <Input
                  type="date"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1 block">
                  Delivery Notes
                </Label>
                <Input
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Additional delivery information"
                />
              </div>
            </>
          ) : (
            <>
              {trackingNumber && (
                <div className="p-4 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl">
                  <p className="text-xs text-slate-600 mb-1">Tracking Number</p>
                  <p className="font-bold text-indigo-900">{trackingNumber}</p>
                </div>
              )}
              {shippingCarrier && (
                <div className="p-4 bg-gradient-to-br from-purple-50 to-fuchsia-50 rounded-xl">
                  <p className="text-xs text-slate-600 mb-1">Shipping Carrier</p>
                  <p className="font-bold text-purple-900">{shippingCarrier}</p>
                </div>
              )}
              {estimatedDelivery && (
                <div className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl">
                  <p className="text-xs text-slate-600 mb-1 flex items-center gap-1">
                    {/* Calendar icon removed as it's no longer in imports */}
                    Estimated Delivery
                  </p>
                  <p className="font-bold text-amber-900">
                    {format(new Date(estimatedDelivery), 'PPP')}
                  </p>
                </div>
              )}
              {deliveryNotes && (
                <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl">
                  <p className="text-xs text-slate-600 mb-1">Delivery Notes</p>
                  <p className="text-sm text-emerald-900">{deliveryNotes}</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Delivery Photos */}
        {order.delivery_photos && order.delivery_photos.length > 0 && (
          <div>
            <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4" /> {/* Changed from Camera */}
              Delivery Photos
            </h4>
            <div className="grid grid-cols-3 gap-3">
              {order.delivery_photos.map((photo, idx) => (
                <img
                  key={idx}
                  src={photo}
                  alt={`Delivery proof ${idx + 1}`}
                  className="w-full h-32 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => window.open(photo, '_blank')}
                />
              ))}
            </div>
          </div>
        )}

        {/* Order Details */}
        <div className="p-4 bg-slate-50 rounded-xl space-y-2">
          <h4 className="font-semibold text-slate-900 mb-3">Order Details</h4>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Item</span>
            <span className="font-semibold text-slate-900">{order.item_name}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Quantity</span>
            <span className="font-semibold text-slate-900">{order.quantity || 1}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Total Amount</span>
            <span className="font-bold text-lg text-indigo-600">
              {product.currency_symbol || '$'}{((order.total_amount_cents || 0) / 100).toFixed(2)}
            </span>
          </div>
          {order.shipping_address && (
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs text-slate-600 mb-1 flex items-center gap-1">
                {/* MapPin icon removed as it's no longer in imports */}
                Shipping Address
              </p>
              <p className="text-sm text-slate-700">{order.shipping_address}</p>
            </div>
          )}
        </div>

        {/* Seller Actions */}
        {isSeller && (
          <div className="space-y-3">
            {isEditing ? (
              <div className="flex gap-3">
                <Button onClick={handleSaveTracking} className="flex-1 bg-indigo-600 hover:bg-indigo-700">
                  Save Changes
                </Button>
                <Button onClick={() => setIsEditing(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
              </div>
            ) : (
              <Button onClick={() => setIsEditing(true)} variant="outline" className="w-full">
                Edit Tracking Info
              </Button>
            )}

            {order.status !== 'delivered' && (
              <div className="grid grid-cols-2 gap-3">
                {order.status === 'paid' && (
                  <Button
                    onClick={() => handleStatusUpdate('preparing')}
                    className="bg-amber-600 hover:bg-amber-700"
                  >
                    Mark as Preparing
                  </Button>
                )}
                {order.status === 'preparing' && (
                  <Button
                    onClick={() => handleStatusUpdate('shipped')}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    Mark as Shipped
                  </Button>
                )}
                
                <div className="relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    id="delivery-photo-upload"
                  />
                  <Button
                    onClick={() => document.getElementById('delivery-photo-upload').click()}
                    variant="outline"
                    className="w-full"
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      "Uploading..."
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4 mr-2" /> {/* Changed from Camera */}
                        Add Photos
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Contact Seller Button for Buyer */}
        {isBuyer && (
          <ContactSellerButton
            itemType="product"
            itemId={product.id}
            itemTitle={product.name}
            sellerEmail={product.created_by}
            sellerName={product.created_by}
          />
        )}
      </CardContent>

      {/* NEW: QR Code Modal */}
      {showQRModal && order.delivery_code && (
        <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5" />
                Delivery QR Code
              </DialogTitle>
              <DialogDescription>
                Show this QR code to the buyer for quick verification
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-6">
              <div className="bg-white p-8 rounded-2xl border-4 border-amber-200 flex flex-col items-center">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(order.delivery_code)}`}
                  alt="Delivery QR Code"
                  className="w-64 h-64"
                />
                <div className="mt-4 text-center">
                  <p className="text-xs text-slate-600 mb-1">Verification Code</p>
                  <code className="text-2xl font-bold text-amber-900">
                    {order.delivery_code}
                  </code>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-900">
                  💡 <strong>For Delivery Person:</strong> Show this QR code to the buyer, or they can enter the code manually.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowQRModal(false)}
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  const printWindow = window.open('', '_blank');
                  printWindow.document.write(`
                    <html>
                      <head>
                        <title>Delivery QR Code - Order #${order.order_number || order.id.substring(0, 12)}</title>
                        <style>
                          body { 
                            font-family: Arial, sans-serif; 
                            display: flex; 
                            justify-content: center; 
                            align-items: center; 
                            min-height: 100vh;
                            margin: 0;
                            background: #f8fafc;
                          }
                          .container {
                            text-align: center;
                            background: white;
                            padding: 40px;
                            border-radius: 16px;
                            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                          }
                          h2 { color: #1e293b; margin-bottom: 10px; }
                          .code {
                            font-size: 32px;
                            font-weight: bold;
                            color: #d97706;
                            margin: 20px 0;
                            padding: 15px;
                            background: #fef3c7;
                            border-radius: 8px;
                          }
                          .instructions {
                            color: #64748b;
                            margin-top: 20px;
                            font-size: 14px;
                          }
                          @media print { body { background: white; } }
                        </style>
                      </head>
                      <body>
                        <div class="container">
                          <h2>📦 Delivery Verification</h2>
                          <p>Order #${order.order_number || order.id.substring(0, 12)}</p>
                          <img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(order.delivery_code)}" alt="QR Code" />
                          <div class="code">${order.delivery_code}</div>
                          <p class="instructions">
                            Show this QR code or code to the buyer<br/>
                            Customer: ${order.buyer_name}
                          </p>
                        </div>
                        <script>
                          window.onload = function() {
                            setTimeout(() => window.print(), 500);
                          };
                        </script>
                      </body>
                    </html>
                  `);
                  printWindow.document.close();
                }}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Printer className="w-4 h-4 mr-2" />
                Print QR Code
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delivery Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Delivery</DialogTitle>
            <DialogDescription>
              Enter the delivery code to confirm you received your order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm font-semibold text-blue-900 mb-1">Order #{order.order_number}</p>
              <p className="text-sm text-blue-700">{order.item_name}</p>
            </div>

            <div>
              <Label className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
                {/* Key icon removed as it's no longer in imports */}
                Delivery Code
              </Label>
              <Input
                value={deliveryCode}
                onChange={(e) => setDeliveryCode(e.target.value.toUpperCase())}
                placeholder="Enter delivery code"
                className="text-center text-2xl font-mono tracking-wider uppercase"
              />
              <p className="text-xs text-slate-500 mt-2">
                The delivery code was provided by the seller. You can also scan the QR code.
              </p>
            </div>

            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-green-900 mb-1">What happens next?</p>
                  <p className="text-sm text-green-700">
                    Once you confirm delivery, the payment will be released from escrow to the seller.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowConfirmModal(false);
                setDeliveryCode("");
              }}
              disabled={isConfirming}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelivery}
              disabled={isConfirming || !deliveryCode.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              {isConfirming ? "Confirming..." : "Confirm Delivery"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
