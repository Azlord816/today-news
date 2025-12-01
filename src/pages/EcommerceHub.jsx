import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { ShoppingCart, Package, Eye, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";

import ProductStats from "../components/ecommerce/ProductStats";
import ProductGrid from "../components/ecommerce/ProductGrid";
import AdvancedSearchBar from "../components/search/AdvancedSearchBar";
import MobileBottomNav from "../components/shared/MobileBottomNav";
import { GridSkeleton } from "../components/shared/LoadingSkeletons";

const VIETNAM_PROVINCES = [
  "An Giang", "Bà Rịa - Vũng Tàu", "Bạc Liêu", "Bắc Kạn", "Bắc Giang", "Bắc Ninh",
  "Bến Tre", "Bình Dương", "Bình Định", "Bình Phước", "Bình Thuận", "Cà Mau",
  "Cao Bằng", "Cần Thơ", "Đà Nẵng", "Đắk Lắk", "Đắk Nông", "Điện Biên",
  "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Giang", "Hà Nam", "Hà Nội",
  "Hà Tĩnh", "Hải Dương", "Hải Phòng", "Hậu Giang", "Hòa Bình", "Hưng Yên",
  "Khánh Hòa", "Kiên Giang", "Kon Tum", "Lai Châu", "Lạng Sơn", "Lào Cai",
  "Lâm Đồng", "Long An", "Nam Định", "Nghệ An", "Ninh Bình", "Ninh Thuận",
  "Phú Thọ", "Phú Yên", "Quảng Bình", "Quảng Nam", "Quảng Ngãi", "Quảng Ninh",
  "Quảng Trị", "Sóc Trăng", "Sơn La", "Tây Ninh", "Thái Bình", "Thái Nguyên",
  "Thanh Hóa", "Thừa Thiên Huế", "Tiền Giang", "TP. Hồ Chí Minh", "Trà Vinh",
  "Tuyên Quang", "Vĩnh Long", "Vĩnh Phúc", "Yên Bái"
];

export default function EcommerceHub() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [products, setProducts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [locationSearch, setLocationSearch] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      let user = null;
      try {
        user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        console.log("User not logged in - loading as guest");
      }

      const allProducts = await base44.entities.Product.list();
      
      const visibleProducts = allProducts.filter(p => {
        if (!user) {
          return p.admin_approved === true;
        }
        return p.admin_approved === true || p.created_by === user.email;
      });
      
      setProducts(visibleProducts);

    } catch (error) {
      console.error("Error loading products:", error);
      toast({
        title: "Error",
        description: "Failed to load products",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const userProducts = products.filter(p => p.created_by === currentUser?.email);
  const approvedProducts = userProducts.filter(p => p.admin_approved === true);
  const pendingProducts = userProducts.filter(p => p.admin_approved !== true);

  const stats = {
    totalProducts: userProducts.length,
    approvedProducts: approvedProducts.length,
    pendingApproval: pendingProducts.length,
    totalRevenue: userProducts.reduce((sum, p) => {
      const orders = p.orders || [];
      return sum + orders.reduce((orderSum, o) => orderSum + (o.total_amount || 0), 0);
    }, 0),
    totalOrders: userProducts.reduce((sum, p) => sum + (p.orders?.length || 0), 0),
    affiliateEnabled: userProducts.filter(p => p.affiliate_enabled).length
  };

  const isSeller = currentUser && (currentUser.user_type === 'seller' || currentUser.role === 'admin');

  const filteredProvinces = VIETNAM_PROVINCES.filter(province =>
    province.toLowerCase().includes(locationSearch.toLowerCase())
  );

  const filteredProducts = products.filter(p => {
    const matchesSearch = !searchTerm || 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
    const matchesLocation = locationFilter === "all" || p.location === locationFilter;
    
    return matchesSearch && matchesCategory && matchesLocation;
  });

  const hasAffiliateProducts = products.some(p => p.affiliate_enabled && p.affiliate_approved);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50 pb-20 lg:pb-0">
      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-pink-600 to-rose-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <ShoppingCart className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                    E-Commerce Hub
                  </h1>
                  <p className="text-slate-600 mt-1">Browse and sell products</p>
                </div>
              </div>

              {isSeller && (
                <Button
                  onClick={() => navigate(createPageUrl("AddProduct"))}
                  className="bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white shadow-lg"
                >
                  <Package className="w-5 h-5 mr-2" />
                  Add New Product
                </Button>
              )}
            </div>

            {!isSeller && currentUser && (
              <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-pink-700 text-white mb-6">
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold mb-2">Want to Sell Products?</h3>
                  <p className="mb-4 text-white/90">
                    Become a seller and start selling your products to thousands of buyers
                  </p>
                  <Button
                    onClick={() => navigate(createPageUrl("BecomeSeller"))}
                    className="bg-white text-purple-600 hover:bg-white/90"
                  >
                    Become a Seller
                  </Button>
                </CardContent>
              </Card>
            )}

            {!currentUser && hasAffiliateProducts && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2">💰 Earn Money by Sharing Products!</h3>
                        <p className="text-white/90 mb-4">
                          Many products here offer affiliate commissions. Sign in to apply as an affiliate and earn money every time someone buys through your link!
                        </p>
                        <Button
                          onClick={async () => {
                            try {
                              await base44.auth.redirectToLogin(window.location.href);
                            } catch (error) {
                              console.error("Login error:", error);
                            }
                          }}
                          className="bg-white text-emerald-600 hover:bg-white/90 font-semibold"
                        >
                          Sign In to Start Earning
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>

          {/* Search and Filters */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 space-y-4"
          >
            {/* Search Bar with Location Filter */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <AdvancedSearchBar
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Search products by name, description..."
                  showSuggestions={true}
                />
              </div>
              
              {/* Searchable Location Dropdown */}
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Filter by location (Vietnam)..."
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  className="h-14 rounded-xl border-2"
                />
                {locationSearch && filteredProvinces.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border-2 border-slate-200 max-h-64 overflow-y-auto z-50">
                    <button
                      onClick={() => {
                        setLocationFilter("all");
                        setLocationSearch("");
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors border-b border-slate-100 font-semibold text-indigo-600"
                    >
                      All Locations
                    </button>
                    {filteredProvinces.map(province => (
                      <button
                        key={province}
                        onClick={() => {
                          setLocationFilter(province);
                          setLocationSearch(province);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          locationFilter === province ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {province}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="text-sm font-semibold text-slate-700 mb-2 block">Category</label>
              <div className="flex flex-wrap gap-2">
                {['all', 'electronics', 'clothing', 'books', 'home', 'sports', 'toys', 'food', 'health', 'beauty', 'other'].map(category => (
                  <button
                    key={category}
                    onClick={() => setCategoryFilter(category)}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                      categoryFilter === category
                        ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Pending Products Warning for Sellers */}
          {isSeller && pendingProducts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6"
                >
                  <Card className="border-2 border-amber-200 bg-amber-50">
                    <CardContent className="p-4 flex items-center gap-3">
                      <Eye className="w-5 h-5 text-amber-600" />
                      <div>
                        <p className="font-semibold text-amber-900">
                          {pendingProducts.length} {pendingProducts.length === 1 ? 'product' : 'products'} pending admin approval
                        </p>
                        <p className="text-sm text-amber-700">
                          Your products will be visible to buyers once approved by admin
                          </p>
                          </div>
                          </CardContent>
                          </Card>
                          </motion.div>
                          )}

          {/* Products Grid */}
          {isLoading ? (
            <GridSkeleton count={8} type="product" />
          ) : (
            <ProductGrid
              products={filteredProducts}
              currentUser={currentUser}
              onProductUpdated={loadData}
              isLoading={false}
            />
          )}
        </div>
      </div>

      <MobileBottomNav currentPage="EcommerceHub" />
    </div>
  );
}