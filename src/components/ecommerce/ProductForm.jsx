
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
// Removed Textarea as description now uses ReactQuill and no other usage is apparent
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";
import { Upload, X, Loader2, Save, Sparkles } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const CATEGORIES = ["electronics", "clothing", "books", "home", "sports", "toys", "food", "health", "beauty", "other"];
const LOCATIONS = ["Hanoi", "Ho Chi Minh City", "Da Nang", "Hai Phong", "Can Tho", "Bien Hoa", "Hue", "Nha Trang", "Buon Ma Thuot", "Quy Nhon"];
const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "VND", symbol: "₫", name: "Vietnamese Dong" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "BTC", symbol: "₿", name: "Bitcoin" },
  { code: "ETH", symbol: "Ξ", name: "Ethereum" }
];

const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
    [{ 'indent': '-1'}, { 'indent': '+1' }],
    ['link'],
    [{ 'align': [] }],
    ['clean']
  ]
};

const quillFormats = [
  'header', 'bold', 'italic', 'underline', 'strike',
  'list', 'bullet', 'indent', 'link', 'align'
];

export default function ProductForm({ initialData, onSubmit, isSubmitting, isEditing }) {
  const [productData, setProductData] = useState(initialData || {
    name: "",
    description: "",
    price: 0,
    currency: "USD",
    category: "electronics",
    stock_quantity: 0,
    images: [],
    tags: [],
    status: "active",
    ai_generated_features: [],
    location: "Hanoi" // NEW: Default location
  });
  const [isUploading, setIsUploading] = useState(false);

  // Synchronize internal state with initialData prop changes
  useEffect(() => {
    setProductData(initialData || {
      name: "",
      description: "",
      price: 0,
      currency: "USD",
      category: "electronics",
      stock_quantity: 0,
      images: [],
      tags: [],
      status: "active",
      ai_generated_features: [],
      location: "Hanoi" // NEW: Default location
    });
  }, [initialData]);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => base44.integrations.Core.UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setProductData(prevData => ({...prevData, images: [...(prevData.images || []), ...urls]}));
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload images");
    }
    setIsUploading(false);
  };

  const removeImage = (index) => {
    setProductData(prevData => ({
      ...prevData,
      images: prevData.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e) => { // Renamed from handleFormSubmit
    e.preventDefault();
    onSubmit(productData);
  };

  const handleChange = (field, value) => {
    setProductData(prevData => ({
      ...prevData,
      [field]: value
    }));
  };


  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <form onSubmit={handleSubmit} className="space-y-6"> {/* Updated onSubmit */}
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Product Details</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Product Images *</Label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-pink-400 transition-colors">
                <input
                  type="file"
                  id="image-upload"
                  multiple
                  accept="image/*"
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
                      {isUploading ? "Uploading..." : "Click to upload images"}
                    </p>
                    <p className="text-xs text-slate-500">PNG, JPG up to 10MB each</p>
                  </div>
                </label>
              </div>

              {productData.images && productData.images.length > 0 && (
                <div className="grid grid-cols-4 gap-4 mt-4">
                  {productData.images.map((url, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={url}
                        alt={`Product ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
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

            {/* Basic Info: Name, Category, Location */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={productData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={productData.category}
                  onValueChange={(value) => handleChange("category", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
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

              {/* NEW: Location Field */}
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Select
                  value={productData.location}
                  onValueChange={(value) => handleChange("location", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map(loc => (
                      <SelectItem key={loc} value={loc}>
                        {loc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description using ReactQuill */}
            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-semibold text-slate-700">
                Description * <span className="text-xs text-slate-500">(Rich Text Editor)</span>
              </Label>
              <div className="border-2 border-slate-200 rounded-xl overflow-hidden focus-within:border-purple-500 transition-colors">
                <ReactQuill
                  theme="snow"
                  value={productData.description}
                  onChange={(value) => handleChange("description", value)}
                  modules={quillModules}
                  formats={quillFormats}
                  placeholder="Describe your product in detail... Use formatting to make it stand out!"
                  className="bg-white"
                  style={{ minHeight: '200px' }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                💡 Tip: Use headings, bullet points, and bold text to highlight key features!
              </p>
            </div>

            {/* Price & Currency */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={productData.price}
                  onChange={(e) => handleChange("price", parseFloat(e.target.value) || 0)}
                  className="h-12 rounded-xl border-2"
                  required
                />
              </div>

              {/* NEW: Currency Field */}
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={productData.currency}
                  onValueChange={(value) => handleChange("currency", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map(c => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.symbol} {c.code} - {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Stock & Status */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="stock">Stock Quantity</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  value={productData.stock_quantity}
                  onChange={(e) => handleChange("stock_quantity", parseInt(e.target.value) || 0)}
                  className="h-12 rounded-xl border-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={productData.status}
                  onValueChange={(value) => handleChange("status", value)}
                >
                  <SelectTrigger className="h-12 rounded-xl border-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                    <SelectItem value="discontinued">Discontinued</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Generated Content */}
        {productData.ai_generated_features && productData.ai_generated_features.length > 0 && (
          <Card className="border-0 shadow-xl bg-gradient-to-br from-indigo-50 to-purple-50">
            <CardHeader>
              <CardTitle>AI-Generated Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {productData.ai_generated_features.map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-3 bg-white rounded-lg">
                    <span className="text-indigo-600 mt-1">✓</span>
                    <span className="text-slate-700">{feature}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Submit Button */}
        <div className="flex gap-4">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 rounded-xl shadow-lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                Save Product
              </>
            )}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
