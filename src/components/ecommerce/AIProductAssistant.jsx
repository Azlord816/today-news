
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Loader2, Upload, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast"; // Import useToast

const CATEGORIES = ["electronics", "clothing", "books", "home", "sports", "toys", "food", "health", "beauty", "other"];

const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "VND", symbol: "₫", name: "Vietnamese Dong" },
  { code: "BTC", symbol: "₿", name: "Bitcoin" },
  { code: "ETH", symbol: "Ξ", name: "Ethereum" },
  { code: "EUR", symbol: "€", name: "Euro" }
];

export default function AIProductAssistant({ onAssist }) { // Removed isProcessing from props, as it will be managed locally
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    price: 0,
    currency: "USD",
    stock_quantity: 0,
    status: "draft",
    images: []
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // Added local state for isProcessing
  const { toast } = useToast(); // Initialize toast

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => base44.integrations.Core.UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setFormData({...formData, images: [...formData.images, ...urls]});
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Error",
        description: "Failed to upload images. Please try again.",
        variant: "destructive"
      });
    }
    setIsUploading(false);
  };

  const removeImage = (index) => {
    setFormData({
      ...formData,
      images: formData.images.filter((_, i) => i !== index)
    });
  };

  const handleAssist = async (e) => {
    e.preventDefault(); // Prevent default form submission behavior

    const { name, description: additionalInfo, category, price } = formData;

    if (!name.trim()) {
      toast({
        title: "Product name required",
        description: "Please enter a product name to get AI assistance",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true); // Set local processing state to true
    try {
      const prompt = `You are an e-commerce product description expert. Generate a comprehensive product listing for:

Product Name: ${name}
${category ? `Category: ${category}` : ''}
${price ? `Price: $${price}` : ''}
${additionalInfo ? `Additional Info: ${additionalInfo}` : ''}

Generate the following in proper HTML format for a rich text editor (use <h3>, <p>, <ul>, <li>, <strong>, <em> tags):

1. A compelling product description with proper HTML formatting:
   - Start with an engaging opening paragraph using <p> tags
   - Add a "Key Features" section with <h3>Key Features</h3> and <ul><li> bullets
   - Include a "Specifications" section if applicable using <h3>Specifications</h3>
   - End with a call-to-action paragraph

2. Marketing copy (persuasive, benefit-focused plain text)

3. 5-7 relevant SEO keywords

4. 5-8 key product features (plain text list)

Format the response as JSON with this structure:
{
  "description": "<p>Opening paragraph...</p><h3>Key Features</h3><ul><li>Feature 1</li><li>Feature 2</li></ul>...",
  "marketing_copy": "persuasive text...",
  "seo_keywords": ["keyword1", "keyword2", ...],
  "features": ["feature1", "feature2", ...]
}`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            description: { type: "string" },
            marketing_copy: { type: "string" },
            seo_keywords: {
              type: "array",
              items: { type: "string" }
            },
            features: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      const productData = {
        name: name.trim(),
        description: result.description || "",
        price: price || 0,
        category: category || "other",
        ai_marketing_copy: result.marketing_copy || "",
        ai_seo_keywords: result.seo_keywords || [],
        ai_generated_features: result.features || [],
        status: "draft",
        admin_approved: false,
        images: formData.images // Pass the uploaded images to the parent handler
      };

      onAssist(productData); // Call the parent's assist handler

      toast({
        title: "AI assistance complete! ✨",
        description: "Product details generated successfully with rich formatting"
      });
    } catch (error) {
      console.error("AI assistance error:", error);
      toast({
        title: "Error",
        description: "Failed to generate product details. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false); // Reset processing state in finally block
    }
  };

  const selectedCurrency = CURRENCIES.find(c => c.code === formData.currency);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-rose-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-pink-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              AI Product Assistant
            </h2>
            <p className="text-slate-600">
              Provide basic details and let AI create compelling product listings
            </p>
          </div>

          {isProcessing ? ( // Use local isProcessing state
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-pink-600 animate-spin mb-4" />
              <p className="text-slate-600 font-medium">AI is enhancing your product...</p>
              <p className="text-sm text-slate-500 mt-2">Generating features, marketing copy, and SEO keywords</p>
            </div>
          ) : (
            <form onSubmit={handleAssist} className="space-y-6">
              {/* Image Upload */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-700">
                  Product Images/Videos
                </Label>
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-pink-400 transition-colors">
                  <input
                    type="file"
                    id="image-upload"
                    multiple
                    accept="image/*,video/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <label htmlFor="image-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center">
                        {isUploading ? (
                          <Loader2 className="w-8 h-8 text-pink-600 animate-spin" />
                        ) : (
                          <Upload className="w-8 h-8 text-pink-600" />
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-700">
                        {isUploading ? "Uploading..." : "Click to upload images or videos"}
                      </p>
                      <p className="text-xs text-slate-500">
                        PNG, JPG, GIF, MP4 up to 10MB
                      </p>
                    </div>
                  </label>
                </div>

                {formData.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-4 mt-4">
                    {formData.images.map((url, index) => (
                      <div key={index} className="relative group">
                        {url.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                          <img
                            src={url}
                            alt={`Product ${index + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
                          />
                        ) : url.match(/\.(mp4|webm|ogg)$/i) ? (
                          <video
                            src={url}
                            className="w-full h-24 object-cover rounded-lg"
                            controls={false} // Hide controls for thumbnail view
                            muted // Mute video for autoplay-like behavior
                            loop
                            autoPlay
                          />
                        ) : (
                          <div className="w-full h-24 flex items-center justify-center bg-slate-100 rounded-lg text-slate-500 text-xs">
                            Unsupported file type
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold text-slate-700">
                  Product Name *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Enter product name"
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-semibold text-slate-700">
                  Basic Description *
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Brief description of the product..."
                  className="min-h-24 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category" className="text-sm font-semibold text-slate-700">
                  Category *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({...formData, category: value})}
                  required
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currency" className="text-sm font-semibold text-slate-700">
                    Currency *
                  </Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => setFormData({...formData, currency: value})}
                    required
                  >
                    <SelectTrigger className="h-12 rounded-xl border-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map(curr => (
                        <SelectItem key={curr.code} value={curr.code}>
                          {curr.symbol} {curr.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price" className="text-sm font-semibold text-slate-700">
                    Price ({selectedCurrency.code}) *
                  </Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                    placeholder="0.00"
                    className="h-12 rounded-xl border-2"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stock" className="text-sm font-semibold text-slate-700">
                    Stock Quantity
                  </Label>
                  <Input
                    id="stock"
                    type="number"
                    min="0"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({...formData, stock_quantity: parseInt(e.target.value) || 0})}
                    placeholder="0"
                    className="h-12 rounded-xl border-2"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isProcessing || !formData.name || !formData.description || !formData.category} // Use local isProcessing state for disabled
                className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 rounded-xl shadow-lg"
              >
                {isProcessing ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Sparkles className="w-5 h-5 mr-2" />
                )}
                {isProcessing ? "Enhancing..." : "Enhance with AI"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
