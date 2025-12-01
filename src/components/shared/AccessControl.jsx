import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lock, Shield, Store, AlertTriangle } from "lucide-react";

/**
 * Access Control Component
 * Provides role-based access control for pages
 * 
 * Props:
 * - requireAuth: boolean - Require user to be logged in
 * - requireAdmin: boolean - Require admin role
 * - requireSeller: boolean - Require seller user_type or admin role
 * - requireAffiliate: boolean - Require affiliate_registered flag
 * - redirectTo: string - Page to redirect to on access denied (default: Dashboard)
 * - children: React.ReactNode - Content to render if access is granted
 */
export default function AccessControl({ 
  children, 
  requireAuth = true, 
  requireAdmin = false, 
  requireSeller = false,
  requireAffiliate = false,
  redirectTo = "Dashboard"
}) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [denialReason, setDenialReason] = useState("");

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      // Check admin requirement
      if (requireAdmin && user.role !== 'admin') {
        setAccessDenied(true);
        setDenialReason("admin");
        return;
      }

      // Check seller requirement (sellers OR admins can access seller pages)
      if (requireSeller && user.user_type !== 'seller' && user.role !== 'admin') {
        setAccessDenied(true);
        setDenialReason("seller");
        return;
      }

      // Check affiliate requirement
      if (requireAffiliate && !user.affiliate_registered && user.role !== 'admin') {
        setAccessDenied(true);
        setDenialReason("affiliate");
        return;
      }

    } catch (error) {
      // User not logged in
      if (requireAuth) {
        setAccessDenied(true);
        setDenialReason("auth");
      }
      setCurrentUser(null);
    }
    setIsLoading(false);
  };

  const handleLogin = async () => {
    try {
      await base44.auth.redirectToLogin(window.location.href);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleGoBack = () => {
    navigate(createPageUrl(redirectTo));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <p className="text-slate-600">Verifying access...</p>
      </div>
    );
  }

  if (accessDenied) {
    const denialConfig = {
      auth: {
        icon: Lock,
        title: "Authentication Required",
        description: "Please log in to access this page",
        color: "indigo",
        showLogin: true
      },
      admin: {
        icon: Shield,
        title: "Admin Access Required",
        description: "This page requires administrator privileges",
        color: "red",
        showLogin: false
      },
      seller: {
        icon: Store,
        title: "Seller Access Required",
        description: "This page is only available to approved sellers",
        color: "purple",
        showLogin: false
      },
      affiliate: {
        icon: AlertTriangle,
        title: "Affiliate Registration Required",
        description: "Please register as an affiliate to access this page",
        color: "amber",
        showLogin: false
      }
    };

    const config = denialConfig[denialReason] || denialConfig.auth;
    const Icon = config.icon;

    return (
      <div className={`min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-${config.color}-50 to-${config.color}-100 p-4`}>
        <Card className={`max-w-md w-full border-0 shadow-2xl border-2 border-${config.color}-200`}>
          <CardContent className="p-8 text-center">
            <div className={`w-16 h-16 bg-${config.color}-100 rounded-2xl flex items-center justify-center mx-auto mb-4`}>
              <Icon className={`w-8 h-8 text-${config.color}-600`} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">{config.title}</h2>
            <p className="text-slate-600 mb-6">{config.description}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleGoBack}>
                Go Back
              </Button>
              {config.showLogin && (
                <Button 
                  onClick={handleLogin}
                  className={`bg-gradient-to-r from-${config.color}-600 to-${config.color}-700`}
                >
                  Log In
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Clone children and pass currentUser as prop
  return React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { currentUser });
    }
    return child;
  });
}

/**
 * Higher-order component for access control
 * Usage: withAccessControl(MyComponent, { requireAdmin: true })
 */
export function withAccessControl(WrappedComponent, options = {}) {
  return function WithAccessControlComponent(props) {
    return (
      <AccessControl {...options}>
        <WrappedComponent {...props} />
      </AccessControl>
    );
  };
}

/**
 * Hook for checking user permissions
 * Returns: { user, isAdmin, isSeller, isAffiliate, isLoading }
 */
export function useAccessControl() {
  const [state, setState] = useState({
    user: null,
    isAdmin: false,
    isSeller: false,
    isAffiliate: false,
    isLoading: true
  });

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const user = await base44.auth.me();
        setState({
          user,
          isAdmin: user.role === 'admin',
          isSeller: user.user_type === 'seller' || user.role === 'admin',
          isAffiliate: user.affiliate_registered || user.role === 'admin',
          isLoading: false
        });
      } catch (error) {
        setState({
          user: null,
          isAdmin: false,
          isSeller: false,
          isAffiliate: false,
          isLoading: false
        });
      }
    };
    checkAccess();
  }, []);

  return state;
}