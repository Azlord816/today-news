import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wallet, Clock, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";

export default function EscrowMonitor({ orders, onRefresh }) {
  const { toast } = useToast();
  const [isReleasing, setIsReleasing] = useState(false);

  const handleManualRelease = async () => {
    setIsReleasing(true);
    toast({ title: "Processing...", description: "Checking for orders ready to release." });

    try {
      const now = new Date();
      const ordersToRelease = orders.filter(o => 
        o.escrow_status === 'release_pending' || 
        (o.escrow_status === 'held' && o.auto_release_at && new Date(o.auto_release_at) <= now)
      );

      if (ordersToRelease.length === 0) {
        toast({ title: "No Orders to Release", description: "No orders are currently eligible for release." });
        setIsReleasing(false);
        return;
      }

      const promises = ordersToRelease.map(order => 
        base44.entities.Order.update(order.id, {
          escrow_status: 'released',
          status: 'completed',
          released_at: now.toISOString()
        })
      );

      await Promise.all(promises);

      toast({
        title: "Escrow Processed",
        description: `${ordersToRelease.length} order(s) have been released.`
      });

      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error("Error releasing escrow:", error);
      toast({
        title: "Error Releasing Escrow",
        description: error.message,
        variant: "destructive"
      });
    }

    setIsReleasing(false);
  };

  const pendingReleases = orders.filter(o => 
    o.escrow_status === 'release_pending' || 
    (o.escrow_status === 'held' && o.auto_release_at && new Date(o.auto_release_at) <= new Date())
  );

  const heldEscrow = orders.filter(o => o.escrow_status === 'held');
  
  // Calculate escrow totals per currency
  const escrowedOrders = orders.filter(o => o.escrow_status === 'held' || o.escrow_status === 'release_pending');
  const escrowByCurrency = {};
  escrowedOrders.forEach(o => {
    const curr = o.currency || 'USD';
    if (!escrowByCurrency[curr]) escrowByCurrency[curr] = 0;
    escrowByCurrency[curr] += (o.escrow_amount_cents || 0);
  });

  if (pendingReleases.length === 0 && heldEscrow.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <Card className="border-0 shadow-2xl bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl">Escrow Monitor</CardTitle>
                <p className="text-sm text-slate-600">Track funds held in escrow</p>
              </div>
            </div>
            <Button onClick={handleManualRelease} disabled={isReleasing} size="sm">
              <RefreshCw className={`w-4 h-4 mr-2 ${isReleasing ? 'animate-spin' : ''}`} />
              {isReleasing ? 'Processing...' : 'Trigger Auto-Release'}
            </Button>
            <div className="text-right">
              <div className="space-y-1">
                {Object.entries(escrowByCurrency).length > 0 ? (
                  Object.entries(escrowByCurrency).map(([curr, cents]) => (
                    <p key={curr} className="text-2xl font-bold text-amber-600">{formatPriceCents(cents, { currency: curr })}</p>
                  ))
                ) : (
                  <p className="text-3xl font-bold text-amber-600">$0.00</p>
                )}
              </div>
              <p className="text-xs text-slate-600">Total Escrowed</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Pending Releases */}
          {pendingReleases.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-slate-900">
                  {pendingReleases.length} Order{pendingReleases.length !== 1 ? 's' : ''} Ready for Release
                </h3>
              </div>
              <div className="space-y-3">
                {pendingReleases.slice(0, 5).map(order => (
                  <div key={order.id} className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-amber-200">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{order.item_name}</p>
                      <p className="text-sm text-slate-600">
                        Order #{order.order_number} • {order.buyer_name}
                      </p>
                      {order.release_type === 'milestone_based' && (
                        <Badge className="mt-2 bg-purple-100 text-purple-700">Milestone-based</Badge>
                      )}
                      {order.delivery_confirmed_at && (
                        <Badge className="mt-2 bg-green-100 text-green-700">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Delivery Confirmed
                        </Badge>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-xl font-bold text-green-600">
                        {formatPriceCents(order.seller_payout_cents || 0, { currency: order.currency })}
                      </p>
                      {order.auto_release_at && (
                        <p className="text-xs text-slate-600">
                          Auto-release: {format(new Date(order.auto_release_at), 'MMM d')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Held in Escrow */}
          {heldEscrow.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900">
                  {heldEscrow.length} Order{heldEscrow.length !== 1 ? 's' : ''} in Escrow
                </h3>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                {heldEscrow.slice(0, 4).map(order => {
                  const daysUntilRelease = order.auto_release_at 
                    ? differenceInDays(new Date(order.auto_release_at), new Date())
                    : null;
                  
                  return (
                    <div key={order.id} className="p-3 bg-white rounded-lg border">
                      <p className="font-semibold text-sm text-slate-900 mb-1">{order.item_name}</p>
                      <p className="text-xs text-slate-600 mb-2">#{order.order_number}</p>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">{order.status}</Badge>
                        {daysUntilRelease !== null && (
                          <p className="text-xs text-slate-600">
                            {daysUntilRelease > 0 ? `${daysUntilRelease}d left` : 'Ready'}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}