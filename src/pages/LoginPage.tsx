import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import LogoMark from '@/components/LogoMark';
import { ApiError, authApi, clearKnownAccount } from '@/services/api';
import { normalizeIndianMobile10, isValidIndianMobile10 } from '@/utils/phone';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: { client_id: string; callback: (res: { credential: string }) => void }) => void;
          prompt: (notification?: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void;
          renderButton: (
            element: HTMLElement,
            options?: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

let googleScriptPromise: Promise<void> | null = null;

const loadGoogleScript = () => {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (googleScriptPromise) return googleScriptPromise;
  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity script'));
    document.head.appendChild(script);
  });
  return googleScriptPromise;
};

const getRedirectPath = (searchParams: URLSearchParams): string => {
  const r = searchParams.get('redirect');
  if (!r || !r.startsWith('/') || r.startsWith('//')) return '/eshop/products';
  return r;
};

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, register, googleLogin, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const isFromCheckout =
    searchParams.get('from') === 'checkout' || searchParams.get('redirect') === '/checkout';

  const getInitialIsLogin = (): boolean => {
    if (location.pathname === '/signup') return false;
    const modeParam = searchParams.get('mode');
    if (modeParam === 'signup') return false;
    return true;
  };

  const [isLogin, setIsLogin] = useState<boolean>(getInitialIsLogin);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showResendVerify, setShowResendVerify] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const googleInitializedRef = useRef(false);
  const authFlowRef = useRef({ isLogin, consentAccepted, marketingConsent });
  authFlowRef.current = { isLogin, consentAccepted, marketingConsent };
  const redirectPathRef = useRef(getRedirectPath(searchParams));
  redirectPathRef.current = getRedirectPath(searchParams);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    mobile: '',
  });

  // Redirect if already authenticated (back to the page they came from)
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      navigate(getRedirectPath(searchParams), { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate, searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
        toast({ title: 'Welcome back!', description: 'You have logged in successfully.' });
        navigate(getRedirectPath(searchParams), { replace: true });
      } else {
        if (!formData.name.trim()) {
          toast({
            title: 'Name required',
            description: 'Please enter your full name to create an account.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }
        if (formData.password.length < 8) {
          toast({
            title: 'Password too short',
            description: 'Password must be at least 8 characters long.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }
        if (!consentAccepted) {
          toast({
            title: 'Consent required',
            description: 'Under the DPDP Act 2023, please accept the Terms and Privacy Policy to create an account.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }
        const m = normalizeIndianMobile10(formData.mobile);
        if (formData.mobile.trim()) {
          if (!isValidIndianMobile10(m)) {
            toast({
              title: 'Invalid mobile',
              description: 'Enter a correct 10-digit Indian mobile. Wrong numbers can affect delivery and refunds.',
              variant: 'destructive',
            });
            setIsLoading(false);
            return;
          }
        }
        await register({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          ...(m && formData.mobile.trim() ? { mobile: m } : {}),
          consentToTerms: true,
          marketingConsent,
        });
        toast({
          title: 'Account created!',
          description: 'Please check your email to verify your account. (Check your spam/junk folder if not found)',
        });
        setShowResendVerify(false);
      }
    } catch (error) {
      if (
        isLogin &&
        error instanceof ApiError &&
        (error.code === 'ACCOUNT_NOT_FOUND' || error.status === 404)
      ) {
        clearKnownAccount();
        setIsLogin(false);
        setShowResendVerify(false);
        setFormData((prev) => ({ ...prev, password: '' }));
        toast({
          title: 'Sign up first',
          description: 'No account found with this email. Please create an account first.',
          variant: 'destructive',
        });
        return;
      }

      if (
        isLogin &&
        error instanceof ApiError &&
        error.code === 'EMAIL_NOT_VERIFIED'
      ) {
        setShowResendVerify(true);
        toast({
          title: 'Email verification pending',
          description: error.message,
          variant: 'destructive',
        });
        return;
      }

      let message = 'Something went wrong';
      const errMsg = error instanceof Error ? error.message : '';
      if (errMsg.includes('Invalid credentials') || errMsg.includes('Invalid login')) {
        message = 'Invalid email or password';
      } else if (errMsg.includes('verify your email')) {
        message = errMsg;
        setShowResendVerify(true);
      } else if (errMsg.includes('already exists') || errMsg.includes('already registered')) {
        message = 'An account with this email already exists. Please sign in.';
      } else if (errMsg.includes('Password should be')) {
        message = 'Password should be at least 8 characters';
      } else {
        message = errMsg || message;
      }
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerify = async () => {
    if (!formData.email.trim()) return;
    setIsResending(true);
    try {
      await authApi.resendVerifyEmail(formData.email.trim());
      toast({ title: 'Email sent', description: 'A new verification link was sent to your email. (Check your spam/junk folder if not found)' });
      setShowResendVerify(false);
    } catch {
      toast({ title: 'Error', description: 'Could not send verification email. Try again.', variant: 'destructive' });
    } finally {
      setIsResending(false);
    }
  };

  useEffect(() => {
    if (authLoading || !googleButtonRef.current) return;
    const clientId =
      (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
      '568634545277-2nbbq573i3elvtod45uo77qvrm0np5p5.apps.googleusercontent.com';
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !googleButtonRef.current || !window.google?.accounts?.id) return;
        if (!googleInitializedRef.current) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async (res) => {
              const {
                isLogin: currentlyLogin,
                consentAccepted: hasConsent,
                marketingConsent: hasMarketing,
              } = authFlowRef.current;

              if (!currentlyLogin && !hasConsent) {
                toast({
                  title: 'Consent required',
                  description:
                    'Under the DPDP Act 2023, please accept the Terms and Privacy Policy before signing up with Google.',
                  variant: 'destructive',
                });
                return;
              }

              setIsLoading(true);
              try {
                await googleLogin(res.credential, {
                  mode: currentlyLogin ? 'signin' : 'signup',
                  consentToTerms: !currentlyLogin ? hasConsent : undefined,
                  marketingConsent: !currentlyLogin ? hasMarketing : undefined,
                });
                toast({
                  title: 'Welcome!',
                  description: currentlyLogin
                    ? 'Signed in with Google successfully.'
                    : 'Account created with Google successfully.',
                });
                navigate(redirectPathRef.current, { replace: true });
              } catch (error) {
                if (
                  currentlyLogin &&
                  error instanceof ApiError &&
                  (error.code === 'ACCOUNT_NOT_FOUND' || error.status === 404)
                ) {
                  clearKnownAccount();
                  const payload = error.data as { email?: string; name?: string } | undefined;
                  if (payload?.email || payload?.name) {
                    setFormData((prev) => ({
                      ...prev,
                      email: payload.email || prev.email,
                      name: prev.name || payload.name || '',
                    }));
                  }
                  setIsLogin(false);
                  toast({
                    title: 'Sign up first',
                    description:
                      'No account found for this Google email. Please accept the terms and sign up first.',
                    variant: 'destructive',
                  });
                  return;
                }

                toast({
                  title: 'Error',
                  description: error instanceof Error ? error.message : 'Failed to sign in with Google',
                  variant: 'destructive',
                });
              } finally {
                setIsLoading(false);
              }
            },
          });
          googleInitializedRef.current = true;
        }
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          text: isLogin ? 'signin_with' : 'signup_with',
          width: Math.min(360, googleButtonRef.current.clientWidth || 360),
        });
      })
      .catch(() => {
        toast({
          title: 'Google login unavailable',
          description: 'Failed to load Google Identity Services.',
          variant: 'destructive',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [isLogin, authLoading, googleLogin, navigate, toast]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-[100dvh] bg-background flex items-center justify-center p-4 sm:p-6">
      <SEO
        title={isLogin ? 'Login' : 'Sign Up'}
        description={isLogin ? 'Sign in to your Innovative Hub account.' : 'Create your Innovative Hub account.'}
        path={isLogin ? '/login' : '/signup'}
        noIndex
      />
      <div className="w-full max-w-md">
        {/* Mobile-friendly back + shop escape (browser Back works after replace-safe redirects from Account/Checkout) */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <Button
            type="button"
            variant="ghost"
            className="gap-2 min-h-[44px] pl-2 pr-3 -ml-2 touch-manipulation shrink-0"
            onClick={() => navigate(-1)}
            aria-label="Go back to previous page"
          >
            <ArrowLeft className="w-5 h-5 shrink-0" />
            <span className="text-sm font-medium">Back</span>
          </Button>
          <Link
            to="/eshop"
            className="text-sm font-semibold text-primary min-h-[44px] inline-flex items-center touch-manipulation px-2 text-right truncate max-w-[55%]"
          >
            Continue shopping
          </Link>
        </div>

        {/* Logo — shop home so users stay in the store flow */}
        <div className="text-center mb-6 sm:mb-8">
          <Link to="/eshop" className="mb-4 mx-auto block w-fit">
            <LogoMark variant="auth" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            {isLogin ? 'Sign in to your account' : 'Join Innovative Hub today'}
          </p>
          {isFromCheckout && (
            <p className="mt-3 text-xs sm:text-sm text-primary bg-primary/10 border border-primary/20 rounded-lg px-3 py-2">
              Please sign in or create an account to complete your checkout.
            </p>
          )}
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-xl p-4 sm:p-6 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name - Only for Register */}
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  className="pl-10 pr-10"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground touch-manipulation"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {!isLogin && (
                <p className="text-xs text-muted-foreground">Password must be at least 8 characters</p>
              )}
              {isLogin && (
                <div className="text-right">
                  <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                    Forgot Password?
                  </Link>
                </div>
              )}
            </div>

            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile (optional)</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="mobile"
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="10-digit mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  If you add a number, use the correct mobile you can be reached on. Wrong numbers may delay or cancel delivery; paid amounts may be non-refundable per policy.
                </p>
              </div>
            )}

            {/* DPDP Act 2023 Explicit Consent Checkboxes */}
            {!isLogin && (
              <div className="space-y-3 pt-2 pb-1 text-xs border-t border-border/60">
                <div className="flex items-start space-x-2.5">
                  <Checkbox
                    id="dpdp-consent"
                    checked={consentAccepted}
                    onCheckedChange={(checked) => setConsentAccepted(checked === true)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="dpdp-consent" className="text-xs text-muted-foreground leading-snug cursor-pointer font-normal">
                    I agree to the{' '}
                    <Link to="/terms-conditions" target="_blank" className="text-primary underline">
                      Terms & Conditions
                    </Link>{' '}
                    and acknowledge the collection & processing of my personal data under the{' '}
                    <Link to="/privacy-policy" target="_blank" className="text-primary underline">
                      Privacy Policy
                    </Link>{' '}
                    in compliance with the Digital Personal Data Protection Act, 2023 (DPDP Act). I confirm I am 18 years or older (or have parental/guardian consent). <span className="text-destructive">*</span>
                  </Label>
                </div>
                <div className="flex items-start space-x-2.5">
                  <Checkbox
                    id="marketing-consent"
                    checked={marketingConsent}
                    onCheckedChange={(checked) => setMarketingConsent(checked === true)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="marketing-consent" className="text-xs text-muted-foreground leading-snug cursor-pointer font-normal">
                    (Optional) I consent to receiving technical updates, hardware product releases, and workshop notifications. You can withdraw this consent anytime.
                  </Label>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <Button type="submit" className="w-full min-h-[48px] touch-manipulation" disabled={isLoading}>
              {isLoading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </Button>

            {/* Resend verification (shown when login failed due to unverified email) */}
            {showResendVerify && (
              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full min-h-[44px] touch-manipulation"
                  disabled={isResending}
                  onClick={handleResendVerify}
                >
                  {isResending ? 'Sending...' : 'Resend verification email'}
                </Button>
              </div>
            )}
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          {/* Google Login - fit inside mobile viewport, no horizontal overflow */}
          <div className="w-full flex justify-center min-w-0 max-w-full">
            <div ref={googleButtonRef} className="w-full max-w-sm min-w-0 max-w-full overflow-hidden" />
          </div>

          {/* Toggle Login/Register */}
          <p className="text-center mt-6 text-sm text-muted-foreground py-2">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setShowResendVerify(false);
              }}
              className="ml-1 text-primary hover:underline font-medium touch-manipulation min-h-[44px] inline-flex items-center"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        <p className="text-center mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground min-h-[44px] inline-flex items-center touch-manipulation">
            Marketing site
          </Link>
          <Link to="/eshop" className="hover:text-foreground min-h-[44px] inline-flex items-center touch-manipulation">
            E-Shop home
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
