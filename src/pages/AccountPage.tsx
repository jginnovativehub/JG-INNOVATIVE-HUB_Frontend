import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  Package, Heart, Settings, MapPin, LogOut,
  ChevronRight, ExternalLink, Truck, Clock, CheckCircle2,
  Plus, Pencil, Trash2, Eye, EyeOff, ShoppingCart,
  Copy, Check, GraduationCap, Calendar, ShieldCheck, Download, AlertTriangle
} from 'lucide-react';
import Layout from '../components/Layout';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { ordersApi, userApi, sessionsApi, consultationApi, projectBookingApi, workshopsApi, internshipsApi, privacyApi, Order, Address, SessionSlot, Workshop, InternshipApplication } from '../services/api';
import { formatPrice } from '@/utils/price';
import { normalizeIndianMobile10, isValidIndianMobile10 } from '@/utils/phone';
import { PLACEHOLDER_IMAGE } from '@/constants/media';

const AccountPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading, logout, refreshUser } = useAuth();
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const hasAppliedReturnToRef = useRef(false);
  const { addToCart } = useCart();
  const { items: wishlistItems, removeFromWishlist } = useWishlist();


  const [enrolledWorkshops, setEnrolledWorkshops] = useState<Workshop[]>([]);
  const [internshipApplications, setInternshipApplications] = useState<InternshipApplication[]>([]);
  const [isLoadingEnrollments, setIsLoadingEnrollments] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadEnrollments = async () => {
      setIsLoadingEnrollments(true);
      try {
        const [workshopResult, internshipResult] = await Promise.all([
          workshopsApi.getEnrolled(),
          internshipsApi.getMyApplications(),
        ]);
        if (cancelled) return;
        if (workshopResult.success) setEnrolledWorkshops(workshopResult.data);
        if (internshipResult.success) setInternshipApplications(internshipResult.data);
      } catch (err) {
        if (!cancelled) console.error('Failed to load enrollments:', err);
      } finally {
        if (!cancelled) setIsLoadingEnrollments(false);
      }
    };
    if (user) {
      loadEnrollments();
    }
    return () => { cancelled = true; };
  }, [user]);

  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  
  // Consultations states
  const [consultations, setConsultations] = useState<any[]>([]);
  const [isLoadingConsultations, setIsLoadingConsultations] = useState(false);

  // Sessions states
  const [studentSessions, setStudentSessions] = useState<SessionSlot[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  
  // Settings form state
  const [profileForm, setProfileForm] = useState({ name: '', mobile: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  
  // Address form state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressForm, setAddressForm] = useState<Omit<Address, '_id'>>({
    fullName: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  // DPDP Act Compliance & Privacy State
  const [isExportingData, setIsExportingData] = useState(false);
  const [nomineeForm, setNomineeForm] = useState({
    name: user?.nominee?.name || '',
    relationship: user?.nominee?.relationship || '',
    contact: user?.nominee?.contact || '',
    email: user?.nominee?.email || '',
  });
  const [isSavingNominee, setIsSavingNominee] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(user?.consent?.marketingConsent ?? false);
  const [isSavingConsent, setIsSavingConsent] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (user?.nominee) {
      setNomineeForm({
        name: user.nominee.name || '',
        relationship: user.nominee.relationship || '',
        contact: user.nominee.contact || '',
        email: user.nominee.email || '',
      });
    }
    if (user?.consent) {
      setMarketingConsent(Boolean(user.consent.marketingConsent));
    }
  }, [user]);

  const returnTo = searchParams.get('returnTo');
  const tabParam = searchParams.get('tab');

  // Redirect if not authenticated; preserve returnTo so after login they go back (e.g. checkout)
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      const redirectPath = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')
        ? returnTo
        : '/account';
      navigate('/login?redirect=' + encodeURIComponent(redirectPath), { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate, returnTo]);

  // Load user data into forms
  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || user.email?.split('@')[0] || '', mobile: user.mobile || '' });
      setAddresses(user.addresses || []);
    }
  }, [user]);

  useEffect(() => {
    const allowed = ['orders', 'wishlist', 'enrollments', 'settings', 'addresses', 'logout', 'sessions'] as const;
    if (tabParam && (allowed as readonly string[]).includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Open addresses tab and optionally Add Address dialog when coming from checkout (returnTo)
  useEffect(() => {
    if (tabParam === 'addresses') {
      if (returnTo && !hasAppliedReturnToRef.current && user) {
        hasAppliedReturnToRef.current = true;
        if ((user.addresses || []).length === 0) {
          setIsAddressDialogOpen(true);
        }
      }
    }
  }, [tabParam, returnTo, user]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'orders') next.delete('tab');
    else next.set('tab', value);
    setSearchParams(next, { replace: true });
  };

  const copyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedOrderId(orderId);
      toast({ title: 'Copied', description: 'Order ID copied to clipboard.' });
      window.setTimeout(() => setCopiedOrderId((id) => (id === orderId ? null : id)), 2000);
    } catch {
      toast({ title: 'Could not copy', description: 'Copy the ID manually.', variant: 'destructive' });
    }
  };

  // Fetch orders from API
  useEffect(() => {
    let cancelled = false;
    const fetchOrders = async () => {
      setIsLoadingOrders(true);
      try {
        const response = await ordersApi.getMyOrders();
        if (!cancelled && response.success) {
          setOrders(response.data);
        }
      } catch {
        if (!cancelled) setOrders([]);
      } finally {
        if (!cancelled) setIsLoadingOrders(false);
      }
    };
    
    if (isAuthenticated && user?.role !== 'admin') {
      fetchOrders();
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  // Fetch booked sessions and consultations
  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      if (!isAuthenticated || user?.role === 'admin') return;
      setIsLoadingSessions(true);
      setIsLoadingConsultations(true);
      try {
        const [sessionRes, consultRes, projectRes] = await Promise.all([
            sessionsApi.getStudentSessions(),
            consultationApi.getMyConsultations(),
            projectBookingApi.getMyBookings().catch(() => ({ success: true, data: [] }))
          ]);
          if (!cancelled) {
            if (sessionRes.success) setStudentSessions(sessionRes.data);
            
            const combined = [
              ...(consultRes.success ? consultRes.data.map((c: any) => ({...c, _type: 'consultation'})) : []),
              ...(projectRes.success ? projectRes.data.map((p: any) => ({...p, _type: 'project'})) : [])
            ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            
            setConsultations(combined);
          }
      } catch (err) {
        console.error('Failed to fetch sessions/consultations:', err);
      } finally {
        if (!cancelled) {
          setIsLoadingSessions(false);
          setIsLoadingConsultations(false);
        }
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.role]);

  // Get wishlist products - wishlistItems is Product[]
  const wishlistProducts = wishlistItems;

  // Handle profile update
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = normalizeIndianMobile10(profileForm.mobile);
    if (profileForm.mobile.trim() && !isValidIndianMobile10(m)) {
      toast({
        title: 'Invalid mobile',
        description: 'Enter a correct 10-digit Indian mobile.',
        variant: 'destructive',
      });
      return;
    }
    setIsSavingProfile(true);
    try {
      const res = await userApi.updateProfile({
        name: profileForm.name,
        ...(profileForm.mobile.trim() ? { mobile: m } : {}),
      });
      if (res.success) {
        await refreshUser();
        toast({ title: 'Profile updated', description: 'Your profile has been updated successfully.' });
      }
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Failed to update profile',
        variant: 'destructive' 
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast({ title: 'Error', description: 'Password must be at least 8 characters', variant: 'destructive' });
      return;
    }
    
    setIsSavingPassword(true);
    try {
      await userApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await refreshUser();
      toast({ title: 'Password changed', description: 'Your password has been updated successfully.' });
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Failed to change password',
        variant: 'destructive' 
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  // Handle address save
  const handleAddressSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.role === 'admin') {
      toast({ title: 'Not allowed', description: 'Admins cannot save addresses.', variant: 'destructive' });
      return;
    }
    const mobileDigits = addressForm.mobile.replace(/\D/g, '');
    if (mobileDigits.length < 10) {
      toast({ title: 'Invalid mobile', description: 'Enter a valid mobile number (at least 10 digits).', variant: 'destructive' });
      return;
    }
    const pin = addressForm.pincode.trim();
    if (!/^\d{6}$/.test(pin)) {
      toast({ title: 'Invalid pincode', description: 'Enter a 6-digit Indian pincode.', variant: 'destructive' });
      return;
    }
    if (!addressForm.fullName.trim() || !addressForm.addressLine1.trim() || !addressForm.city.trim() || !addressForm.state.trim()) {
      toast({ title: 'Missing fields', description: 'Please fill all required address fields.', variant: 'destructive' });
      return;
    }
    try {
      const res = editingAddress?._id
        ? await userApi.updateAddress(editingAddress._id, addressForm)
        : await userApi.addAddress(addressForm);
      if (res.success && res.data) {
        setAddresses(res.data.addresses || []);
        toast({ title: 'Address saved', description: 'Your address has been saved.' });
        setIsAddressDialogOpen(false);
        resetAddressForm();
        await refreshUser();
        if (returnTo) {
          navigate(returnTo, { replace: true });
        }
      }
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Failed to save address',
        variant: 'destructive' 
      });
    }
  };

  // Get stable id for an address (backend may use _id or id)

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(dateStr));
  };
  const getAddressId = (addr: Address) => String((addr as Address & { id?: string })._id ?? (addr as Address & { id?: string }).id ?? '');

  // Handle address delete
  const handleAddressDelete = async (addressId: string) => {
    if (!addressId) return;
    try {
      await userApi.deleteAddress(addressId);
      setAddresses((prev) => prev.filter((addr) => getAddressId(addr) !== String(addressId)));
      await refreshUser();
      toast({ title: 'Address deleted', description: 'The address has been removed.' });
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Failed to delete address',
        variant: 'destructive' 
      });
    }
  };

  // DPDP Act Privacy Handlers
  const handleExportData = async () => {
    setIsExportingData(true);
    try {
      await privacyApi.exportData();
      toast({
        title: 'Data archive downloaded',
        description: 'Your complete personal data report has been generated under DPDP Act Section 11.',
      });
    } catch (err) {
      toast({
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Could not export data.',
        variant: 'destructive',
      });
    } finally {
      setIsExportingData(false);
    }
  };

  const handleSaveNominee = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingNominee(true);
    try {
      await privacyApi.updateNominee(nomineeForm);
      await refreshUser();
      toast({
        title: 'Nominee updated',
        description: 'Your nominee under DPDP Act Section 14 has been recorded.',
      });
    } catch (err) {
      toast({
        title: 'Failed to update nominee',
        description: err instanceof Error ? err.message : 'Could not save nominee details.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingNominee(false);
    }
  };

  const handleSaveConsent = async () => {
    setIsSavingConsent(true);
    try {
      await privacyApi.updateConsentPreferences({ marketingConsent });
      await refreshUser();
      toast({
        title: 'Consent preferences updated',
        description: 'Your data processing preferences have been saved under DPDP Act Section 6(4).',
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Could not update consent preferences.',
        variant: 'destructive',
      });
    } finally {
      setIsSavingConsent(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      const res = await privacyApi.deleteAccount({
        password: deletePassword,
        reason: deleteReason,
      });
      toast({
        title: 'Account deleted',
        description: res.message || 'Your account and personal data have been permanently erased.',
      });
      setIsDeleteDialogOpen(false);
      logout({ clearKnownAccount: true });
      navigate('/');
    } catch (err) {
      toast({
        title: 'Deletion failed',
        description: err instanceof Error ? err.message : 'Could not delete account. Check your password or pending orders.',
        variant: 'destructive',
      });
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // Handle set default address (any address can be set as default)
  const handleSetDefault = async (addressId: string) => {
    if (!addressId) return;
    try {
      const res = await userApi.setDefaultAddress(addressId);
      if (res.success && res.data?.addresses) {
        setAddresses(res.data.addresses);
      } else {
        setAddresses((prev) =>
          prev.map((addr) => ({
            ...addr,
            isDefault: getAddressId(addr) === String(addressId),
          }))
        );
      }
      await refreshUser();
      toast({ title: 'Default address updated' });
    } catch (error) {
      toast({ 
        title: 'Error', 
        description: error instanceof Error ? error.message : 'Failed to set default address',
        variant: 'destructive' 
      });
    }
  };

  // Reset address form
  const resetAddressForm = () => {
    setEditingAddress(null);
    setAddressForm({
      fullName: '',
      mobile: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
      isDefault: false,
    });
  };

  // Open edit address dialog
  const openEditAddress = (address: Address) => {
    setEditingAddress(address);
    setAddressForm({
      fullName: address.fullName,
      mobile: address.mobile,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      isDefault: address.isDefault || false,
    });
    setIsAddressDialogOpen(true);
  };

  // Handle logout
  const handleLogout = async () => {
    await logout();
    navigate('/');
    toast({ title: 'Logged out', description: 'You have been logged out successfully.' });
  };

  // Move wishlist item to cart
  const moveToCart = (product: typeof wishlistProducts[0]) => {
    addToCart(product);
    removeFromWishlist(product._id);
    toast({ title: 'Added to cart', description: `${product.name} has been moved to your cart.` });
  };

  // Get order status badge
  const getOrderStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'outline' | 'destructive'; icon: React.ReactNode }> = {
      'Placed': { variant: 'secondary', icon: <Clock className="w-3 h-3" /> },
      'Packed': { variant: 'outline', icon: <Package className="w-3 h-3" /> },
      'Shipped': { variant: 'default', icon: <Truck className="w-3 h-3" /> },
      'Delivered': { variant: 'default', icon: <CheckCircle2 className="w-3 h-3" /> },
    };
    const config = statusConfig[status] || statusConfig['Placed'];
    return (
      <Badge variant={config.variant} className="gap-1">
        {config.icon}
        {status}
      </Badge>
    );
  };

  if (authLoading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO title="My Account" description="Manage your Innovative Hub account, orders, and addresses." path="/account" noIndex />
      <div className="network-bg py-6 sm:py-8 md:py-12 min-h-screen min-h-[100dvh]">
        <div className="container mx-auto px-3 sm:px-4 max-w-7xl">
          {/* Production E-Commerce Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
            {/* Account Sidebar Navigation */}
            <div className="space-y-4">
              {/* User Identity Card */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                  {(user?.name || user?.email || 'U')[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Hello,</p>
                  <h2 className="text-base font-bold text-foreground truncate leading-tight">
                    {user?.name || user?.email?.split('@')[0] || 'User'}
                  </h2>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{user?.email}</p>
                </div>
              </div>

              {/* Account Navigation Menu */}
              <div className="bg-card border border-border rounded-2xl p-2 shadow-sm space-y-1">
                <button
                  type="button"
                  onClick={() => handleTabChange('orders')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'orders'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Package className="w-4.5 h-4.5" />
                    <span>My Orders</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>

                

                <button
                  type="button"
                  onClick={() => handleTabChange('consultations')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'consultations'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock className="w-4.5 h-4.5" />
                    <span>My Projects & Consultations</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('wishlist')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'wishlist'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Heart className="w-4.5 h-4.5" />
                    <span>Wishlist</span>
                  </div>
                  {wishlistProducts.length > 0 && (
                    <Badge variant={activeTab === 'wishlist' ? 'secondary' : 'default'} className="text-xs">
                      {wishlistProducts.length}
                    </Badge>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('enrollments')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'enrollments'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <GraduationCap className="w-4.5 h-4.5" />
                    <span>My Enrollments</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>


                <button
                  type="button"
                  onClick={() => handleTabChange('addresses')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'addresses'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4.5 h-4.5" />
                    <span>Saved Addresses</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('settings')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'settings'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Settings className="w-4.5 h-4.5" />
                    <span>Account Settings</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('privacy')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeTab === 'privacy'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-4.5 h-4.5" />
                    <span>Privacy & Data Rights</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-60" />
                </button>

                <div className="pt-2 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => handleTabChange('logout')}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeTab === 'logout'
                        ? 'bg-destructive text-destructive-foreground shadow-sm'
                        : 'text-destructive hover:bg-destructive/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="w-4.5 h-4.5" />
                      <span>Logout</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="min-w-0">
              <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">

            {/* My Orders Tab */}
            <TabsContent value="orders" className="space-y-4">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    Order History
                  </CardTitle>
                  <CardDescription>View and track your orders</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingOrders ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">No orders yet</p>
                      <Button asChild>
                        <Link to="/eshop">Start Shopping</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <div
                          key={order._id}
                          className="border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:flex-wrap">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="font-mono text-xs sm:text-sm font-semibold text-foreground break-all">
                                    {order._id}
                                  </p>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 gap-1 shrink-0"
                                    onClick={() => copyOrderId(order._id)}
                                  >
                                    {copiedOrderId === order._id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                    {copiedOrderId === order._id ? 'Copied' : 'Copy ID'}
                                  </Button>
                                </div>
                                <Badge variant="secondary" className="text-[10px] w-fit">
                                  {order.products.length} items
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Short ref: <span className="font-mono text-foreground">#{order._id.slice(-8).toUpperCase()}</span>
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                })}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span>Payment: <span className="font-medium text-foreground">{order.paymentStatus}</span></span>
                                <span>•</span>
                                <span>Method: <span className="font-medium text-foreground">{order.paymentMethod || '—'}</span></span>
                              </div>
                              <p className="text-sm font-semibold text-primary">₹{formatPrice(order.totalAmount)}</p>
                            </div>
                            <div className="flex flex-col sm:items-end gap-2">
                              {getOrderStatusBadge(order.orderStatus)}
                              <div className="flex gap-2">
                                {order.trackingLink && (
                                  <Button variant="outline" size="sm" asChild>
                                    <a href={order.trackingLink} target="_blank" rel="noopener noreferrer" className="gap-1">
                                      <Truck className="w-3 h-3" />
                                      Track
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </Button>
                                )}
                                <Button variant="ghost" size="sm" className="gap-1" asChild>
                                  <Link to={`/order/${order._id}`}>
                                    View Details
                                    <ChevronRight className="w-3 h-3" />
                                  </Link>
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Wishlist Tab */}
            <TabsContent value="wishlist" className="space-y-4">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    My Wishlist
                  </CardTitle>
                  <CardDescription>Products you've saved for later</CardDescription>
                </CardHeader>
                <CardContent>
                  {wishlistProducts.length === 0 ? (
                    <div className="text-center py-12">
                      <Heart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">Your wishlist is empty</p>
                      <Button asChild>
                        <Link to="/eshop/products">Browse Products</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {wishlistProducts.map((product) => (
                        <div
                          key={product._id}
                          className="border border-border rounded-lg p-4 hover:bg-muted/30 transition-colors"
                        >
                          <Link to={`/product/${product._id}`}>
                            <img
                              src={product.images[0] || PLACEHOLDER_IMAGE}
                              alt={product.name}
                              width={200}
                              height={128}
                              className="w-full h-32 object-cover rounded-md mb-3"
                              loading="lazy"
                              decoding="async"
                            />
                          </Link>
                          <h4 className="font-medium text-sm line-clamp-2 mb-2">{product.name}</h4>
                          <div className="flex items-center gap-2 mb-3">
                            <span className="font-bold text-primary">₹{formatPrice(product.price)}</span>
                            <span className="text-xs text-muted-foreground line-through">₹{formatPrice(product.mrp)}</span>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="flex-1 gap-1"
                              onClick={() => moveToCart(product)}
                            >
                              <ShoppingCart className="w-3 h-3" />
                              Add to Cart
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeFromWishlist(product._id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            {/* Enrollments Tab */}
            <TabsContent value="enrollments" className="space-y-6">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    My Workshop Enrollments
                  </CardTitle>
                  <CardDescription>Track the workshops you are enrolled in</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {isLoadingEnrollments ? (
                      <p className="text-sm text-muted-foreground">Loading enrollments...</p>
                    ) : enrolledWorkshops.length === 0 ? (
                      <p className="text-sm text-muted-foreground border border-dashed rounded-xl p-6 text-center">You have not enrolled in any workshops yet.</p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {enrolledWorkshops.map((workshop) => (
                          <Link key={workshop._id} to={`/workshop/${workshop._id}`} className="block rounded-xl border border-border p-4 hover:border-primary/50 transition-colors">
                            <p className="font-semibold text-sm">{workshop.title}</p>
                            <p className="text-xs text-muted-foreground mt-2">{formatDate(workshop.date)} • {workshop.time}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-primary" />
                    My Internship Applications
                  </CardTitle>
                  <CardDescription>View the status of your internship applications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {isLoadingEnrollments ? (
                      <p className="text-sm text-muted-foreground">Loading applications...</p>
                    ) : internshipApplications.length === 0 ? (
                      <p className="text-sm text-muted-foreground border border-dashed rounded-xl p-6 text-center">You have not submitted an internship application yet.</p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {internshipApplications.map((application) => (
                          <div key={application._id} className="rounded-xl border border-border p-4">
                            <p className="font-semibold text-sm capitalize">{application.category || 'Internship'} application</p>
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-xs text-muted-foreground">Status:</span>
                              <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0">{application.status.replace('-', ' ')}</Badge>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-2">Submitted: {formatDate(application.createdAt)}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>


            {/* Settings Tab */}
            <TabsContent value="settings" className="space-y-4">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Tutor Options CTA */}
                {/* Tutor Workspace (Approved Tutors) */}
                {user?.role === 'tutor' && user?.tutorStatus === 'approved' && (
                  <Card className="bg-[#101726]/60 backdrop-blur-sm border-primary/40 md:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-primary flex items-center gap-2">
                        <GraduationCap className="w-5 h-5" />
                        Tutor Workspace
                      </CardTitle>
                      <CardDescription>
                        You are registered as an instructor. Access your dashboard to manage courses, curriculum, lectures and session slot bookings.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button onClick={() => navigate('/tutor-dashboard')} className="gap-2 font-semibold">
                        Go to Tutor Dashboard
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </CardContent>
                  </Card>
                )}

                

                
                {/* Profile Settings */}
                <Card className="bg-card/60 backdrop-blur-sm border-border">
                  <CardHeader>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>
                      Update your name and mobile. Use a number you can be reached on for delivery — wrong numbers may affect delivery and refunds.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleProfileUpdate} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          placeholder="Your name"
                          className="bg-background/50"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          value={user?.email || ''}
                          disabled
                          className="bg-muted/50"
                        />
                        <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="mobile">Mobile Number</Label>
                        <Input
                          id="mobile"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel"
                          value={profileForm.mobile}
                          onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                          placeholder="10-digit mobile"
                          className="bg-background/50"
                        />
                        <p className="text-xs text-muted-foreground">
                          Use a correct number. Wrong contact details may delay or cancel delivery; refunds may not apply.
                        </p>
                      </div>
                      <Button type="submit" disabled={isSavingProfile}>
                        {isSavingProfile ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Password Settings */}
                <Card className="bg-card/60 backdrop-blur-sm border-border">
                  <CardHeader>
                    <CardTitle>Change Password</CardTitle>
                    <CardDescription>Update your account password</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <div className="relative">
                          <Input
                            id="currentPassword"
                            type={showPasswords.current ? 'text' : 'password'}
                            value={passwordForm.currentPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                            placeholder="••••••••"
                            className="bg-background/50 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          >
                            {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <div className="relative">
                          <Input
                            id="newPassword"
                            type={showPasswords.new ? 'text' : 'password'}
                            value={passwordForm.newPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                            placeholder="••••••••"
                            className="bg-background/50 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          >
                            {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <div className="relative">
                          <Input
                            id="confirmPassword"
                            type={showPasswords.confirm ? 'text' : 'password'}
                            value={passwordForm.confirmPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                            placeholder="••••••••"
                            className="bg-background/50 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          >
                            {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <Button type="submit" disabled={isSavingPassword}>
                        {isSavingPassword ? 'Updating...' : 'Update Password'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Addresses Tab */}
            <TabsContent value="addresses" className="space-y-4">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="w-5 h-5" />
                      Address Book
                    </CardTitle>
                    <CardDescription>Manage your delivery addresses</CardDescription>
                  </div>
                  <Dialog open={isAddressDialogOpen} onOpenChange={(open) => {
                    setIsAddressDialogOpen(open);
                    if (!open) resetAddressForm();
                  }}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="gap-1">
                        <Plus className="w-4 h-4" />
                        Add Address
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>{editingAddress ? 'Edit Address' : 'Add New Address'}</DialogTitle>
                        <DialogDescription>
                          {editingAddress ? 'Update the address details below' : 'Enter the address details below'}
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleAddressSave} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="fullName">Full Name</Label>
                            <Input
                              id="fullName"
                              value={addressForm.fullName}
                              onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="addrMobile">Mobile</Label>
                            <Input
                              id="addrMobile"
                              value={addressForm.mobile}
                              onChange={(e) => setAddressForm({ ...addressForm, mobile: e.target.value })}
                              required
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="addressLine1">Address Line 1</Label>
                          <Input
                            id="addressLine1"
                            value={addressForm.addressLine1}
                            onChange={(e) => setAddressForm({ ...addressForm, addressLine1: e.target.value })}
                            placeholder="House no, Street name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
                          <Input
                            id="addressLine2"
                            value={addressForm.addressLine2}
                            onChange={(e) => setAddressForm({ ...addressForm, addressLine2: e.target.value })}
                            placeholder="Area, Landmark"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="city">City</Label>
                            <Input
                              id="city"
                              value={addressForm.city}
                              onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="state">State</Label>
                            <Input
                              id="state"
                              value={addressForm.state}
                              onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pincode">Pincode</Label>
                            <Input
                              id="pincode"
                              value={addressForm.pincode}
                              onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                              required
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="isDefault"
                            checked={addressForm.isDefault}
                            onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                            className="rounded border-border"
                          />
                          <Label htmlFor="isDefault" className="text-sm font-normal cursor-pointer">
                            Set as default address
                          </Label>
                        </div>
                        <DialogFooter>
                          <Button type="submit">
                            {editingAddress ? 'Update Address' : 'Add Address'}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {addresses.length === 0 ? (
                    <div className="text-center py-12">
                      <MapPin className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">No saved addresses</p>
                      <Button onClick={() => setIsAddressDialogOpen(true)}>
                        Add Your First Address
                      </Button>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {addresses.map((address) => {
                        const addrId = getAddressId(address);
                        return (
                        <div
                          key={addrId}
                          className={`border rounded-lg p-4 relative ${
                            address.isDefault ? 'border-primary bg-primary/5' : 'border-border'
                          }`}
                        >
                          {address.isDefault && (
                            <Badge className="absolute top-2 right-2" variant="default">
                              Default
                            </Badge>
                          )}
                          <h4 className="font-medium mb-1">{address.fullName}</h4>
                          <p className="text-sm text-muted-foreground mb-1">{address.mobile}</p>
                          <p className="text-sm text-muted-foreground">
                            {address.addressLine1}
                            {address.addressLine2 && `, ${address.addressLine2}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {address.city}, {address.state} - {address.pincode}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2 mt-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditAddress(address)}
                              className="w-full sm:w-auto"
                            >
                              <Pencil className="w-3 h-3 mr-1" />
                              Edit
                            </Button>
                            {!address.isDefault && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSetDefault(addrId)}
                                className="w-full sm:w-auto"
                              >
                                Set Default
                              </Button>
                            )}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive w-full sm:w-auto"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Address?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete this address? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => handleAddressDelete(addrId)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ); })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>



            
            <TabsContent value="consultations" className="space-y-4">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    My Projects & Consultations
                  </CardTitle>
                  <CardDescription>Track the progress of your product development projects.</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingConsultations ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                    </div>
                  ) : consultations.length === 0 ? (
                    <div className="text-center py-12">
                      <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">No product development projects yet</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {consultations.map((consultation: any) => {
                        const stages = ['Idea Submitted', 'Requirement Discussion', 'Project Confirmation', 'Design & Development', 'Testing & Delivery', 'Completed'];
                        const currentStageIndex = stages.indexOf(consultation.processStage || 'Idea Submitted');
                        
                        return (
                        <div key={consultation._id} className="p-6 rounded-xl border border-border bg-background shadow-sm">
                          <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
                            <div>
                              <h4 className="font-bold text-lg text-foreground">{consultation.productName || 'Product Idea'}</h4>
                              <p className="text-sm text-muted-foreground mt-1">Category: {consultation.productCategory || 'N/A'}</p>
                            </div>
                            <div className="text-right">
                              <Badge className="bg-primary/10 text-primary shadow-none border-none">
                                {consultation.processStage || 'Idea Submitted'}
                              </Badge>
                              <p className="text-xs text-muted-foreground mt-2">
                                Submitted: {new Date(consultation.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          
                          {/* Progress Tracker */}
                            {consultation._type === 'project' ? (
                            <div className="relative mt-8 mb-4 px-2">
                              <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -translate-y-1/2 rounded-full overflow-hidden">
                                 <div 
                                   className="h-full bg-primary transition-all duration-500 ease-in-out"
                                   style={{ width: `${(currentStageIndex / (stages.length - 1)) * 100}%` }}
                                 />
                              </div>
                              <div className="relative flex justify-between">
                                {stages.map((stage, idx) => {
                                  const isCompleted = idx <= currentStageIndex;
                                  const isActive = idx === currentStageIndex;
                                  return (
                                    <div key={stage} className="flex flex-col items-center">
                                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold z-10 transition-colors duration-300 ${isCompleted ? 'bg-primary text-white shadow-md shadow-primary/30' : 'bg-muted text-muted-foreground border-2 border-background'}`}>
                                        {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                                      </div>
                                      <span className={`text-[10px] sm:text-xs mt-2 font-medium text-center hidden sm:block w-20 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                                        {stage}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            ) : (
                              <div className="mt-4 pt-4 border-t border-border/40">
                                <p className="text-sm text-muted-foreground flex items-center gap-2">
                                  <Clock className="w-4 h-4" />
                                  We will contact you shortly to schedule your 1-on-1 consultation session.
                                </p>
                              </div>
                            )}
                          
                        </div>
                      )})}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>


            

            {/* Logout Tab */}
            <TabsContent value="logout" className="space-y-4">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-destructive">
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </CardTitle>
                  <CardDescription>You will be logged out of your account</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center py-8">
                    <p className="text-muted-foreground mb-6 text-center">
                      Are you sure you want to sign out? You'll need to log in again to access your account.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <Button variant="outline" onClick={() => setActiveTab('orders')}>
                        Cancel
                      </Button>
                      <Button variant="destructive" onClick={handleLogout} className="gap-2">
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Privacy & DPDP Act Data Rights Tab */}
            <TabsContent value="privacy" className="space-y-6">
              <Card className="bg-card/60 backdrop-blur-sm border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-primary" />
                    Digital Personal Data Protection & Statutory Rights
                  </CardTitle>
                  <CardDescription>
                    Manage your statutory rights under India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Section 11: Right to Access & Export Data */}
                  <div className="p-4 rounded-xl border border-border bg-background space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Download className="w-4 h-4 text-primary" />
                          Download My Personal Data Archive (Section 11)
                        </h4>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          Export a machine-readable JSON summary of all personal data, orders, enrollments, and third-party processors.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleExportData}
                        disabled={isExportingData}
                        className="shrink-0 text-xs min-h-[38px] flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" />
                        {isExportingData ? 'Generating Archive...' : 'Download Data (.JSON)'}
                      </Button>
                    </div>
                  </div>

                  {/* Section 14: Right to Nominate */}
                  <div className="p-4 rounded-xl border border-border bg-background space-y-3">
                    <div>
                      <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary" />
                        Register a Nominee (Section 14)
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Designate an individual who shall exercise your data rights in the event of death or incapacity.
                      </p>
                    </div>

                    <form onSubmit={handleSaveNominee} className="grid sm:grid-cols-2 gap-3 pt-2">
                      <div className="space-y-1">
                        <Label htmlFor="nom-name" className="text-xs">Nominee Full Name</Label>
                        <Input
                          id="nom-name"
                          value={nomineeForm.name}
                          onChange={(e) => setNomineeForm({ ...nomineeForm, name: e.target.value })}
                          placeholder="Full name of nominee"
                          className="text-xs"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="nom-rel" className="text-xs">Relationship</Label>
                        <Input
                          id="nom-rel"
                          value={nomineeForm.relationship}
                          onChange={(e) => setNomineeForm({ ...nomineeForm, relationship: e.target.value })}
                          placeholder="e.g. Spouse, Parent, Sibling"
                          className="text-xs"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="nom-contact" className="text-xs">Nominee Mobile / Phone</Label>
                        <Input
                          id="nom-contact"
                          value={nomineeForm.contact}
                          onChange={(e) => setNomineeForm({ ...nomineeForm, contact: e.target.value })}
                          placeholder="10-digit mobile"
                          className="text-xs"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="nom-email" className="text-xs">Nominee Email (Optional)</Label>
                        <Input
                          id="nom-email"
                          type="email"
                          value={nomineeForm.email}
                          onChange={(e) => setNomineeForm({ ...nomineeForm, email: e.target.value })}
                          placeholder="nominee@example.com"
                          className="text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 pt-1">
                        <Button type="submit" size="sm" disabled={isSavingNominee} className="text-xs">
                          {isSavingNominee ? 'Saving Nominee...' : 'Save Nominee'}
                        </Button>
                      </div>
                    </form>
                  </div>

                  {/* Section 6(4): Consent & Communications */}
                  <div className="p-4 rounded-xl border border-border bg-background space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-foreground">
                          Marketing & Technical Updates Consent (Section 6)
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Receive announcements regarding new robotics kits, technical workshops, and engineering updates. You can opt out at any time.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="text-xs cursor-pointer select-none text-muted-foreground" htmlFor="acc-marketing">
                          {marketingConsent ? 'Subscribed' : 'Opted Out'}
                        </label>
                        <input
                          id="acc-marketing"
                          type="checkbox"
                          checked={marketingConsent}
                          onChange={(e) => setMarketingConsent(e.target.checked)}
                          className="w-4 h-4 rounded text-primary"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleSaveConsent}
                          disabled={isSavingConsent}
                          className="text-xs min-h-[36px]"
                        >
                          {isSavingConsent ? 'Saving...' : 'Update Preference'}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Grievance Redressal Direct Link */}
                  <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      Grievance Redressal & Contact Officer (Section 13)
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Have concerns about how your data is being handled? Contact our Grievance Officer at{' '}
                      <strong className="text-foreground">grievance@innovative-hub.com</strong> or submit an official grievance ticket online.
                    </p>
                    <Link
                      to="/privacy-policy#grievance"
                      className="inline-flex items-center gap-1.5 text-xs text-primary underline font-medium hover:text-primary/80 pt-1"
                    >
                      File Official Privacy Grievance Ticket &rarr;
                    </Link>
                  </div>

                  {/* Section 12(3): Right to Erasure / Delete Account */}
                  <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/5 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-destructive flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                        Right to Erasure & Account Deletion (Section 12(3))
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Permanently delete your profile and personal data. Per DPDP Act Section 8(7), invoice records required under Indian financial and GST regulations will be retained in an anonymized format without personal identifiers.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setIsDeleteDialogOpen(true)}
                      className="text-xs min-h-[38px]"
                    >
                      Delete My Account & Personal Data
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Account Deletion Confirmation Dialog */}
              <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-destructive flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      Confirm Account & Data Deletion
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      This action permanently removes your personal profile, wishlist, and cart from Innovative Hub under Section 12 of the DPDP Act. This action cannot be reversed.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-3 py-2">
                    {user?.authProvider === 'email' && (
                      <div className="space-y-1.5">
                        <Label htmlFor="del-pass" className="text-xs">Confirm Your Password</Label>
                        <Input
                          id="del-pass"
                          type="password"
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder="Enter your account password"
                          className="text-xs"
                        />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label htmlFor="del-reason" className="text-xs">Reason for Deletion (Optional)</Label>
                      <Input
                        id="del-reason"
                        value={deleteReason}
                        onChange={(e) => setDeleteReason(e.target.value)}
                        placeholder="Help us understand why you are leaving"
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <DialogFooter className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsDeleteDialogOpen(false)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={isDeletingAccount}
                      onClick={handleDeleteAccount}
                      className="text-xs"
                    >
                      {isDeletingAccount ? 'Deleting Account...' : 'Permanently Delete Everything'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          </Tabs>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AccountPage;
