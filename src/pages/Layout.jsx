
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import {
  Newspaper,
  LayoutDashboard,
  PlusCircle,
  Library,
  Sparkles,
  TrendingUp,
  ShoppingCart,
  GraduationCap,
  Briefcase,
  FileSearch,
  MessageSquare,
  CreditCard,
  Edit,
  Globe,
  UserRound,
  Star,
  Search,
  HardDrive,
  Bell,
  UserPlus,
  Users,
  Shield,
  Lock,
  BarChart3,
  Package,
  Store,
  LogOut,
  UtensilsCrossed,
  Plus,
  DollarSign,
  CheckSquare,
  Wallet,
  Share2
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MessagingProvider from "@/components/shared/MessagingNotificationSystem";
import NotificationBell from "@/components/shared/NotificationBell";
import AffiliateTracker from "@/components/shared/AffiliateTracker";
import { Toaster } from "@/components/ui/toaster";
import ErrorBoundary from "@/components/shared/ErrorBoundary";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: LayoutDashboard,
    getDynamicTitle: (user) => {
      if (!user) return "My Sphere";
      const firstName = user.full_name ? user.full_name.split(' ')[0] : 'My';
      return `${firstName}'s Sphere`;
    }
  },
  {
    title: "News Hub",
    url: createPageUrl("MyLibrary"),
    icon: Library
  },
  {
    title: "User Guide",
    url: createPageUrl("UserGuide"),
    icon: Library
  }
];

const getConditionalNavItems = (currentUser) => {
  const items = [];
  
  if (currentUser && (currentUser.role === 'admin' || currentUser.user_type === 'author')) {
    items.push({
      title: "Add Article",
      url: createPageUrl("AddArticle"),
      icon: PlusCircle
    });
  }
  
  return items;
};

const marketplaceItems = [
  {
    title: "E-commerce",
    url: createPageUrl("EcommerceHub"),
    icon: ShoppingCart
  },
  {
    title: "Courses",
    url: createPageUrl("CoursesHub"),
    icon: GraduationCap
  },
  {
    title: "Jobs Board",
    // Fix: createPagePageUrl should be createPageUrl
    url: createPageUrl("JobsHub"), 
    icon: Briefcase
  }
];

const myAccountItems = [
  {
    title: "User Profile",
    url: createPageUrl("UserProfile"),
    icon: UserRound
  },
  {
    title: "My Jobs",
    url: createPageUrl("FreelancerJobsDashboard"),
    icon: Briefcase
  },
  {
    title: "My Orders",
    url: createPageUrl("OrderManagement"),
    icon: Package
  },
  {
    title: "Messages",
    url: createPageUrl("MessagesCenter"),
    icon: MessageSquare
  }
];

const salesManagementItems = [
  {
    title: "Order Management",
    url: createPageUrl("SellerOrderManagement"),
    icon: Package,
    sellerOnly: true
  },
  {
    title: "Sales Dashboard",
    url: createPageUrl("SalesManagementDashboard"),
    icon: Wallet,
    sellerOnly: true
  },
  {
    title: "Affiliate Hub",
    url: createPageUrl("AffiliateHub"),
    icon: TrendingUp,
    affiliateOnly: true
  },
  {
    title: "Affiliate Registration",
    url: createPageUrl("AffiliateRegistration"),
    icon: UserPlus,
    nonAffiliateOnly: true
  },
  {
    title: "My Programs",
    url: createPageUrl("SellerAffiliateManagement"),
    icon: Store,
    sellerOnly: true
  },
  {
    title: "Create Program",
    url: createPageUrl("SellerProgramCreator"),
    icon: Plus,
    sellerOnly: true
  },

];

const advancedFeaturesItems = [
  {
    title: "Search & Filter",
    url: createPageUrl("SearchFilterFeatures"),
    icon: Search
  },
  {
    title: "Payment System",
    url: createPageUrl("PaymentSystem"),
    icon: CreditCard
  },
  {
    title: "Become Seller",
    url: createPageUrl("BecomeSeller"),
    icon: Store,
    nonSellerOnly: true
  }
];

