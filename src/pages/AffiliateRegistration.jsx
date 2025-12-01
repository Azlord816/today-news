import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { TrendingUp, DollarSign, Users, Globe, ArrowRight, CheckCircle, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useToast } from "@/components/ui/use-toast";

export default function AffiliateRegistration() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    display_name: "",
    bio: "",
    website: "",
    social_media: {
      instagram: "",
      youtube: "",
      tiktok: "",
      twitter: "",
      facebook: "",
      linkedin: ""
    },
    audience_size: "",
    niche: [],
    payout_method: "paypal",
    paypal_email: "",
    bank_account_holder: "",
    bank_name: "",
    bank_account_number: "",
    bank_routing_number: "",
    minimum_payout: 50
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      // Check if already registered
      const existingAccounts = await base44.entities.AffiliateAccount.filter({ user_email: user.email });
      
      if (existingAccounts.length > 0) {
        toast({
          title: "Already Registered",
          description: "You're already registered as an affiliate"
        });
        navigate(createPageUrl("AffiliateDashboard"));
        return;
      }

      // Pre-fill with user data
      setFormData(prev => ({
        ...prev,
        display_name: user.full_name || "",
        paypal_email: user.email
      }));

    } catch (error) {
      console.error("Error loading user:", error);
      toast({
        title: "Error",
        description: "Please log in to continue",
        variant: "destructive"
      });
      await base44.auth.redirectToLogin(window.location.href);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const registrationData = {
        user_email: currentUser.email,
        user_name: currentUser.full_name,
        display_name: formData.display_name,
        bio: formData.bio,
        website: formData.website,
        social_media: formData.social_media,
        audience_size: parseInt(formData.audience_size) || 0,
        niche: formData.niche,
        status: "pending",
        payout_prefs: {
          method: formData.payout_method,
          paypal_email: formData.paypal_email,
          bank_account_holder: formData.bank_account_holder,
          bank_name: formData.bank_name,
          bank_account_number: formData.bank_account_number,
          bank_routing_number: formData.bank_routing_number,
          minimum_payout: formData.minimum_payout,
          currency: "USD"
        }
      };

      await base44.entities.AffiliateAccount.create(registrationData);

      toast({
        title: "Success! 🎉",
        description: "Your affiliate account has been created. Pending admin approval."
      });

      navigate(createPageUrl("AffiliateDashboard"));

    } catch (error) {
      console.error("Error registering:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to register. Please try again.",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  const toggleNiche = (niche) => {
    setFormData(prev => ({
      ...prev,
      niche: prev.niche.includes(niche)
        ? prev.niche.filter(n => n !== niche)
        : [...prev.niche, niche]
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const nicheOptions = [
    "Technology", "Fashion", "Beauty", "Health & Fitness", 
    "Food & Cooking", "Travel", "Finance", "Business",
    "Education", "Gaming", "Lifestyle", "DIY & Crafts"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-3">
            Become an Affiliate Partner
          </h1>
          <p className="text-lg text-slate-600">
            Join our affiliate program and start earning commissions today
          </p>
        </motion.div>

        {/* Benefits Section */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6 text-center">
              <DollarSign className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-2">High Commissions</h3>
              <p className="text-sm text-slate-600">Earn 5-20% commission on every sale you refer</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 text-blue-600 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-2">Cookie Tracking</h3>
              <p className="text-sm text-slate-600">30-day cookie window for maximum conversions</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6 text-center">
              <Globe className="w-12 h-12 text-purple-600 mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-2">Real-Time Analytics</h3>
              <p className="text-sm text-slate-600">Track your clicks, conversions, and earnings live</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-4 mb-8">
          {[1, 2, 3].map(num => (
            <div key={num} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                step >= num 
                  ? 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white' 
                  : 'bg-slate-200 text-slate-500'
              }`}>
                {step > num ? <CheckCircle className="w-6 h-6" /> : num}
              </div>
              {num < 3 && (
                <div className={`w-16 h-1 mx-2 transition-all ${
                  step > num ? 'bg-emerald-600' : 'bg-slate-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-2xl">
              {step === 1 && "Step 1: Basic Information"}
              {step === 2 && "Step 2: Audience & Niche"}
              {step === 3 && "Step 3: Payment Details"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Basic Info */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4"
                >
                  <div>
                    <Label>Display Name *</Label>
                    <Input
                      value={formData.display_name}
                      onChange={(e) => setFormData({...formData, display_name: e.target.value})}
                      placeholder="How you want to be known"
                      className="mt-2"
                      required
                    />
                  </div>

                  <div>
                    <Label>Bio / About You *</Label>
                    <Textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({...formData, bio: e.target.value})}
                      placeholder="Tell us about yourself and your audience..."
                      className="mt-2"
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <Label>Website / Blog (Optional)</Label>
                    <Input
                      type="url"
                      value={formData.website}
                      onChange={(e) => setFormData({...formData, website: e.target.value})}
                      placeholder="https://yoursite.com"
                      className="mt-2"
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={() => setStep(2)}
                    className="w-full h-14 bg-gradient-to-r from-emerald-600 to-teal-600 text-lg font-semibold"
                  >
                    Continue
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </motion.div>
              )}

              {/* Step 2: Audience & Niche */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div>
                    <Label>Your Niches *</Label>
                    <p className="text-xs text-slate-600 mb-3">Select all that apply</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {nicheOptions.map(niche => (
                        <div
                          key={niche}
                          onClick={() => toggleNiche(niche)}
                          className={`p-3 border-2 rounded-xl cursor-pointer transition-all text-center ${
                            formData.niche.includes(niche)
                              ? 'border-emerald-500 bg-emerald-50'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span className="font-medium text-sm">{niche}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Total Audience Size</Label>
                    <Input
                      type="number"
                      value={formData.audience_size}
                      onChange={(e) => setFormData({...formData, audience_size: e.target.value})}
                      placeholder="e.g., 10000"
                      className="mt-2"
                    />
                    <p className="text-xs text-slate-500 mt-1">Combined followers across all platforms</p>
                  </div>

                  <div>
                    <Label>Social Media (Optional)</Label>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      <Input
                        placeholder="Instagram @username"
                        value={formData.social_media.instagram}
                        onChange={(e) => setFormData({...formData, social_media: {...formData.social_media, instagram: e.target.value}})}
                      />
                      <Input
                        placeholder="YouTube channel"
                        value={formData.social_media.youtube}
                        onChange={(e) => setFormData({...formData, social_media: {...formData.social_media, youtube: e.target.value}})}
                      />
                      <Input
                        placeholder="TikTok @username"
                        value={formData.social_media.tiktok}
                        onChange={(e) => setFormData({...formData, social_media: {...formData.social_media, tiktok: e.target.value}})}
                      />
                      <Input
                        placeholder="Twitter @handle"
                        value={formData.social_media.twitter}
                        onChange={(e) => setFormData({...formData, social_media: {...formData.social_media, twitter: e.target.value}})}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={() => setStep(1)}
                      variant="outline"
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setStep(3)}
                      className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600"
                    >
                      Continue
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Payment Details */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div>
                    <Label>Preferred Payout Method *</Label>
                    <Select value={formData.payout_method} onValueChange={(val) => setFormData({...formData, payout_method: val})}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="paypal">PayPal</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="stripe">Stripe</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.payout_method === "paypal" && (
                    <div>
                      <Label>PayPal Email *</Label>
                      <Input
                        type="email"
                        value={formData.paypal_email}
                        onChange={(e) => setFormData({...formData, paypal_email: e.target.value})}
                        placeholder="your@paypal.com"
                        className="mt-2"
                        required
                      />
                    </div>
                  )}

                  {formData.payout_method === "bank_transfer" && (
                    <div className="space-y-4">
                      <Input
                        placeholder="Account Holder Name *"
                        value={formData.bank_account_holder}
                        onChange={(e) => setFormData({...formData, bank_account_holder: e.target.value})}
                        required
                      />
                      <Input
                        placeholder="Bank Name *"
                        value={formData.bank_name}
                        onChange={(e) => setFormData({...formData, bank_name: e.target.value})}
                        required
                      />
                      <Input
                        placeholder="Account Number *"
                        value={formData.bank_account_number}
                        onChange={(e) => setFormData({...formData, bank_account_number: e.target.value})}
                        required
                      />
                      <Input
                        placeholder="Routing Number"
                        value={formData.bank_routing_number}
                        onChange={(e) => setFormData({...formData, bank_routing_number: e.target.value})}
                      />
                    </div>
                  )}

                  <div>
                    <Label>Minimum Payout Amount</Label>
                    <Input
                      type="number"
                      value={formData.minimum_payout}
                      onChange={(e) => setFormData({...formData, minimum_payout: parseInt(e.target.value)})}
                      className="mt-2"
                    />
                    <p className="text-xs text-slate-500 mt-1">You'll receive payouts when your balance reaches this amount</p>
                  </div>

                  <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>📋 Next Steps:</strong> After registration, your account will be reviewed by our admin team. 
                      You'll receive an email once approved and can start applying to affiliate programs!
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={() => setStep(2)}
                      variant="outline"
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 h-14 bg-gradient-to-r from-emerald-600 to-teal-600 text-lg font-semibold"
                    >
                      {isSubmitting ? "Submitting..." : "Complete Registration"}
                      <CheckCircle className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}