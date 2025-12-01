import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, AlertTriangle, Info, Search } from "lucide-react";
import { format } from "date-fns";

export default function AuditLogsTab({ logs, onRefresh }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");

  const filteredLogs = logs.filter(log => {
    const matchesSearch = !searchTerm || 
      log.actor_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.object_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSeverity = severityFilter === "all" || log.severity === severityFilter;
    const matchesAction = actionFilter === "all" || log.action?.startsWith(actionFilter);

    return matchesSearch && matchesSeverity && matchesAction;
  });

  const getSeverityBadge = (severity) => {
    const config = {
      info: { color: "bg-blue-100 text-blue-700", icon: Info },
      warning: { color: "bg-amber-100 text-amber-700", icon: AlertTriangle },
      critical: { color: "bg-red-100 text-red-700", icon: AlertTriangle }
    };
    const { color, icon: Icon } = config[severity] || config.info;
    return (
      <Badge className={color}>
        <Icon className="w-3 h-3 mr-1" />
        {severity?.toUpperCase()}
      </Badge>
    );
  };

  const uniqueActions = [...new Set(logs.map(l => l.action?.split('.')[0]).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex-1 min-w-64">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Action Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            {uniqueActions.map(action => (
              <SelectItem key={action} value={action}>{action}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Logs List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <Card className="border-2">
            <CardContent className="p-12 text-center">
              <Activity className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No audit logs found</p>
            </CardContent>
          </Card>
        ) : (
          filteredLogs.map((log) => (
            <Card key={log.id} className="border-2 hover:border-indigo-200 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getSeverityBadge(log.severity)}
                      <Badge variant="outline" className="capitalize">
                        {log.action}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {format(new Date(log.created_date), 'MMM d, yyyy h:mm:ss a')}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900">
                        {log.actor_name || log.actor_email}
                      </p>
                      {log.object_name && (
                        <p className="text-sm text-slate-600">
                          {log.object_type}: {log.object_name}
                        </p>
                      )}
                      {log.ip_address && (
                        <p className="text-xs text-slate-500">IP: {log.ip_address}</p>
                      )}
                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <div className="mt-2 p-2 bg-slate-50 rounded text-xs">
                          <pre className="whitespace-pre-wrap">{JSON.stringify(log.metadata, null, 2)}</pre>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}