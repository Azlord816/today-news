import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, Star, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { trackImpression, trackClick } from "../shared/RecommendationTracker";

export default function RelatedProducts({ currentProduct, currentUser = null }) {
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (currentProduct && currentProduct.id && currentProduct.category) {
      loadRelatedProducts();
    }
  }, [currentProduct]);

  const loadRelatedProducts = async () => {
    setIsLoading(true);
    try {
      const allProducts = await base44.entities.Product.list();
      
      // Filter related products (same category, different product, active and approved only)
      const related = allProducts.filter(p => 
        p.id !== currentProduct.id &&
        p.category === currentProduct.category &&
        p.status === "active" &&
        p.admin_approved === true
      );

      // Sort by rating and take top 6
      const sorted = related
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 6);

      setRelatedProducts(sorted);

      // Track impressions
      if (currentUser && sorted.length > 0) {
        setTimeout(() => {
          const itemsToTrack = sorted.map(p => ({ ...p, type: 'product' }));
          trackImpression(currentUser.email, itemsToTrack, 'detail_related');
        }, 1000);
      }
    } catch (error) {
      console.error("Error loading related products:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
        <p className="text-center text-slate-600">Loading related products...</p>
      </Card>
    );
  }

  if (relatedProducts.length === 0) {
    return null; // Don't show section if no related products
  }

  const handleProductClick = async (productId) => {
    if (currentUser) {
      await trackClick(currentUser.email, productId, 'product', 'detail_related');
    }
    window.location.href = createPageUrl("ProductDetail") + "?id=" + productId;
  };

  return (
    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm p-8">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-6 h-6 text-indigo-600" />
        <h2 className="text-2xl font-bold text-slate-900">You May Also Like</h2>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatedProducts.map((product, index) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => handleProductClick(product.id)}
            className="cursor-pointer" // Add cursor-pointer for better UX
          >
            <Card className="group border-2 hover:shadow-xl hover:border-indigo-300 transition-all h-full">
              <CardContent className="p-4">
                {product.images && product.images[0] ? (
                  <div className="relative h-48 overflow-hidden rounded-xl mb-3 bg-slate-100">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className="h-48 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex items-center justify-center mb-3">
                    <Package className="w-12 h-12 text-slate-400" />
                  </div>
                )}

                <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                  {product.name}
                </h3>

                <div className="flex items-center justify-between">
                  <p className="text-xl font-bold text-pink-600">
                    {product.currency_symbol || '$'}{product.price || 0}
                  </p>
                  {product.rating && product.rating > 0 && (
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span className="text-sm font-semibold">{product.rating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 mt-2">
                  {product.stock_quantity && product.stock_quantity <= 5 && product.stock_quantity > 0 && (
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">
                      Only {product.stock_quantity} left!
                    </Badge>
                  )}
                  {currentUser && product.affiliate_enabled && product.affiliate_approved && (
                    <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs">
                      <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                      Earn {product.affiliate_commission_rate || 10}%
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </Card>
  );
}