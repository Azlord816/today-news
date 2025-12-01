import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Trash2, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ProgramItemManager from "../components/seller/ProgramItemManager";

const CATEGORIES = ["electronics", "clothing", "books", "home", "sports", "toys", "food", "health", "beauty", "other"];

const ProductForm = React.memo(({
  product,
  onFieldChange,
  onSubmit,
  onDelete,
  isSubmitting,
  isUploading,
  onImageUpload,
  onRemoveImage,
}) => {
  if (!product) return null;

  return (
    <div className="space-y-6">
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
            onChange={onImageUpload}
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
                {isUploading ? "Uploading..." : "Click to upload more images"}
              </p>
            </div>
          </label>
        </div>

        {product.images && product.images.length > 0 && (
          <div className="grid grid-cols-4 gap-4 mt-4">
            {product.images.map((url, index) => (
              <div key={index} className="relative group">
                {url.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                  <img
                    src={url}
                    alt={`Product ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                ) : (
                  <video
                    src={url}
                    controls
                    className="w-full h-24 object-cover rounded-lg"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onRemoveImage(index)}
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
        <Label htmlFor="name">Product Name *</Label>
        <Input
          id="name"
          value={product.name}
          onChange={(e) => onFieldChange("name", e.target.value)}
          className="h-12 rounded-xl border-2"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={product.description}
          onChange={(e) => onFieldChange("description", e.target.value)}
          className="min-h-32 rounded-xl border-2"
          rows={6}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select
            value={product.category}
            onValueChange={(value) => onFieldChange("category", value)}
          >
            <SelectTrigger className="h-12 rounded-xl border-2">
              <SelectValue placeholder="Select a category" />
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

        <div className="space-y-2">
          <Label htmlFor="price">Price *</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="0.01"
            value={product.price}
            onChange={(e) => onFieldChange("price", parseFloat(e.target.value) || 0)}
            className="h-12 rounded-xl border-2"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="stock">Stock Quantity</Label>
          <Input
            id="stock"
            type="number"
            min="0"
            value={product.stock_quantity}
            onChange={(e) => onFieldChange("stock_quantity", parseInt(e.target.value) || 0)}
            className="h-12 rounded-xl border-2"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={product.status}
            onValueChange={(value) => onFieldChange("status", value)}
          >
            <SelectTrigger className="h-12 rounded-xl border-2">
              <SelectValue placeholder="Select status" />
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

      <div className="flex gap-4 pt-6 border-t">
        <Button
          onClick={onSubmit}
          disabled={isSubmitting}
          className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-lg"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-2" />
              Save Changes
            </>
          )}
        </Button>

        <Button
          onClick={onDelete}
          variant="outline"
          className="h-14 px-8 rounded-xl border-2 border-red-300 text-red-600 hover:bg-red-50"
        >
          <Trash2 className="w-5 h-5 mr-2" />
          Delete
        </Button>
      </div>
    </div>
  );
});

export default function EditProduct() {
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadProduct();
  }, []);

  const loadProduct = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      const urlParams = new URLSearchParams(window.location.search);
      const productId = urlParams.get("id");

      if (!productId) {
        navigate(createPageUrl("EcommerceHub"));
        return;
      }

      const data = await base44.entities.Product.list();
      const foundProduct = data.find(p => p.id === productId);

      if (!foundProduct) {
        alert("Product not found");
        navigate(createPageUrl("EcommerceHub"));
        return;
      }

      if (foundProduct.created_by !== user.email && user.role !== 'admin') {
        alert("You don't have permission to edit this product");
        navigate(createPageUrl("ProductDetail") + "?id=" + productId);
        return;
      }

      setProduct(foundProduct);
    } catch (error) {
      console.error("Error loading product:", error);
      alert("Failed to load product. Please try again.");
      navigate(createPageUrl("EcommerceHub"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFieldChange = useCallback((field, value) => {
    setProduct(prevProduct => {
      if (!prevProduct) return null;
      return { ...prevProduct, [field]: value };
    });
  }, []);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = files.map(file => base44.integrations.Core.UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setProduct(prevProduct => ({...prevProduct, images: [...(prevProduct.images || []), ...urls]}));
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload images");
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = (index) => {
    setProduct(prevProduct => {
      if (!prevProduct) return null;
      return {
        ...prevProduct,
        images: prevProduct.images ? prevProduct.images.filter((_, i) => i !== index) : [],
      };
    });
  };

  const handleSubmit = async () => {
    if (!product) return;
    setIsSubmitting(true);
    try {
      await base44.entities.Product.update(product.id, product);
      alert("Product updated successfully!");
      navigate(createPageUrl("ProductDetail") + "?id=" + product.id);
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to update product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      return;
    }

    try {
      await base44.entities.Product.delete(product.id);
      alert("Product deleted successfully");
      navigate(createPageUrl("EcommerceHub"));
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete product");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-pink-50 to-rose-50 p-4 md:p-8 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-pink-600 animate-spin" />
      </div>
    );
  }

  if (!product) {
    return null;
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
            onClick={() => navigate(createPageUrl("ProductDetail") + "?id=" + product.id)}
            className="mb-4 rounded-xl border-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Product
          </Button>

          <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">
            Edit Product
          </h1>
          <p className="text-slate-600 mt-1">Update your product details and images</p>
        </motion.div>
      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="border-0 shadow-2xl bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-2xl">Product Details</CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <ProductForm
                product={product}
                onFieldChange={handleFieldChange}
                onSubmit={handleSubmit}
                onDelete={handleDelete}
                isSubmitting={isSubmitting}
                isUploading={isUploading}
                onImageUpload={handleImageUpload}
                onRemoveImage={removeImage}
              />
            </CardContent>
          </Card>
        </motion.div>

        {/* Affiliate Programs Management */}
        {product && (
          <ProgramItemManager
            currentItemId={product.id}
            currentItemType="product"
            onUpdate={loadProduct}
          />
        )}
      </div>
    </div>
  );
}