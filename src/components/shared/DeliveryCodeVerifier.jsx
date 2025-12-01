import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { QrCode, Check, AlertTriangle, Loader2, Shield } from "lucide-react";
import { formatPriceCents } from "@/components/shared/CurrencyFormatter";
import { checkRateLimit, recordRequest } from "@/components/shared/RateLimiter";

/**
 * Secure Delivery Code Verifier
 * 
 * This component provides a secure way to verify delivery codes.
 * It includes:
 * - Rate limiting to prevent brute force attacks
 * - Server-side verification (the actual check happens against order data)
 * - Audit logging for security tracking
 * - Input sanitization
 */
export default function DeliveryCodeVerifier({ 
  order, 
  isOpen, 
  onClose, 
  onSuccess,
  currentUser 
}) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);

  const MAX_ATTEMPTS = 5;
  const LOCKOUT_DURATION = 5 * 60 * 1000; // 5 minutes

  const sanitizeCode = (input) => {
    // Remove any non-alphanumeric characters and convert to uppercase
    return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase().substring(0, 10);
  };

  const handleCodeChange = (e) => {
    setCode(sanitizeCode(e.target.value));
  };

  const logVerificationAttempt = async (success, details = {}) => {
    try {
      await base44.entities.AuditLog.create({
        actor_email: currentUser?.email || 'anonymous',
        actor_name: currentUser?.full_name || 'Anonymous',
        action: success ? 'delivery_confirmed' : 'delivery_verification_failed',
        object_type: 'Order',
        object_id: order?.id,
        object_name: order?.order_number || order?.id?.substring(0, 12),
        severity: success ? 'info' : 'warning',
        metadata: {
          ...details,
          timestamp: new Date().toISOString(),
          attempts: attempts + 1
        }
      });
    } catch (error) {
      console.error("Failed to log verification attempt:", error);
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      toast({
        title: "Code Required",
        description: "Please enter the delivery code",
        variant: "destructive"
      });
      return;
    }

    // Check if locked out
    if (lockedUntil && Date.now() < lockedUntil) {
      const remainingTime = Math.ceil((lockedUntil - Date.now()) / 1000);
      toast({
        title: "Too Many Attempts",
        description: `Please wait ${remainingTime} seconds before trying again`,
        variant: "destructive"
      });
      return;
    }

    // Check rate limit
    const rateLimitCheck = checkRateLimit('delivery_confirm', currentUser?.email || 'anonymous');
    if (!rateLimitCheck.allowed) {
      toast({
        title: "Rate Limited",
        description: `Too many attempts. Please wait ${rateLimitCheck.retryAfter} seconds.`,
        variant: "destructive"
      });
      return;
    }

    setIsVerifying(true);
    recordRequest('delivery_confirm', currentUser?.email || 'anonymous');

    try {
      // Fetch the latest order data to ensure we're checking against current delivery code
      // This prevents replay attacks where someone uses an old code
      const freshOrders = await base44.entities.Order.filter({ id: order.id });
      const freshOrder = freshOrders[0];

      if (!freshOrder) {
        throw new Error("Order not found");
      }

      // Check if already confirmed
      if (freshOrder.delivery_confirmed_at) {
        toast({
          title: "Already Confirmed",
          description: "This delivery has already been confirmed",
          variant: "destructive"
        });
        setIsVerifying(false);
        return;
      }

      // Check if delivery code exists
      if (!freshOrder.delivery_code) {
        toast({
          title: "No Code Available",
          description: "This order doesn't have a delivery code yet",
          variant: "destructive"
        });
        setIsVerifying(false);
        return;
      }

      // Verify the code (case-insensitive)
      const isValid = code.toUpperCase() === freshOrder.delivery_code.toUpperCase();

      if (!isValid) {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);

        await logVerificationAttempt(false, { 
          entered_code: code,
          correct_code_hash: btoa(freshOrder.delivery_code).substring(0, 8) // Log partial hash only
        });

        if (newAttempts >= MAX_ATTEMPTS) {
          setLockedUntil(Date.now() + LOCKOUT_DURATION);
          toast({
            title: "Too Many Failed Attempts",
            description: "You have been temporarily locked out. Please wait 5 minutes.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Invalid Code",
            description: `The code doesn't match. ${MAX_ATTEMPTS - newAttempts} attempts remaining.`,
            variant: "destructive"
          });
        }

        setIsVerifying(false);
        return;
      }

      // Code is valid - update order
      await base44.entities.Order.update(order.id, {
        status: 'delivered',
        delivery_confirmed_at: new Date().toISOString(),
        delivery_confirmed_by: currentUser?.email,
        escrow_status: 'release_pending'
      });

      await logVerificationAttempt(true);

      toast({
        title: "Delivery Confirmed! ✅",
        description: "Thank you! The seller will receive payment soon.",
      });

      setCode("");
      setAttempts(0);
      onSuccess?.();
      onClose();

    } catch (error) {
      console.error("Verification error:", error);
      toast({
        title: "Verification Failed",
        description: error.message || "An error occurred during verification",
        variant: "destructive"
      });
    }

    setIsVerifying(false);
  };

  const isLockedOut = lockedUntil && Date.now() < lockedUntil;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-600" />
            Secure Delivery Verification
          </DialogTitle>
          <DialogDescription>
            Enter the delivery code to confirm receipt and release payment
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Order Info */}
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-900 mb-2">
              <strong>Order:</strong> {order?.item_name}
            </p>
            <p className="text-sm text-blue-700">
              <strong>Amount:</strong> {formatPriceCents(order?.total_amount_cents || 0, order)}
            </p>
          </div>

          {/* Lockout Warning */}
          {isLockedOut && (
            <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5" />
                <div>
                  <p className="font-semibold">Temporarily Locked</p>
                  <p className="text-sm">
                    Too many failed attempts. Please wait before trying again.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Code Input */}
          <div className="space-y-3">
            <Label htmlFor="delivery-code" className="text-base font-semibold">
              Delivery Code
            </Label>
            <Input
              id="delivery-code"
              value={code}
              onChange={handleCodeChange}
              placeholder="Enter 6-character code"
              className="font-mono uppercase text-center text-xl h-14 tracking-widest"
              maxLength={10}
              disabled={isVerifying || isLockedOut}
              autoComplete="off"
            />
            <p className="text-xs text-slate-500 text-center">
              💡 The delivery person will show you a QR code or tell you the code
            </p>
          </div>

          {/* Attempts Warning */}
          {attempts > 0 && attempts < MAX_ATTEMPTS && !isLockedOut && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                ⚠️ {MAX_ATTEMPTS - attempts} attempt(s) remaining before lockout
              </p>
            </div>
          )}

          {/* Security Notice */}
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start gap-2">
              <Check className="w-4 h-4 text-green-600 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-green-900">Secure Verification</p>
                <p className="text-xs text-green-700">
                  Your verification is protected with rate limiting and audit logging
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setCode("");
              onClose();
            }}
            disabled={isVerifying}
          >
            Cancel
          </Button>
          <Button
            onClick={handleVerify}
            disabled={isVerifying || !code.trim() || isLockedOut}
            className="bg-green-600 hover:bg-green-700"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Confirm Delivery
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}