
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Sparkles, ArrowLeft, AlertCircle, Wand2, FileEdit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import ProductForm from "../components/ecommerce/ProductForm";
import AIProductAssistant from "../components/ecommerce/AIProductAssistant";

export default function AddProduct() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAccess, setIsCheckingAccess] = useState(true);
  const [productData, setProductData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkSellerAccess();
  }, []);

  const checkSellerAccess = async () => {
    setIsCheckingAccess(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role === 'admin' || (user.user_type === 'seller' && user.seller_approved)) {
        setIsCheckingAccess(false);
        return;
      }

      alert("You need to be an approved seller to create products.");
      navigate(createPageUrl("EcommerceHub"));
    } catch (error) {
      alert("Please log in to create products.");
      navigate(createPageUrl("EcommerceHub"));
    }
  };

  const handleAIAssist = async (aiGeneratedData) => {
    // Simply set the AI-generated data - no additional processing needed
    // The AIProductAssistant already handles all the AI generation
    setProductData(aiGeneratedData);
  };

  const handleSubmit = async (finalData) => {
    setIsSubmitting(true);
    try {
      await base44.entities.Product.create({
        ...finalData,
        status: 'draft',
        admin_approved: false,
        affiliate_enabled: false,
        affiliate_approved: false,
        affiliate_program_ids: [],
        affiliate_commission_rate: null,
        rating: 0,
        reviews: [],
        reviews_count: 0,
        view_count: 0,
        likes_count: 0,
        liked_by: [],
        shares_count: 0,
        orders: []
      });

      alert("Product created successfully!");
      navigate(createPageUrl("EcommerceHub"));
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product. Please try again.");
    }
    setIsSubmitting(false);
  };

  if (isCheckingAccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 p-4 md:p-8 flex items-center justify-center">
        <p className="text-slate-600">Checking access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("EcommerceHub"))}
            className="mb-4 rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
                Add New Product
              </h1>
              <p className="text-slate-600 mt-1">Create manually or use AI assistance</p>
            </div>
          </div>
        </motion.div>

        {currentUser && currentUser.user_type === 'seller' && !currentUser.seller_approved && (
          <Alert className="mb-6 border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              Your seller account is pending approval. Products will be saved as drafts until approved.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="ai" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Wand2 className="w-4 h-4" />
              AI Assistant
            </TabsTrigger>
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <FileEdit className="w-4 h-4" />
              Manual Entry
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai">
            {!productData ? (
              <AIProductAssistant onAssist={handleAIAssist} />
            ) : (
              <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-2xl">Review & Finalize</CardTitle>
                </CardHeader>
                <CardContent>
                  <ProductForm initialData={productData} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="manual">
            <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Product Details</CardTitle>
              </CardHeader>
              <CardContent>
                <ProductForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
