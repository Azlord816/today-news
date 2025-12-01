import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  TrendingUp, DollarSign, Clock, Plus, ArrowRight, CheckCircle, Users,
  AlertTriangle, Package, GraduationCap, Briefcase, Percent
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function SellerProgramCreator() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [myProducts, setMyProducts] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    item_type: "general",
    product_id: "",
    commission_type: "percent",
    commission_rate_percent: 10,
    commission_flat_cents: 0,
    max_commission_cents: 0,
    cookie_window_days: 30,
    auto_approve_affiliates: false,
    requirements: {
      min_audience_size: "",
      experience_level: ""
    },
    tier_structure: [],
    terms: ""
  });

  const [newTier, setNewTier] = useState({
    min_conversions: "",
    rate_percent: "",
    flat_cents: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.user_type !== 'seller' && user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Only sellers can create affiliate programs",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      // Load seller's items
      const [products, courses, jobs] = await Promise.all([
        base44.entities.Product.filter({ created_by: user.email }),
        base44.entities.Course.filter({ created_by: user.email }),
        base44.entities.Job.filter({ created_by: user.email })
      ]);

      setMyProducts(products);
      setMyCourses(courses);
      setMyJobs(jobs);

    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load your items",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const handleAddTier = () => {
    if (!newTier.min_conversions) {
      toast({
        title: "Required",
        description: "Please enter minimum conversions for tier",
        variant: "destructive"
      });
      return;
    }

    if (!newTier.rate_percent && !newTier.flat_cents) {
      toast({
        title: "Required",
        description: "Please enter rate or flat amount",
        variant: "destructive"
      });
      return;
    }

    setFormData({
      ...formData,
      tier_structure: [...formData.tier_structure, {
        min_conversions: parseInt(newTier.min_conversions),
        rate_percent: parseFloat(newTier.rate_percent) || null,
        flat_cents: parseFloat(newTier.flat_cents) * 100 || null
      }]
    });

    setNewTier({ min_conversions: "", rate_percent: "", flat_cents: "" });
  };

  const handleRemoveTier = (index) => {
    setFormData({
      ...formData,
      tier_structure: formData.tier_structure.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Required",
        description: "Please enter a program name",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const programData = {
        seller_email: currentUser.email,
        seller_name: currentUser.full_name || currentUser.email,
        name: formData.name,
        description: formData.description,
        item_type: formData.item_type,
        product_id: formData.product_id || null,
        product_name: formData.product_id 
          ? [...myProducts, ...myCourses, ...myJobs].find(i => i.id === formData.product_id)?.name || formData.product_id
          : null,
        commission_type: formData.commission_type,
        commission_rate_percent: formData.commission_type === "percent" ? parseFloat(formData.commission_rate_percent) : null,
        commission_flat_cents: formData.commission_type === "flat" ? parseFloat(formData.commission_flat_cents) * 100 : null,
        max_commission_cents: formData.max_commission_cents ? parseFloat(formData.max_commission_cents) * 100 : null,
        cookie_window_days: parseInt(formData.cookie_window_days),
        tier_structure: formData.commission_type === "tiered" ? formData.tier_structure : [],
        auto_approve_affiliates: formData.auto_approve_affiliates,
        requirements: {
          min_audience_size: formData.requirements.min_audience_size ? parseInt(formData.requirements.min_audience_size) : null,
          experience_level: formData.requirements.experience_level || null
        },
        terms: formData.terms,
        status: "pending_admin",
        active_affiliates_count: 0,
        total_clicks: 0,
        total_conversions: 0,
        total_revenue_cents: 0,
        total_commissions_cents: 0
      };

      await base44.entities.AffiliateProgram.create(programData);

      toast({
        title: "Program Created! 🎉",
        description: "Your affiliate program is pending admin approval"
      });

      navigate(createPageUrl("SellerAffiliateManagement"));

    } catch (error) {
      console.error("Error creating program:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create program",
        variant: "destructive"
      });
    }
    setIsSubmitting(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  const allItems = [
    ...myProducts.map(p => ({ ...p, type: 'product', icon: Package })),
    ...myCourses.map(c => ({ ...c, type: 'course', icon: GraduationCap })),
    ...myJobs.map(j => ({ ...j, type: 'job', icon: Briefcase }))
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent mb-3">
            Create Affiliate Program
          </h1>
          <p className="text-lg text-slate-600">
            Let affiliates promote your products and earn commissions
          </p>
        </motion.div>

        {/* Benefits */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {[
            { icon: Users, label: "Expand Reach", desc: "Leverage affiliate networks" },
            { icon: TrendingUp, label: "Boost Sales", desc: "Only pay for results" },
            { icon: DollarSign, label: "Flexible Rates", desc: "Set your commission" }
          ].map((benefit, idx) => (
            <Card key={idx} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
              <CardContent className="p-4 text-center">
                <benefit.icon className="w-10 h-10 text-purple-600 mx-auto mb-2" />
                <h3 className="font-bold text-sm mb-1">{benefit.label}</h3>
                <p className="text-xs text-slate-600">{benefit.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-4 mb-8">
          {[1, 2, 3].map(num => (
            <div key={num} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                step >= num 
                  ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white' 
                  : 'bg-slate-200 text-slate-500'
              }`}>
                {step > num ? <CheckCircle className="w-6 h-6" /> : num}
              </div>
              {num < 3 && (
                <div className={`w-16 h-1 mx-2 transition-all ${
                  step > num ? 'bg-purple-600' : 'bg-slate-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-2xl">
              {step === 1 && "Step 1: Basic Information"}
              {step === 2 && "Step 2: Commission Structure"}
              {step === 3 && "Step 3: Requirements & Terms"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div>
                  <Label>Program Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g., Premium Product Affiliate Program"
                    className="mt-2"
                    required
                  />
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Describe what affiliates will be promoting and why they should join..."
                    className="mt-2"
                    rows={4}
                  />
                </div>

                <div>
                  <Label>What Type? *</Label>
                  <Select 
                    value={formData.item_type} 
                    onValueChange={(val) => setFormData({...formData, item_type: val, product_id: ""})}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General (All your items)</SelectItem>
                      <SelectItem value="product">Specific Product</SelectItem>
                      <SelectItem value="course">Specific Course</SelectItem>
                      <SelectItem value="job">Specific Job</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.item_type !== "general" && (
                  <div>
                    <Label>Select Item *</Label>
                    <Select value={formData.product_id} onValueChange={(val) => setFormData({...formData, product_id: val})}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Choose an item..." />
                      </SelectTrigger>
                      <SelectContent>
                        {allItems
                          .filter(item => item.type === formData.item_type)
                          .map(item => (
                            <SelectItem key={item.id} value={item.id}>
                              <div className="flex items-center gap-2">
                                <item.icon className="w-4 h-4" />
                                {item.name || item.title}
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label>Cookie Window (Days)</Label>
                  <Input
                    type="number"
                    value={formData.cookie_window_days}
                    onChange={(e) => setFormData({...formData, cookie_window_days: e.target.value})}
                    className="mt-2"
                  />
                  <p className="text-xs text-slate-500 mt-1">How long after a click should sales be attributed? (Default: 30 days)</p>
                </div>

                <Button
                  onClick={() => setStep(2)}
                  className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-600 text-lg font-semibold"
                >
                  Continue to Commission
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </motion.div>
            )}

            {/* Step 2: Commission */}
            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div>
                  <Label>Commission Type *</Label>
                  <Select 
                    value={formData.commission_type} 
                    onValueChange={(val) => setFormData({...formData, commission_type: val})}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Percentage (%)</SelectItem>
                      <SelectItem value="flat">Flat Amount ($)</SelectItem>
                      <SelectItem value="tiered">Tiered (Performance-based)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.commission_type === "percent" && (
                  <div>
                    <Label>Commission Rate (%) *</Label>
                    <div className="flex items-center gap-3 mt-2">
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.commission_rate_percent}
                        onChange={(e) => setFormData({...formData, commission_rate_percent: e.target.value})}
                        className="flex-1"
                      />
                      <Percent className="w-5 h-5 text-slate-400" />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Affiliates earn this % of each sale</p>
                  </div>
                )}

                {formData.commission_type === "flat" && (
                  <div>
                    <Label>Flat Commission ($) *</Label>
                    <div className="flex items-center gap-3 mt-2">
                      <DollarSign className="w-5 h-5 text-slate-400" />
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.commission_flat_cents}
                        onChange={(e) => setFormData({...formData, commission_flat_cents: e.target.value})}
                        className="flex-1"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Fixed amount per sale</p>
                  </div>
                )}

                {formData.commission_type === "tiered" && (
                  <div>
                    <Label>Tier Structure</Label>
                    <p className="text-xs text-slate-500 mb-3">Reward top performers with higher rates</p>
                    
                    <div className="space-y-3 mb-4">
                      {formData.tier_structure.map((tier, idx) => (
                        <div key={idx} className="flex items-center gap-3 p-3 bg-indigo-50 rounded-lg">
                          <div className="flex-1">
                            <p className="font-semibold text-indigo-900">
                              {tier.min_conversions}+ conversions: {tier.rate_percent ? `${tier.rate_percent}%` : `$${(tier.flat_cents / 100).toFixed(2)}`}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveTier(idx)}
                            className="text-red-600"
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <Input
                        type="number"
                        placeholder="Min conversions"
                        value={newTier.min_conversions}
                        onChange={(e) => setNewTier({...newTier, min_conversions: e.target.value})}
                      />
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="Rate %"
                        value={newTier.rate_percent}
                        onChange={(e) => setNewTier({...newTier, rate_percent: e.target.value})}
                      />
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Or Flat $"
                        value={newTier.flat_cents}
                        onChange={(e) => setNewTier({...newTier, flat_cents: e.target.value})}
                      />
                    </div>
                    <Button
                      onClick={handleAddTier}
                      variant="outline"
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Tier
                    </Button>
                  </div>
                )}

                <div>
                  <Label>Maximum Commission Cap ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.max_commission_cents}
                    onChange={(e) => setFormData({...formData, max_commission_cents: e.target.value})}
                    placeholder="Leave empty for no cap"
                    className="mt-2"
                  />
                  <p className="text-xs text-slate-500 mt-1">Optional limit on commission per sale</p>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep(1)}
                    variant="outline"
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setStep(3)}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
                  >
                    Continue
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Requirements */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-blue-900">Auto-Approve Affiliates</p>
                    <p className="text-xs text-blue-700">Automatically approve applications without review</p>
                  </div>
                  <Switch
                    checked={formData.auto_approve_affiliates}
                    onCheckedChange={(checked) => setFormData({...formData, auto_approve_affiliates: checked})}
                  />
                </div>

                <div>
                  <Label>Minimum Audience Size</Label>
                  <Input
                    type="number"
                    value={formData.requirements.min_audience_size}
                    onChange={(e) => setFormData({
                      ...formData,
                      requirements: {...formData.requirements, min_audience_size: e.target.value}
                    })}
                    placeholder="e.g., 1000"
                    className="mt-2"
                  />
                  <p className="text-xs text-slate-500 mt-1">Minimum followers/subscribers required</p>
                </div>

                <div>
                  <Label>Experience Level Required</Label>
                  <Select 
                    value={formData.requirements.experience_level} 
                    onValueChange={(val) => setFormData({
                      ...formData,
                      requirements: {...formData.requirements, experience_level: val}
                    })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Select level..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No requirement</SelectItem>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Program Terms & Conditions</Label>
                  <Textarea
                    value={formData.terms}
                    onChange={(e) => setFormData({...formData, terms: e.target.value})}
                    placeholder="Any specific rules, restrictions, or guidelines for affiliates..."
                    className="mt-2"
                    rows={4}
                  />
                </div>

                <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-lg">
                  <div className="flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-900 mb-1">Admin Approval Required</p>
                      <p className="text-xs text-amber-800">
                        Your program will be reviewed by an admin before going live. This ensures quality and prevents fraud.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep(2)}
                    variant="outline"
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex-1 h-14 bg-gradient-to-r from-purple-600 to-pink-600 text-lg font-semibold"
                  >
                    {isSubmitting ? "Creating..." : "Create Program"}
                    <CheckCircle className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}