const legalItems = [
  {
    title: "Terms of Service",
    url: createPageUrl("TermsOfService"),
    icon: Shield
  },
  {
    title: "Privacy Policy",
    url: createPageUrl("PrivacyPolicy"),
    icon: Lock
  },
  {
    title: "Refund Policy",
    url: createPageUrl("RefundPolicy"),
    icon: CreditCard
  }
];

const adminItems = [
  {
    title: "Admin Dashboard",
    url: createPageUrl("AdminDashboard"),
    icon: Shield,
    adminOnly: true
  },
  {
    title: "Content Sharing",
    url: createPageUrl("ContentSharing"),
    icon: Share2,
    adminOnly: true
  },
  {
    title: "Investor Presentation",
    url: createPageUrl("InvestorPresentation"),
    icon: BarChart3,
    adminOnly: true
  },
  {
    title: "Recommendation Engine",
    url: createPageUrl("RecommendationEngine"),
    icon: TrendingUp,
    adminOnly: true
  },
  {
    title: "Security Dashboard",
    url: createPageUrl("SecurityDashboard"),
    icon: Lock,
    adminOnly: true
  },
  {
    title: "Program Approval",
    url: createPageUrl("AdminProgramApproval"),
    icon: CheckSquare,
    adminOnly: true
  },
  {
    title: "Payout Management",
    url: createPageUrl("AffiliatePayoutManagement"),
    icon: DollarSign,
    adminOnly: true
  },
  {
    title: "Advanced Analytics",
    url: createPageUrl("AffiliateAnalyticsDashboard"),
    icon: BarChart3,
    adminOnly: true
  },
  {
    title: "Fraud Detection",
    url: createPageUrl("AffiliateFraudDetection"),
    icon: Shield,
    adminOnly: true
  },
  {
    title: "App Architecture",
    url: createPageUrl("AppArchitecture"),
    icon: HardDrive,
    adminOnly: true
  }
];

