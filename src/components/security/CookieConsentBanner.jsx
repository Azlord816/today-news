import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, X, Settings as SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function CookieConsentBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [consent, setConsent] = useState({
    necessary: true,
    analytics: false,
    marketing: false
  });

  useEffect(() => {
    checkConsent();
  }, []);

  const checkConsent = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);

      if (user?.privacy?.cookie_consent) {
        // Already consented
        setShowBanner(false);
      } else {
        // Show banner after 1 second
        setTimeout(() => setShowBanner(true), 1000);
      }
    } catch (error) {
      // Not logged in - show banner
      setTimeout(() => setShowBanner(true), 1000);
    }
  };

  const saveConsent = async (accepted = 'all') => {
    const consentData = {
      version: "1.0",
      necessary: true,
      analytics: accepted === 'all' ? true : consent.analytics,
      marketing: accepted === 'all' ? true : consent.marketing,
      consented_at: new Date().toISOString()
    };

    if (currentUser) {
      try {
        await base44.auth.updateMe({
          privacy: {
            ...(currentUser.privacy || {}),
            cookie_consent: consentData
          }
        });
      } catch (error) {
        console.error("Error saving consent:", error);
      }
    }

    // Save to localStorage as fallback
    localStorage.setItem('cookieConsent', JSON.stringify(consentData));
    setShowBanner(false);
    setShowSettings(false);
  };

  return (
    <>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4"
          >
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-2xl border-2 border-slate-200 p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Cookie className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-900 mb-2">We value your privacy</h3>
                  <p className="text-sm text-slate-600 mb-4">
                    We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. 
                    By clicking "Accept All", you consent to our use of cookies.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      onClick={() => saveConsent('all')}
                      className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white"
                    >
                      Accept All
                    </Button>
                    <Button
                      onClick={() => saveConsent('necessary')}
                      variant="outline"
                    >
                      Necessary Only
                    </Button>
                    <Button
                      onClick={() => setShowSettings(true)}
                      variant="ghost"
                    >
                      <SettingsIcon className="w-4 h-4 mr-2" />
                      Customize
                    </Button>
                  </div>
                </div>
                <Button
                  onClick={() => setShowBanner(false)}
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cookie Preferences</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <Label className="font-semibold text-base">Necessary Cookies</Label>
                <p className="text-sm text-slate-600 mt-1">
                  Required for the website to function properly. Cannot be disabled.
                </p>
              </div>
              <Switch checked={true} disabled />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1">
                <Label className="font-semibold text-base">Analytics Cookies</Label>
                <p className="text-sm text-slate-600 mt-1">
                  Help us understand how visitors interact with our website.
                </p>
              </div>
              <Switch
                checked={consent.analytics}
                onCheckedChange={(checked) => setConsent({...consent, analytics: checked})}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1">
                <Label className="font-semibold text-base">Marketing Cookies</Label>
                <p className="text-sm text-slate-600 mt-1">
                  Used to track visitors across websites to display relevant ads.
                </p>
              </div>
              <Switch
                checked={consent.marketing}
                onCheckedChange={(checked) => setConsent({...consent, marketing: checked})}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettings(false)}>
              Cancel
            </Button>
            <Button onClick={() => saveConsent('custom')}>
              Save Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}