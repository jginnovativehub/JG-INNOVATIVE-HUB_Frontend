import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Settings, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export interface ConsentPreferences {
  essential: boolean; // Always true
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
  version: string;
}

const STORAGE_KEY = 'jg_dpdp_consent_v1';

export const getStoredConsent = (): ConsentPreferences | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const CookieConsentBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const saved = getStoredConsent();
    if (!saved) {
      // Delay showing banner slightly for smooth initial page load
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    } else {
      setAnalyticsEnabled(saved.analytics);
      setMarketingEnabled(saved.marketing);
    }
  }, []);

  // Listen for open preferences event from Footer or Account page
  useEffect(() => {
    const handleOpen = () => {
      const saved = getStoredConsent();
      if (saved) {
        setAnalyticsEnabled(saved.analytics);
        setMarketingEnabled(saved.marketing);
      }
      setIsModalOpen(true);
    };

    window.addEventListener('open-cookie-preferences', handleOpen);
    return () => window.removeEventListener('open-cookie-preferences', handleOpen);
  }, []);

  const savePreferences = (analytics: boolean, marketing: boolean) => {
    const prefs: ConsentPreferences = {
      essential: true,
      analytics,
      marketing,
      timestamp: new Date().toISOString(),
      version: 'DPDP-2023-v1.0',
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
    setAnalyticsEnabled(analytics);
    setMarketingEnabled(marketing);
    setIsVisible(false);
    setIsModalOpen(false);
  };

  const handleAcceptAll = () => {
    savePreferences(true, true);
  };

  const handleDeclineNonEssential = () => {
    savePreferences(false, false);
  };

  const handleSaveCustom = () => {
    savePreferences(analyticsEnabled, marketingEnabled);
  };

  if (!isVisible && !isModalOpen) return null;

  return (
    <>
      {/* Fixed bottom consent banner for first-time visitors */}
      {isVisible && !isModalOpen && (
        <div
          role="region"
          aria-label="Privacy & Cookie Notice"
          className="fixed bottom-0 inset-x-0 z-50 p-4 md:p-6 bg-card/95 backdrop-blur-md border-t border-border shadow-2xl animate-fade-in"
        >
          <div className="container mx-auto max-w-6xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 max-w-3xl">
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Your Privacy & Data Choices (DPDP Act, 2023)
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Innovative Hub collects necessary data to deliver electronics components, manage workshop registrations, and secure your session. We comply with India's{' '}
                  <strong className="text-foreground font-medium">Digital Personal Data Protection Act, 2023</strong>. You have the right to choose which non-essential cookies and processing you consent to, and you can withdraw consent at any time. Read our{' '}
                  <Link to="/privacy-policy" className="text-primary underline hover:text-primary/80">
                    Privacy Policy
                  </Link>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0 justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(true)}
                className="text-xs min-h-[38px] flex items-center gap-1.5 touch-manipulation"
              >
                <Settings className="w-3.5 h-3.5" />
                Customize
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDeclineNonEssential}
                className="text-xs min-h-[38px] touch-manipulation"
              >
                Essential Only
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleAcceptAll}
                className="text-xs min-h-[38px] touch-manipulation"
              >
                Accept All
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for granular consent management */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Manage Privacy & Consent Preferences
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Pursuant to Section 6 of the Digital Personal Data Protection Act, 2023 (DPDP Act), you may give, review, or withdraw consent for personal data processing at any time.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Strictly Essential */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-lg border border-border bg-muted/30">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">Strictly Essential Cookies & Storage</p>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-primary/20 text-primary">
                    Always Active
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Required for user authentication, security, cart persistence, and checkout order processing. These cannot be switched off.
                </p>
              </div>
              <Switch checked={true} disabled />
            </div>

            {/* Analytics */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-lg border border-border">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Analytics & Performance</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Aggregated telemetry to measure page traffic and platform stability without identifying you individually.
                </p>
              </div>
              <Switch
                checked={analyticsEnabled}
                onCheckedChange={setAnalyticsEnabled}
                aria-label="Toggle analytics cookies"
              />
            </div>

            {/* Marketing & Updates */}
            <div className="flex items-start justify-between gap-4 p-3 rounded-lg border border-border">
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Marketing & Product Notifications</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Allows us to send hardware updates, discount coupons, and workshop schedules tailored to your technical interests.
                </p>
              </div>
              <Switch
                checked={marketingEnabled}
                onCheckedChange={setMarketingEnabled}
                aria-label="Toggle marketing consent"
              />
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDeclineNonEssential}
              className="text-xs w-full sm:w-auto"
            >
              Reject Non-Essential
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveCustom}
              className="text-xs w-full sm:w-auto flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              Save My Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CookieConsentBanner;