function LayoutContent({ children }) {
  const location = useLocation();
  const [currentUser, setCurrentUser] = React.useState(null);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    loadUser();

    const messageInterval = setInterval(() => {
      if (base44.auth.isAuthenticated()) {
        base44.auth.me().then(user => loadUnreadMessages(user));
      }
    }, 20000);

    return () => clearInterval(messageInterval);
  }, []);

  const loadUnreadMessages = async (user) => {
    if (!user) return;
    try {
      const result = await base44.entities.Message.filter({ recipient_email: user.email, is_read: false }, { limit: 0, count: true });
      setUnreadCount(result.total);
    } catch (error) {
      console.log("Error loading unread messages count:", error);
    }
  };

  const loadUser = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      loadUnreadMessages(user);
    } catch (error) {
      console.log("User not logged in");
      setCurrentUser(null);
    }
    setIsLoading(false);
  };

  const handleLogin = async () => {
    try {
      await base44.auth.redirectToLogin(window.location.href);
    } catch (error) {
      console.error("Login error:", error);
      alert("Failed to initiate login. Please try again.");
    }
  };

  const handleLogout = async () => {
    if (!confirm("Are you sure you want to logout?")) return;
    
    try {
      await base44.auth.logout();
      setCurrentUser(null);
      window.location.href = createPageUrl("Dashboard");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Failed to logout. Please try again.");
    }
  };

  const isAdmin = currentUser && currentUser.role === 'admin';
  const isSeller = currentUser && (currentUser.user_type === 'seller' || isAdmin);
  const isAffiliate = currentUser && currentUser.affiliate_registered;

  const filterItems = (items) => {
    return items.filter(item => {
      if (item.adminOnly && !isAdmin) return false;
      if (item.sellerOnly && !isSeller) return false;
      // Note: original code had a conditional `adminOrSellerOnly`, but this was not defined in any item. 
      // It's safer to remove or define it if needed. Assuming it was a typo/placeholder.
      // if (item.adminOrSellerOnly && !isAdmin && !isSeller) return false; 
      if (item.affiliateOnly && !isAffiliate) return false;
      if (item.nonSellerOnly && isSeller) return false;
      if (item.nonAffiliateOnly && isAffiliate) return false;
      return true;
    });
  };

  const showSalesManagement = currentUser && (isAffiliate || !currentUser.affiliate_registered || isSeller);

  return (
    <div className="min-h-screen flex w-full bg-slate-50">
      <AffiliateTracker />
      <Toaster />
      
      <Sidebar className="border-r">
        <SidebarHeader className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
              <Newspaper className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-bold text-xl">TodayNews</h2>
          </div>
        </SidebarHeader>

        <SidebarContent className="p-3">
          <SidebarGroup>
            <SidebarGroupLabel>Main</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {navigationItems.map((item) => {
                  const isActive = location.pathname === item.url;
                  const displayTitle = item.getDynamicTitle ? item.getDynamicTitle(currentUser) : item.title;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={isActive ? 'bg-indigo-100' : ''}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" />
                          <span>{displayTitle}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
                {getConditionalNavItems(currentUser).map((item) => {
                  const isActive = location.pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={isActive ? 'bg-indigo-100' : ''}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Marketplace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {marketplaceItems.map((item) => {
                  const isActive = location.pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={isActive ? 'bg-indigo-100' : ''}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {currentUser && (
            <SidebarGroup>
              <SidebarGroupLabel>My Account</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {filterItems(myAccountItems).map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={isActive ? 'bg-indigo-100' : ''}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                            {item.title === "Messages" && unreadCount > 0 && (
                              <Badge className="ml-auto bg-red-500 text-white">
                                {unreadCount}
                              </Badge>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {showSalesManagement && (
            <SidebarGroup>
              <SidebarGroupLabel>Sales Management</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {filterItems(salesManagementItems).map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={isActive ? 'bg-indigo-100' : ''}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {currentUser && (
            <SidebarGroup>
              <SidebarGroupLabel>More</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {filterItems(advancedFeaturesItems).map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={isActive ? 'bg-indigo-100' : ''}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* Legal Section */}
          <SidebarGroup>
            <SidebarGroupLabel>Legal</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {legalItems.map((item) => {
                  const isActive = location.pathname === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={isActive ? 'bg-indigo-100' : ''}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {isAdmin && (
            <SidebarGroup>
              <SidebarGroupLabel className="text-red-600">Admin Tools</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {filterItems(adminItems).map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={isActive ? 'bg-red-100' : ''}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-3 text-red-600">
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className="p-4 border-t">
          {isLoading ? (
            <div className="px-4 py-3 text-center text-sm text-slate-600">
              Loading...
            </div>
          ) : currentUser ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 px-2">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  {currentUser.profile_image_url ? (
                    <img 
                      src={currentUser.profile_image_url} 
                      alt={currentUser.full_name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="text-white font-bold text-sm">
                      {currentUser.full_name && currentUser.full_name.charAt(0) || 'U'}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-slate-900 truncate">
                    {currentUser.full_name}
                  </p>
                  <p className="text-xs text-slate-600 truncate">{currentUser.email}</p>
                </div>
              </div>
              <Button 
                onClick={handleLogout}
                variant="outline"
                className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <Button 
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              Log In
            </Button>
          )}
        </SidebarFooter>
      </Sidebar>

      <main className="flex-1">
        {/* Desktop Header with Notification Bell */}
        <header className="hidden md:flex bg-white border-b px-6 py-4 items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-slate-900">TodayNews</h1>
          </div>
          <div className="flex items-center gap-4">
            {currentUser && <NotificationBell />}
            {!currentUser && (
              <Button 
                onClick={handleLogin}
                size="sm"
                className="bg-gradient-to-r from-indigo-600 to-purple-600"
              >
                Log In
              </Button>
            )}
          </div>
        </header>

        {/* Mobile Header with Notification Bell */}
        <header className="bg-white border-b px-6 py-4 md:hidden">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h1 className="text-xl font-bold">TodayNews</h1>
            </div>
            <div className="flex items-center gap-3">
              {currentUser && <NotificationBell />}
              {!currentUser && (
                <Button 
                  onClick={handleLogin}
                  size="sm"
                  className="bg-gradient-to-r from-indigo-600 to-purple-600"
                >
                  Log In
                </Button>
              )}
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}

export default function Layout({ children }) {
  return (
    <SidebarProvider>
      <MessagingProvider>
        <ErrorBoundary showDetails={false}>
          <LayoutContent>{children}</LayoutContent>
        </ErrorBoundary>
      </MessagingProvider>
    </SidebarProvider>
  );
}
