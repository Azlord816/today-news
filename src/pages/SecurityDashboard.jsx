
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Shield, Activity, Lock, Key, AlertTriangle, CheckCircle, XCircle, Clock, Eye, Download, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

import AuditLogsTab from "../components/security/AuditLogsTab";
import DataSubjectRequestsTab from "../components/security/DataSubjectRequestsTab";
import SessionManagementTab from "../components/security/SessionManagementTab";
import SecuritySettingsTab from "../components/security/SecuritySettingsTab";
import SellerPayoutManagement from "../components/security/SellerPayoutManagement"; // New import
import EscrowMonitor from "../components/admin/EscrowMonitor"; // New import

export default function SecurityDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [dsrRequests, setDsrRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user.role !== 'admin') {
        toast({
          title: "Access Denied",
          description: "Only administrators can access security dashboard",
          variant: "destructive"
        });
        navigate(createPageUrl("Dashboard"));
        return;
      }

      const [logs, requests] = await Promise.all([
        base44.entities.AuditLog.list('-created_date', 100),
        base44.entities.DataSubjectRequest.list()
      ]);

      setAuditLogs(logs);
      setDsrRequests(requests);

    } catch (error) {
      console.error("Error loading security data:", error);
      toast({
        title: "Error",
        description: "Failed to load security data",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-rose-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-slate-600">Loading security dashboard...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') {
    return null;
  }

  const stats = {
    totalLogs: auditLogs.length,
    criticalEvents: auditLogs.filter(l => l.severity === 'critical').length,
    pendingRequests: dsrRequests.filter(r => r.status === 'pending').length,
    recentLogins: auditLogs.filter(l => l.action === 'user.login' && 
      new Date(l.created_date) > new Date(Date.now() - 24*60*60*1000)).length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-rose-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-red-600 to-rose-700 rounded-2xl flex items-center justify-center shadow-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                Security & Compliance
              </h1>
              <p className="text-slate-600 mt-1">Monitor security events and manage data privacy</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Events", value: stats.totalLogs, icon: Activity, color: "from-blue-500 to-indigo-600" },
              { label: "Critical Events", value: stats.criticalEvents, icon: AlertTriangle, color: "from-red-500 to-rose-600" },
              { label: "Pending DSR", value: stats.pendingRequests, icon: Clock, color: "from-amber-500 to-orange-600" },
              { label: "Recent Logins", value: stats.recentLogins, icon: Key, color: "from-emerald-500 to-teal-600" }
            ].map((stat) => (
              <Card key={stat.label} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4 text-center">
                  <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mx-auto mb-2`}>
                    <stat.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                  <p className="text-xs text-slate-600">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Tabbed Content */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <Tabs defaultValue="audit" className="w-full">
              <TabsList className="grid w-full grid-cols-6"> {/* Changed from grid-cols-5 to grid-cols-6 */}
                <TabsTrigger value="audit">
                  <Activity className="w-4 h-4 mr-2" />
                  Audit Logs
                </TabsTrigger>
                <TabsTrigger value="dsr">
                  <Eye className="w-4 h-4 mr-2" />
                  Data Requests
                  {stats.pendingRequests > 0 && (
                    <Badge className="ml-2 bg-red-500 text-white">{stats.pendingRequests}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="payouts">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Seller Payouts
                </TabsTrigger>
                <TabsTrigger value="escrow"> {/* New tab trigger */}
                  <Shield className="w-4 h-4 mr-2" />
                  Escrow Monitor
                </TabsTrigger>
                <TabsTrigger value="sessions">
                  <Key className="w-4 h-4 mr-2" />
                  Sessions
                </TabsTrigger>
                <TabsTrigger value="settings">
                  <Lock className="w-4 h-4 mr-2" />
                  Settings
                </TabsTrigger>
              </TabsList>

              <TabsContent value="audit" className="mt-6">
                <AuditLogsTab logs={auditLogs} onRefresh={loadData} />
              </TabsContent>

              <TabsContent value="dsr" className="mt-6">
                <DataSubjectRequestsTab requests={dsrRequests} onRefresh={loadData} />
              </TabsContent>

              <TabsContent value="payouts" className="mt-6">
                <SellerPayoutManagement onRefresh={loadData} />
              </TabsContent>

              <TabsContent value="escrow" className="mt-6"> {/* New tab content */}
                <EscrowMonitor onRefresh={loadData} />
              </TabsContent>

              <TabsContent value="sessions" className="mt-6">
                <SessionManagementTab onRefresh={loadData} />
              </TabsContent>

              <TabsContent value="settings" className="mt-6">
                <SecuritySettingsTab onRefresh={loadData} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
