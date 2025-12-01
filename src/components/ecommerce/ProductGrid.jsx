import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Package, Star, Heart, Share2, TrendingUp, MessageSquare, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { usePagination } from "@/components/shared/PaginatedList";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const categoryColors = {
  electronics: "bg-blue-100 text-blue-700 border-blue-200",
  clothing: "bg-purple-100 text-purple-700 border-purple-200",
  books: "bg-amber-100 text-amber-700 border-amber-200",
  home: "bg-green-100 text-green-700 border-green-200",
  sports: "bg-orange-100 text-orange-700 border-orange-200",
  toys: "bg-pink-100 text-pink-700 border-pink-200",
  food: "bg-red-100 text-red-700 border-red-200",
  health: "bg-teal-100 text-teal-700 border-teal-200",
  beauty: "bg-rose-100 text-rose-700 border-rose-200",
  other: "bg-slate-100 text-slate-700 border-slate-200"
};

export default function ProductGrid({ products, isLoading, currentUser, itemsPerPage = 12 }) {
  const [myAffiliateLinks, setMyAffiliateLinks] = React.useState([]);
  const [affiliatePrograms, setAffiliatePrograms] = React.useState([]);
  
  // Pagination
  const {
    currentPage,
    totalPages,
    paginatedItems,
    goToPage,
    hasNextPage,
    hasPrevPage
  } = usePagination(products, itemsPerPage);

  React.useEffect(() => {
    loadAffiliateData();
  }, [currentUser]);

  const loadAffiliateData = async () => {
    try {
      const [allLinks, allPrograms] = await Promise.all([
        base44.entities.AffiliateLink.list(),
        base44.entities.AffiliateProgram.list()
      ]);

      // Get approved/active programs only
      const activePrograms = allPrograms.filter(p => p.status === 'active');
      setAffiliatePrograms(activePrograms);

      if (currentUser) {
        const myLinks = allLinks.filter(l => 
          l.affiliate_email === currentUser.email && 
          l.active
        );
        setMyAffiliateLinks(myLinks);
      }
    } catch (error) {
      console.error("Error loading affiliate data:", error);
    }
  };

  // FIXED: Show badge on ALL products with active affiliate programs
  const shouldShowAffiliateBadge = (product) => {
    if (!product.affiliate_enabled || !product.affiliate_approved) {
      return false;
    }

    // Check if product has an active program
    if (product.affiliate_program_ids && product.affiliate_program_ids.length > 0) {
      const hasActiveProgram = affiliatePrograms.some(p => 
        product.affiliate_program_ids.includes(p.id) && 
        p.status === 'active'
      );
      return hasActiveProgram;
    }

    return false;
  };

  const getCommissionRate = (product) => {
    if (product.affiliate_commission_rate) {
      return product.affiliate_commission_rate;
    }

    if (product.affiliate_program_ids && product.affiliate_program_ids.length > 0) {
      const programId = product.affiliate_program_ids[0];
      const program = affiliatePrograms.find(p => p.id === programId);
      if (program && program.commission_rate_percent) {
        return program.commission_rate_percent;
      }
    }

    return 10;
  };

  if (isLoading) {
    return null; // Loading handled by parent
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <p className="text-slate-600 font-medium">No products found</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {paginatedItems.map((product, index) => {
        const showAffiliateBadge = shouldShowAffiliateBadge(product);
        
        return (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-300 bg-white/80 backdrop-blur-sm overflow-hidden">
              <CardContent className="p-0">
                <Link to={createPageUrl("ProductDetail") + "?id=" + product.id}>
                  <div className="relative">
                    {product.images && product.images[0] ? (
                      <div className="relative h-64 overflow-hidden bg-slate-100">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                        {/* Affiliate Badge - only show for logged-in users */}
                        {currentUser && showAffiliateBadge && (
                          <div className="absolute top-3 right-3">
                            <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-3 py-1.5 shadow-lg">
                              <TrendingUp className="w-4 h-4 mr-1" />
                              Earn {getCommissionRate(product)}%
                            </Badge>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-64 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                        <Package className="w-16 h-16 text-slate-400" />
                      </div>
                    )}
                  </div>
                </Link>

                <div className="p-6">
                  <Link to={createPageUrl("ProductDetail") + "?id=" + product.id}>
                    <div className="mb-4">
                      {product.category && (
                        <Badge className={`${categoryColors[product.category]} border text-xs mb-2`}>
                          {product.category}
                        </Badge>
                      )}
                      <h3 className="font-bold text-xl text-slate-900 mb-2 group-hover:text-pink-600 transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                      <p className="text-slate-600 text-sm line-clamp-2 mb-3">
                        {product.description?.replace(/<[^>]*>/g, '').substring(0, 100)}...
                      </p>
                      <div className="flex items-center justify-between">
                      <div>
                        <p className="text-3xl font-bold text-pink-600">
                          {formatPrice(product.price || 0, product.currency, product.currency_symbol)}
                        </p>
                        <p className="text-xs text-slate-500">{product.stock_quantity || 0} in stock</p>
                      </div>
                      </div>
                    </div>
                  </Link>

                  {/* Engagement Stats */}
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <div className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      <span>{product.view_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="w-4 h-4" />
                      <span>{product.likes_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MessageSquare className="w-4 h-4" />
                      <span>{product.reviews_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Share2 className="w-4 h-4" />
                      <span>{product.shares_count || 0}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200">
          <p className="text-sm text-slate-600">
            Showing {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, products.length)} of {products.length} products
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={!hasPrevPage}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <span className="px-3 text-sm text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={!hasNextPage}
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}