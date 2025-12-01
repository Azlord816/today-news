import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { 
  Package, Truck, CheckCircle, X, Upload, Loader2, 
  MapPin, Phone, Mail, User, Calendar, DollarSign,
  FileText, Camera, Send
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

export default function OrderDetailsModal({ order, isOpen, onClose, onUpdate }) {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState(order?.tracking_number || "");
  const [shippingCarrier, setShippingCarrier] = useState(order?.shipping_carrier || "");
  const [estimatedDelivery, setEstimatedDelivery] = useState(order?.estimated_delivery_date || "");
  const [deliveryNotes, setDeliveryNotes] = useState(order?.delivery_notes || "");
  const [packingPhotos, setPackingPhotos] = useState(order?.packing_photos || []);
  const [deliveryPhotos, setDeliveryPhotos] = useState(order?.delivery_photos || []);

  const handlePhotoUpload = async (files, type) => {
    if (!files || files.length === 0) return;

    setIsUploadingPhotos(true);
    try {
      const uploadPromises = Array.from(files).map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      
      if (type === 'packing') {
        setPackingPhotos([...packingPhotos, ...urls]);
      } else {
        setDeliveryPhotos([...deliveryPhotos, ...urls]);
      }
      
      toast({
        title: "Success",
        description: "Photos uploaded successfully"
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Error",
        description: "Failed to upload photos",
        variant: "destructive"
      });
    }
    setIsUploadingPhotos(false);
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!order) return;
    
    setIsUpdating(true);
    try {
      const updates = {
        status: newStatus,
        [`${newStatus}_at`]: new Date().toISOString()
      };

      // Add tracking info for shipped status
      if (newStatus === 'shipped' && trackingNumber) {
        updates.tracking_number = trackingNumber;
        updates.shipping_carrier = shippingCarrier;
        updates.estimated_delivery_date = estimatedDelivery;
      }

      // Add photos for preparing status
      if (newStatus === 'preparing' && packingPhotos.length > 0) {
        updates.packing_photos = packingPhotos;
      }

      // Add delivery info for delivered status
      if (newStatus === 'delivered') {
        updates.delivery_notes = deliveryNotes;
        if (deliveryPhotos.length > 0) {
          updates.delivery_photos = deliveryPhotos;
        }
      }

      await base44.entities.Order.update(order.id, updates);

      // Send email notification to buyer
      try {
        await base44.integrations.Core.SendEmail({
          to: order.buyer_email,
          subject: `Order #${order.order_number || order.id.substring(0, 12)} - Status Updated`,
          body: `Your order status has been updated to: ${newStatus.toUpperCase()}${
            newStatus === 'shipped' && trackingNumber 
              ? `\n\nTracking Number: ${trackingNumber}\nCarrier: ${shippingCarrier}`
              : ''
          }`
        });
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
      }

      toast({
        title: "Success",
        description: `Order status updated to ${newStatus}`
      });

      // Call onUpdate to refresh parent data
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error("Error updating order:", error);
      toast({
        title: "Error",
        description: "Failed to update order status",
        variant: "destructive"
      });
    }
    setIsUpdating(false);
  };

  const getStatusColor = (status) => {
    const colors = {
      paid: "from-blue-500 to-cyan-600",
      preparing: "from-amber-500 to-orange-600",
      shipped: "from-purple-500 to-pink-600",
      delivered: "from-green-500 to-emerald-600",
      cancelled: "from-red-500 to-rose-600"
    };
    return colors[status] || "from-slate-500 to-slate-600";
  };

  const getNextStatus = (currentStatus) => {
    const flow = {
      paid: 'preparing',
      preparing: 'shipped',
      shipped: 'delivered'
    };
    return flow[currentStatus];
  };

  if (!order) return null;

  const nextStatus = getNextStatus(order.status);
  const canUpdateStatus = nextStatus && !isUpdating;
  const isSeller = order.seller_email === order.created_by; // Simplistic check

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <div className={`w-12 h-12 bg-gradient-to-br ${getStatusColor(order.status)} rounded-xl flex items-center justify-center`}>
              <Package className="w-6 h-6 text-white" />
            </div>
            Order #{order.order_number || order.id.substring(0, 12)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Order Status */}
          <Card className="border-2">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Current Status</p>
                  <Badge className={`text-lg px-4 py-2 bg-gradient-to-r ${getStatusColor(order.status)} text-white`}>
                    {order.status.toUpperCase()}
                  </Badge>
                </div>
                {order.status !== 'delivered' && order.status !== 'cancelled' && (
                  <div className="text-right">
                    <p className="text-sm text-slate-600 mb-2">Update Status</p>
                    {nextStatus && (
                      <Button
                        onClick={() => handleStatusUpdate(nextStatus)}
                        disabled={!canUpdateStatus}
                        className="bg-gradient-to-r from-blue-600 to-purple-600"
                      >
                        {isUpdating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            Mark as {nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Status Timeline */}
              <div className="mt-6 space-y-3">
                {['paid', 'preparing', 'shipped', 'delivered'].map((status, idx) => {
                  const isCompleted = ['paid', 'preparing', 'shipped', 'delivered'].indexOf(order.status) >= idx;
                  const timestamp = order[`${status}_at`];
                  
                  return (
                    <div key={status} className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isCompleted ? 'bg-green-500' : 'bg-slate-200'
                      }`}>
                        {isCompleted && <CheckCircle className="w-5 h-5 text-white" />}
                      </div>
                      <div className="flex-1">
                        <p className={`font-semibold ${isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </p>
                        {timestamp && (
                          <p className="text-xs text-slate-500">
                            {format(new Date(timestamp), 'PPP p')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Order Details */}
          <Card className="border-2">
            <CardContent className="p-6">
              <h3 className="font-bold text-lg mb-4">Order Details</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Item</p>
                  <p className="font-semibold text-slate-900">{order.item_name}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Quantity</p>
                  <p className="font-semibold text-slate-900">{order.quantity || 1}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Total Amount</p>
                  <p className="font-semibold text-blue-600 text-xl">
                    ${(order.total_amount || 0).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Order Date</p>
                  <p className="font-semibold text-slate-900">
                    {format(new Date(order.created_date), 'PPP')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Info */}
          <Card className="border-2">
            <CardContent className="p-6">
              <h3 className="font-bold text-lg mb-4">Customer Information</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-slate-600" />
                  <div>
                    <p className="text-sm text-slate-600">Name</p>
                    <p className="font-semibold">{order.buyer_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-slate-600" />
                  <div>
                    <p className="text-sm text-slate-600">Email</p>
                    <p className="font-semibold">{order.buyer_email}</p>
                  </div>
                </div>
                {order.buyer_phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-slate-600" />
                    <div>
                      <p className="text-sm text-slate-600">Phone</p>
                      <p className="font-semibold">{order.buyer_phone}</p>
                    </div>
                  </div>
                )}
                {order.shipping_address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-slate-600 mt-1" />
                    <div>
                      <p className="text-sm text-slate-600">Shipping Address</p>
                      <p className="font-semibold">{order.shipping_address}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Shipping Info (for preparing/shipped status) */}
          {(order.status === 'preparing' || order.status === 'shipped' || order.status === 'delivered') && (
            <Card className="border-2">
              <CardContent className="p-6">
                <h3 className="font-bold text-lg mb-4">Shipping Information</h3>
                
                {order.status === 'preparing' && (
                  <div className="space-y-4">
                    <div>
                      <Label>Packing Photos (Optional)</Label>
                      <Input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handlePhotoUpload(e.target.files, 'packing')}
                        disabled={isUploadingPhotos}
                        className="mt-2"
                      />
                      {packingPhotos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-3">
                          {packingPhotos.map((photo, idx) => (
                            <img key={idx} src={photo} alt="Packing" className="w-full h-24 object-cover rounded-lg" />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {order.status === 'shipped' && (
                  <div className="space-y-4">
                    <div>
                      <Label>Tracking Number *</Label>
                      <Input
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Enter tracking number"
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label>Shipping Carrier</Label>
                      <Select value={shippingCarrier} onValueChange={setShippingCarrier}>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="Select carrier" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USPS">USPS</SelectItem>
                          <SelectItem value="FedEx">FedEx</SelectItem>
                          <SelectItem value="UPS">UPS</SelectItem>
                          <SelectItem value="DHL">DHL</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Estimated Delivery Date</Label>
                      <Input
                        type="date"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        className="mt-2"
                      />
                    </div>
                  </div>
                )}

                {order.tracking_number && (
                  <div className="mt-4 p-4 bg-purple-50 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-600">Tracking Number</p>
                        <p className="font-mono font-bold text-purple-700">{order.tracking_number}</p>
                      </div>
                      {order.shipping_carrier && (
                        <Badge className="bg-purple-100 text-purple-700">
                          {order.shipping_carrier}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Delivery Confirmation (for delivered status) */}
          {order.status === 'delivered' && (
            <Card className="border-2 border-green-200 bg-green-50">
              <CardContent className="p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  Delivery Confirmed
                </h3>
                
                {order.delivery_notes && (
                  <div className="mb-4">
                    <p className="text-sm text-slate-600 mb-1">Delivery Notes</p>
                    <p className="text-slate-900">{order.delivery_notes}</p>
                  </div>
                )}

                {order.delivery_photos && order.delivery_photos.length > 0 && (
                  <div>
                    <p className="text-sm text-slate-600 mb-2">Delivery Photos</p>
                    <div className="grid grid-cols-3 gap-2">
                      {order.delivery_photos.map((photo, idx) => (
                        <img key={idx} src={photo} alt="Delivery" className="w-full h-24 object-cover rounded-lg" />
                      ))}
                    </div>
                  </div>
                )}

                {order.delivered_at && (
                  <p className="text-xs text-slate-500 mt-4">
                    Delivered on: {format(new Date(order.delivered_at), 'PPP p')}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}