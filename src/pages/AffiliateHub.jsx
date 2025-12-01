import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import {
  TrendingUp, DollarSign, Users, Link as LinkIcon, Award,
  ArrowRight, CheckCircle, BarChart3, Zap, Target, Gift,
  Clock, ShoppingCart
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import PayoutRequestModal from "../components/affiliate/PayoutRequestModal";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/components/shared/CurrencyFormatter";
import { getAffiliateEarningsSummary } from "@/components/shared/AffiliateCommissionService";

// Currency formatter - defaults to USD for affiliate earnings
const formatCurrency = (amount, currency = "USD") => formatPrice(amount, currency);

export default function AffiliateHub() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [affiliateAccount, setAffiliateAccount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [earningsSummary, setEarningsSummary] = useState({
    totalCommission: 0,
    pendingCommission: 0,
    paidCommission: 0,
    totalConversions: 0,
    referrals: []
  });
  const [links, setLinks] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [availablePrograms, setAvailablePrograms] = useState([]);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (!user.affiliate_registered) {
        setIsLoading(false);
        return;
      }

      const accounts = await base44.entities.AffiliateAccount.list();
      const account = accounts.find(a => a.user_email === user.email);
      setAffiliateAccount(account);

      if (!account || account.status !== 'active') {
        setIsLoading(false);
        return;
      }

      const [allLinks, allClicks, programs] = await Promise.all([
        base44.entities.AffiliateLink.list(),
        base44.entities.AffiliateClick.list(),
        base44.entities.AffiliateProgram.list()
      ]);

      const myLinks = allLinks.filter(l => l.affiliate_account_id === account.id || l.affiliate_email === user.email);
      const myClicks = allClicks.filter(c => c.affiliate_account_id === account.id);

      setLinks(myLinks);
      setClicks(myClicks);

      const summary = await getAffiliateEarningsSummary(user.email);
      setEarningsSummary(summary);

      // Show all programs where user is approved affiliate (active or paused)
      const applications = await base44.entities.AffiliateApplication.list();
      const myApprovedApps = applications.filter(app => 
        app.affiliate_email === user.email && 
        app.status === 'approved'
      );
      
      const myProgramIds = myApprovedApps.map(app => app.program_id);
      const myPrograms = programs.filter(p => 
        myProgramIds.includes(p.id) && 
        (p.status === 'active' || p.status === 'paused')
      );
      
      setAvailablePrograms(myPrograms);

    } catch (error) {
      console.error("Error loading affiliate data:", error);
      toast({
        title: "Error",
        description: "Failed to load affiliate data. Please try again later.",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  const quickLinks = [
    {
      title: "Affiliate Dashboard",
      description: "View your earnings, stats, and performance",
      icon: BarChart3,
      color: "from-blue-500 to-cyan-600",
      url: "AffiliateDashboard",
      badge: affiliateAccount ? "Active" : null
    },
    {
      title: "Browse Programs",
      description: "Discover and apply to affiliate programs",
      icon: Gift,
      color: "from-purple-500 to-pink-600",
      url: "AffiliateProgramBrowser"
    },
    {
      title: "Manage Links",
      description: "Create and track your affiliate links",
      icon: LinkIcon,
      color: "from-emerald-500 to-teal-600",
      url: "AffiliateLinkManager"
    },
    {
      title: "Register as Affiliate",
      description: "Join our affiliate program today",
      icon: Award,
      color: "from-orange-500 to-amber-600",
      url: "AffiliateRegistration",
      badge: !affiliateAccount ? "Get Started" : null
    }
  ];

  const stats = {
    totalClicks: clicks.length,
    totalConversions: earningsSummary.totalConversions,
    totalEarnings: earningsSummary.totalCommission,
    pendingEarnings: earningsSummary.pendingCommission,
    paidEarnings: earningsSummary.paidCommission,
    conversionRate: clicks.length > 0 ? ((earningsSummary.totalConversions / clicks.length) * 100).toFixed(2) : 0,
    activeLinks: links.filter(l => l.active).length
  };

  const approvedReferrals = earningsSummary.referrals.filter(r =>
    r.status === 'pending' || r.status === 'approved'
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Skeleton className="w-14 h-14 rounded-2xl" />
            <div>
              <Skeleton className="h-10 w-48 mb-2" />
              <Skeleton className="h-5 w-64" />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-xl mb-8" />
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                  Affiliate Hub
                </h1>
                <p className="text-slate-600 mt-1">Track your referrals and earnings</p>
              </div>
            </div>

            {stats.pendingEarnings > 0 && (
              <Button
                onClick={() => setShowPayoutModal(true)}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 h-12"
              >
                <DollarSign className="w-5 h-5 mr-2" />
                Request Payout
              </Button>
            )}
          </div>

          {currentUser && affiliateAccount && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <Card className="border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50 shadow-xl">
                <CardContent className="p-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center">
                        <CheckCircle className="w-8 h-8 text-white" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-slate-900 mb-1">
                          Welcome back, {affiliateAccount.display_name || currentUser.full_name}! 👋
                        </h3>
                        <p className="text-slate-700">
                          Status: <Badge className="bg-emerald-600 text-white ml-2">{affiliateAccount.status}</Badge>
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => navigate(createPageUrl("AffiliateDashboard"))}
                      size="lg"
                      className="bg-gradient-to-r from-emerald-600 to-teal-600 text-lg h-14"
                    >
                      Go to Dashboard
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: "Total Earnings",
                value: formatCurrency(stats.totalEarnings),
                icon: DollarSign,
                color: "from-green-500 to-emerald-600"
              },
              {
                label: "Pending",
                value: formatCurrency(stats.pendingEarnings),
                icon: Clock,
                color: "from-amber-500 to-orange-600",
                action: stats.pendingEarnings > 0 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowPayoutModal(true)}
                    className="mt-2 w-full text-xs"
                  >
                    Withdraw
                  </Button>
                ) : null
              },
              {
                label: "Paid Out",
                value: formatCurrency(stats.paidEarnings),
                icon: CheckCircle,
                color: "from-blue-500 to-cyan-600"
              },
              {
                label: "Conversions",
                value: stats.totalConversions,
                icon: ShoppingCart,
                color: "from-purple-500 to-pink-600",
                subtitle: `${stats.conversionRate}% rate`
              },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="border-0 shadow-xl">
                  <CardContent className="p-4">
                    <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-2`}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-xs text-slate-600">{stat.label}</p>
                    {stat.subtitle && (
                      <p className="text-xs text-slate-500 mt-1">{stat.subtitle}</p>
                    )}
                    {stat.action}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {earningsSummary.referrals.length > 0 && (
          <Card className="border-0 shadow-xl mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-emerald-600" />
                Recent Referrals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {earningsSummary.referrals.slice(0, 10).map((referral, idx) => (
                  <motion.div
                    key={referral.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{referral.item_name}</p>
                      <p className="text-sm text-slate-600">
                        {referral.buyer_name} • {format(new Date(referral.conversion_timestamp), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">
                        +{formatCurrency((referral.commission_cents || 0) / 100)}
                      </p>
                      <Badge className={
                        referral.status === 'paid' ? 'bg-green-100 text-green-700' :
                        referral.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                        'bg-amber-100 text-amber-700'
                      }>
                        {referral.status}
                      </Badge>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mb-12 mt-8">
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-8">
            Why Join Our Affiliate Program?
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: DollarSign,
                title: "High Commissions",
                description: "Earn 5-20% commission on every sale you refer",
                color: "from-green-500 to-emerald-600"
              },
              {
                icon: Zap,
                title: "Real-Time Tracking",
                description: "Monitor your clicks, conversions, and earnings live",
                color: "from-blue-500 to-cyan-600"
              },
              {
                icon: Target,
                title: "30-Day Cookie",
                description: "Get credit for sales up to 30 days after the click",
                color: "from-purple-500 to-pink-600"
              }
            ].map((benefit, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="border-0 shadow-xl h-full hover:shadow-2xl transition-all">
                  <CardContent className="p-6 text-center">
                    <div className={`w-16 h-16 bg-gradient-to-br ${benefit.color} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                      <benefit.icon className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">{benefit.title}</h3>
                    <p className="text-slate-600">{benefit.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold text-center text-slate-900 mb-8">
            Quick Access
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {quickLinks.map((link, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card
                  className="border-2 border-slate-200 hover:border-emerald-300 hover:shadow-xl transition-all cursor-pointer group"
                  onClick={() => navigate(createPageUrl(link.url))}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-14 h-14 bg-gradient-to-br ${link.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <link.icon className="w-7 h-7 text-white" />
                      </div>
                      {link.badge && (
                        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                          {link.badge}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">
                      {link.title}
                    </h3>
                    <p className="text-slate-600 mb-4">{link.description}</p>
                    <div className="flex items-center text-emerald-600 font-semibold group-hover:gap-3 transition-all">
                      <span>Learn more</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {!affiliateAccount && currentUser && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-12"
          >
            <Card className="border-0 shadow-2xl bg-gradient-to-r from-emerald-600 to-teal-600">
              <CardContent className="p-12 text-center">
                <h2 className="text-4xl font-bold text-white mb-4">
                  Ready to Get Started?
                </h2>
                <p className="text-xl text-emerald-50 mb-8 max-w-2xl mx-auto">
                  Join thousands of affiliates earning passive income by promoting products they love.
                </p>
                <Button
                  onClick={() => navigate(createPageUrl("AffiliateRegistration"))}
                  size="lg"
                  className="bg-white text-emerald-600 hover:bg-emerald-50 text-lg h-16 px-12"
                >
                  Register as Affiliate
                  <ArrowRight className="w-6 h-6 ml-3" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <PayoutRequestModal
          isOpen={showPayoutModal}
          onClose={() => setShowPayoutModal(false)}
          affiliateAccount={affiliateAccount}
          pendingReferrals={approvedReferrals}
          onSuccess={loadData}
        />
      </div>
    </div>
  );
}