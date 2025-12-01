import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Key, Monitor, Smartphone, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";

export default function SessionManagementTab({ onRefresh }) {
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
    } catch (error) {
      console.error("Error loading sessions:", error);
    }
    setIsLoading(false);
  };

  const handleRevokeSession = async (sessionId) => {
    if (!confirm("Are you sure you want to revoke this session? The user will be logged out.")) {
      return;
    }

    try {
      // Update user's sessions
      const updatedSessions = (currentUser.security?.sessions || []).map(s => 
        s.session_id === sessionId ? { ...s, revoked: true } : s
      );

      await base44.auth.updateMe({
        security: {
          ...(currentUser.security || {}),
          sessions: updatedSessions
        }
      });

      toast({
        title: "Session Revoked",
        description: "The session has been terminated"
      });

      await loadSessions();
      if (onRefresh) onRefresh();

    } catch (error) {
      console.error("Error revoking session:", error);
      toast({
        title: "Error",
        description: "Failed to revoke session",
        variant: "destructive"
      });
    }
  };

  const sessions = currentUser?.security?.sessions || [];
  const activeSessions = sessions.filter(s => !s.revoked);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">
          Active Sessions ({activeSessions.length})
        </h3>
      </div>

      {activeSessions.length === 0 ? (
        <Card className="border-2">
          <CardContent className="p-12 text-center">
            <Key className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No active sessions</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {activeSessions.map((session) => {
            const isCurrentSession = session.session_id === 'current'; // Simplified check
            const Icon = session.device?.includes('Mobile') ? Smartphone : Monitor;
            
            return (
              <Card key={session.session_id} className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
                        <Icon className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-bold text-slate-900">{session.device || 'Unknown Device'}</p>
                          {isCurrentSession && (
                            <Badge className="bg-green-100 text-green-700">Current</Badge>
                          )}
                        </div>
                        {session.location && (
                          <p className="text-sm text-slate-600 mb-1">📍 {session.location}</p>
                        )}
                        {session.ip_address && (
                          <p className="text-xs text-slate-500">IP: {session.ip_address}</p>
                        )}
                        <p className="text-xs text-slate-500 mt-2">
                          Created: {format(new Date(session.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                        {session.last_active && (
                          <p className="text-xs text-slate-500">
                            Last active: {format(new Date(session.last_active), 'MMM d, yyyy h:mm a')}
                          </p>
                        )}
                      </div>
                    </div>
                    {!isCurrentSession && (
                      <Button
                        onClick={() => handleRevokeSession(session.session_id)}
                        variant="outline"
                        size="sm"
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}