import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL, developedProductsApi, DevelopedProduct, productDevContentApi, ProductDevContentItem, fetchWithAuth } from '../services/api';
import { loadFormDraft, saveFormDraft, clearFormDraft, saveFileDrafts, loadFileDrafts, clearFileDrafts } from '@/utils/formDraft';
import {
  ShieldCheck, Wrench, LayoutGrid, ArrowRight, Mail, Phone, Cpu, CircuitBoard,
  Settings, Zap, CheckCircle2, ChevronRight, FileCode, Factory, Clock, Users, WrenchIcon,
  Wifi, Box, Bot, RefreshCcw, Package, Search, Sparkles, MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useToast } from '@/hooks/use-toast';
import SEO from '@/components/SEO';
import { getBaseUrl, SITE_NAME } from '@/lib/seo';
import { buildBreadcrumbListNode } from '@/lib/breadcrumbJsonLd';
import Layout from '../components/Layout';
import ProjectBookingForm from '../components/ProjectBookingForm';
import ScrollReveal from '@/components/ScrollReveal';
import { useAuth } from '../context/AuthContext';

// Map icon strings from DB to actual Lucide components
const IconMap: Record<string, React.ElementType> = {
  CircuitBoard, Cpu, Settings, Zap, ShieldCheck, Wrench, LayoutGrid, ArrowRight,
  Mail, Phone, CheckCircle2, ChevronRight, FileCode, Factory, Clock, Users, WrenchIcon,
  Wifi, Box, Bot, RefreshCcw, Package,
};

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
  };
}

interface RazorpayInstance {
  on: (event: string, callback: (response: RazorpayFailedResponse) => void) => void;
  open: () => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

type WindowWithRazorpay = Window & {
  Razorpay?: RazorpayConstructor;
};

const categories = [
  { label: 'All Projects', value: '' },
  { label: 'IoT Solutions', value: 'iot' },
  { label: 'Robotics', value: 'robotics' },
  { label: 'Custom PCB', value: 'pcb' },
  { label: 'STEM Education', value: 'education' },
];

const CONSULTATION_DRAFT_KEY = 'ih_proddev_consultation_draft';
const CONSULTATION_DOCS_KEY = 'ih_proddev_consultation_docs';
const CONSULTATION_IMGS_KEY = 'ih_proddev_consultation_imgs';

const EMPTY_CONSULTATION_FORM = {
  name: '',
  company: '',
  email: '',
  phone: '',
  productName: '',
  detailedDescription: '',
  comments: '',
  agreedToTerms: false,
};

const ProductDevelopmentPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParam = searchParams.get('search') || '';
  const categoryParam = searchParams.get('category') || '';

  const [searchTerm, setSearchTerm] = useState(searchParam);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [products, setProducts] = useState<DevelopedProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dynamic Content State
  const [processSteps, setProcessSteps] = useState<ProductDevContentItem[]>([]);
  const [services, setServices] = useState<ProductDevContentItem[]>([]);
  const [faqs, setFaqs] = useState<ProductDevContentItem[]>([]);

  // Form State (autosaved so details remain filled across login redirect)
  const [formData, setFormData] = useState(() =>
    loadFormDraft(CONSULTATION_DRAFT_KEY, EMPTY_CONSULTATION_FORM)
  );
  const [documents, setDocuments] = useState<File[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    saveFormDraft(CONSULTATION_DRAFT_KEY, formData);
  }, [formData]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadFileDrafts(CONSULTATION_DOCS_KEY), loadFileDrafts(CONSULTATION_IMGS_KEY)])
      .then(([docs, imgs]) => {
        if (cancelled) return;
        if (docs.length > 0) setDocuments((prev) => (prev.length > 0 ? prev : docs));
        if (imgs.length > 0) setImages((prev) => (prev.length > 0 ? prev : imgs));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => setSearchTerm(searchParam), [searchParam]);
  useEffect(() => setSelectedCategory(categoryParam), [categoryParam]);

  useEffect(() => {
    const hashId = location.hash?.replace(/^#/, '');
    if (!hashId) return;
    const scrollToSection = () => {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    const timer = window.setTimeout(scrollToSection, isLoading ? 120 : 60);
    return () => window.clearTimeout(timer);
  }, [location.hash, isLoading, processSteps.length, services.length]);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    const curSearch = searchParams.get('search') || '';
    const curCategory = searchParams.get('category') || '';
    if (trimmed === curSearch && selectedCategory === curCategory) return;

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (trimmed) next.set('search', trimmed);
        else next.delete('search');
        if (selectedCategory) next.set('category', selectedCategory);
        else next.delete('category');
        return next;
      },
      { replace: true }
    );
  }, [searchTerm, selectedCategory, searchParams, setSearchParams]);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const res = await productDevContentApi.getAll();
        if (res.success && res.data) {
          setProcessSteps(res.data.filter((item) => item.type === 'process'));
          setServices(res.data.filter((item) => item.type === 'service'));
          setFaqs(res.data.filter((item) => item.type === 'faq'));
        }
      } catch (err) {
        console.error('Failed to load page content:', err);
      }
    };
    loadContent();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setIsLoading(true);
      try {
        const res = await developedProductsApi.getAll({
          search: searchTerm.trim() || undefined,
          category: selectedCategory || undefined,
        });
        if (res.success && res.data) {
          setProducts(res.data);
        }
      } catch (err) {
        console.error('Failed to load developed products:', err);
      } finally {
        setIsLoading(false);
      }
    };
    const delayDebounce = setTimeout(loadProducts, 300);
    return () => clearTimeout(delayDebounce);
  }, [searchTerm, selectedCategory]);

  const handleCategoryChange = (value: string) => setSelectedCategory(value);
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
  };

  const loadRazorpay = () =>
    new Promise<void>((resolve, reject) => {
      if ((window as WindowWithRazorpay).Razorpay) return resolve();
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Razorpay'));
      document.body.appendChild(script);
    });

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      saveFormDraft(CONSULTATION_DRAFT_KEY, formData);
      const [docsSaved, imgsSaved] = await Promise.all([
        saveFileDrafts(CONSULTATION_DOCS_KEY, documents),
        saveFileDrafts(CONSULTATION_IMGS_KEY, images),
      ]);
      toast({
        title: 'Login Required',
        description:
          docsSaved && imgsSaved
            ? 'Please login to book a consultation slot. Your form details are saved.'
            : 'Please login to book a consultation slot. Your form details are saved (large attachments over 1.5 MB will need to be re-selected).',
      });
      return navigate(`/login?redirect=${encodeURIComponent('/product-development#consultation')}`);
    }

    if (!formData.name || !formData.email || !formData.phone || !formData.productName || !formData.detailedDescription || !formData.agreedToTerms) {
      return toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please fill out all mandatory fields and agree to the Terms & Conditions.',
      });
    }
    setIsSubmitting(true);
    try {
      await loadRazorpay();
      const orderData = await fetchWithAuth<{ orderId: string; amount: number; currency: string; keyId: string }>('/api/contact/consultation/order', { method: 'POST' });
      const RazorpayClient = (window as WindowWithRazorpay).Razorpay;
      if (!RazorpayClient) {
        throw new Error('Payment gateway could not be initialized.');
      }

      const options: Record<string, unknown> = {
        key: orderData.data?.keyId,
        amount: orderData.data?.amount,
        currency: orderData.data?.currency,
        name: 'Innovative Hub',
        description: 'Product Development Consultation',
        order_id: orderData.data?.orderId,
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const compiledMessage = `
Product Name: ${formData.productName}
Company: ${formData.company || 'N/A'}

Detailed Description:
${formData.detailedDescription}

Comments:
${formData.comments}`;

            const payload = new FormData();
            payload.append('name', formData.name);
            payload.append('email', formData.email);
            payload.append('phone', formData.phone);
            payload.append('subject', 'Product Development Consultation Booking');
            payload.append('message', compiledMessage);
            payload.append('razorpay_order_id', response.razorpay_order_id);
            payload.append('razorpay_payment_id', response.razorpay_payment_id);
            payload.append('razorpay_signature', response.razorpay_signature);
            if (formData.company) payload.append('company', formData.company);
            payload.append('productName', formData.productName);
            payload.append('detailedDescription', formData.detailedDescription);
            documents.forEach((doc) => payload.append('files', doc));
            images.forEach((img) => payload.append('files', img));

            const token = localStorage.getItem('authToken');
            const res = await fetch(`${API_BASE_URL}/api/contact/consultation/submit`, {
              method: 'POST',
              headers: { ...(token && { Authorization: `Bearer ${token}` }) },
              body: payload,
            });
            if (!res.ok) throw new Error('Payment verified but failed to book.');

            toast({
              title: 'Consultation Booked!',
              description: 'Payment successful. Our team will contact you shortly. Please check your spam/junk folder for confirmation.',
            });
            clearFormDraft(CONSULTATION_DRAFT_KEY);
            clearFileDrafts(CONSULTATION_DOCS_KEY);
            clearFileDrafts(CONSULTATION_IMGS_KEY);
            setFormData(EMPTY_CONSULTATION_FORM);
            setDocuments([]);
            setImages([]);
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Payment verified but failed to book. Contact support.';
            toast({
              variant: 'destructive',
              title: 'Verification Failed',
              description: msg,
            });
          }
        },
        prefill: {
          name: formData.name,
          email: formData.email,
          contact: formData.phone,
        },
        theme: {
          color: '#1184d4',
        },
      };

      const rzp = new RazorpayClient(options);
      rzp.on('payment.failed', (response: RazorpayFailedResponse) => {
        toast({
          variant: 'destructive',
          title: 'Payment Failed',
          description: response.error?.description || 'Payment was cancelled or failed.',
        });
      });
      rzp.open();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      toast({
        variant: 'destructive',
        title: 'Error',
        description: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const productDevJsonLd = useMemo(() => {
    const baseUrl = getBaseUrl();
    const pageUrl = `${baseUrl}/product-development`;
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `Product Development & Custom Hardware Engineering | ${SITE_NAME}`,
        description:
          'End-to-end custom hardware product development in India: PCB design, embedded firmware, IoT prototyping, 3D enclosures, testing, and manufacturing support.',
        isPartOf: { '@id': `${baseUrl}/#website` },
      },
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: 'Product Development & Custom Hardware Engineering',
        serviceType: 'Custom Hardware Product Development',
        url: pageUrl,
        description:
          'Transform your innovative idea into a real electronic product. From concept, PCB design, embedded firmware, prototyping, testing, to final manufacturing support.',
        provider: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: baseUrl,
        },
        areaServed: {
          '@type': 'Country',
          name: 'India',
        },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Hardware Product Development Capabilities',
          itemListElement: [
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Custom PCB Design & Schematic Routing' } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Embedded Firmware & IoT Development' } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Rapid Prototyping & 3D Printing Enclosures' } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Testing, DFM & Manufacturing Support' } },
          ],
        },
      },
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Product Development', path: '/product-development' },
      ]),
    ];

    if (faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.title,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.description,
          },
        })),
      });
    }

    return JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  }, [faqs]);

  return (
    <Layout>
      <SEO
        title="Product Development & Custom Hardware Engineering"
        description="End-to-end hardware product development by Innovative Hub. From concept, PCB design, embedded firmware, prototyping, and testing to manufacturing support."
        keywords="product development, custom hardware engineering, PCB design India, embedded firmware, IoT prototyping, robotics engineering Odisha, electronics manufacturing support, Innovative Hub"
        path="/product-development"
        jsonLd={[productDevJsonLd]}
      />

      <div className="network-bg min-h-screen text-foreground">
        {/* 1. HERO SECTION */}
        <section className="relative py-12 md:py-20 overflow-hidden border-b border-border/10">
          <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
          <div className="container mx-auto px-4 relative z-10 max-w-5xl text-center">
            <nav className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-muted-foreground mb-5" aria-label="Breadcrumb">
              <Link to="/" className="hover:text-foreground transition-colors">
                Home
              </Link>
              <span aria-hidden>/</span>
              <span className="text-foreground font-medium">Product Development</span>
            </nav>

            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              End-to-End Hardware Engineering
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground tracking-tight mb-6 leading-tight">
              Product Development,{' '}
              <span className="text-primary">Hardware Reimagined</span>
            </h1>

            <p className="text-base md:text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Transform your innovative idea into a real electronic product. From concept, PCB design, embedded firmware, rapid prototyping, and testing to manufacturing support — we build complete hardware solutions.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Button
                size="lg"
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-6 text-base font-bold shadow-lg shadow-primary/20 w-full sm:w-auto transition-all hover:scale-[1.02]"
                onClick={() => document.getElementById('project-booking')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Start Your Project
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-primary/40 hover:border-primary text-foreground hover:bg-primary/10 px-8 py-6 text-base font-semibold w-full sm:w-auto transition-all"
                onClick={() => document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' })}
              >
                View Our Work
              </Button>
            </div>

            {/* Key Engineering Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {[
                { value: '50+', label: 'Projects Shipped' },
                { value: '15+', label: 'Technologies' },
                { value: '2-4 wks', label: 'First Prototype' },
                { value: '100%', label: 'IP Ownership' },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  className="bg-card/60 backdrop-blur-sm border border-border/60 rounded-2xl p-4 sm:p-5 shadow-sm hover:border-primary/40 transition-colors"
                >
                  <div className="text-2xl md:text-3xl font-extrabold text-primary mb-1">{stat.value}</div>
                  <div className="text-[11px] sm:text-xs text-muted-foreground uppercase tracking-wider font-semibold">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONSULTATION CALLOUT BANNER */}
        <section className="py-8 md:py-10 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="bg-card/60 backdrop-blur-sm border border-primary/25 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
              <div className="flex items-start gap-4 text-center md:text-left">
                <div className="hidden sm:flex w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 items-center justify-center text-primary shrink-0 mt-0.5">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-1.5">
                    Facing technical hurdles in your hardware build?
                  </h2>
                  <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                    Overcome schematic, PCB routing, embedded firmware, or manufacturing challenges with a 1-on-1 review from our senior engineers.
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                className="rounded-full px-7 py-5 text-sm sm:text-base font-bold shadow-lg shadow-primary/20 shrink-0 w-full md:w-auto"
                onClick={() => document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Book Consultation
              </Button>
            </div>
          </div>
        </section>

        {/* 2. PROCESS SECTION */}
        <section className="py-12 md:py-16 bg-muted/5 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-6xl">
            <ScrollReveal>
              <div className="text-center mb-12 max-w-2xl mx-auto">
                <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
                  Our Engineering Process
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground">
                  A transparent, milestone-driven workflow — from your concept to a market-ready hardware product.
                </p>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 relative">
              {processSteps.length > 0 && processSteps.map((item, i) => (
                <ScrollReveal key={item._id} direction="up" delay={i * 100} className="relative z-10 h-full">
                  <div className="bg-card/60 backdrop-blur-sm border border-border/60 hover:border-primary/45 rounded-2xl p-6 text-center h-full shadow-sm card-hover-effect flex flex-col items-center group">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center text-base font-extrabold mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      {item.stepNumber || `0${i + 1}`}
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-2.5 leading-tight">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. SERVICES / CAPABILITIES SECTION */}
        <section className="py-12 md:py-16 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-6xl">
            <ScrollReveal>
              <div className="text-center mb-12 max-w-2xl mx-auto">
                <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
                  Our Capabilities
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground">
                  One engineering team, one line of accountability — complete hardware and firmware capabilities under one roof.
                </p>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {services.length > 0 && services.map((prov, i) => {
                const Icon = prov.icon && IconMap[prov.icon] ? IconMap[prov.icon] : LayoutGrid;
                return (
                  <ScrollReveal key={prov._id} direction="up" delay={(i % 3) * 100}>
                    <div
                      className="flex flex-col bg-card/60 backdrop-blur-sm border border-border/60 hover:border-primary/45 rounded-2xl p-6 card-hover-effect h-full group cursor-pointer shadow-sm"
                      onClick={() => document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2.5">{prov.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed flex-1 mb-5">{prov.description}</p>
                      <div className="flex items-center text-primary text-sm font-semibold mt-auto">
                        Learn more <ArrowRight className="w-4 h-4 ml-1.5 transform group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. OUR WORK (PORTFOLIO GRID) */}
        <section id="work" className="py-12 md:py-16 bg-muted/10 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
                  Our Work
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base max-w-xl">
                  Real hardware engineered and shipped across IoT, robotics, and embedded systems. Click any project for full engineering details.
                </p>
              </div>

              {/* Search and Filter */}
              <div className="flex flex-col gap-3 w-full md:w-auto md:items-end">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search projects by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 h-10 w-full bg-card/60 border-border/60"
                  />
                </div>

                <div className="flex flex-wrap gap-2 justify-start md:justify-end">
                  {categories.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleCategoryChange(cat.value)}
                      className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 ${
                        selectedCategory === cat.value
                          ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                          : 'bg-card/60 border border-border/60 hover:border-primary/50 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 bg-card/60 backdrop-blur-sm border border-border/60 rounded-2xl max-w-lg mx-auto">
                <LayoutGrid className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-bold text-foreground mb-1.5">No Projects Found</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
                  We couldn&apos;t find any projects matching your search query or filters.
                </p>
                <Button onClick={handleResetFilters} variant="outline" size="sm" className="rounded-full">
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                  <Card
                    key={product._id}
                    onClick={() => navigate(`/product-development/${product._id}`)}
                    className="bg-card/60 backdrop-blur-sm border border-border/60 hover:border-primary/50 rounded-2xl overflow-hidden card-hover-effect cursor-pointer flex flex-col justify-between group shadow-md"
                  >
                    <div className="relative aspect-video bg-muted/30 overflow-hidden">
                      <img
                        src={product.images?.[0]?.url || '/images/project-kit-bg.jpg'}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/project-kit-bg.jpg';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <Badge className="bg-primary text-primary-foreground border-none text-[10px] uppercase tracking-wider font-bold shadow-sm">
                          {product.tag}
                        </Badge>
                      </div>
                    </div>
                    <CardHeader className="p-5 pb-2">
                      <CardTitle className="text-lg font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {product.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 py-0 flex-1">
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mb-4">
                        {product.description}
                      </p>
                      {product.features && product.features.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {product.features.slice(0, 3).map((feat) => (
                            <Badge key={feat} variant="outline" className="text-[10px] py-0 px-2 font-semibold bg-background/50 border-border/60">
                              {feat}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="p-5 pt-4 mt-auto border-t border-border/40 flex items-center justify-between text-primary">
                      <span className="text-sm font-bold">Deep Dive</span>
                      <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. CONSULTATION & WHY CHOOSE US */}
        <section id="consultation" className="py-12 md:py-16 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
              {/* Left: Why Choose Us */}
              <div className="space-y-6 lg:sticky lg:top-28">
                <div>
                  <span className="text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full inline-block mb-3">
                    Engineering Excellence
                  </span>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
                    Why Choose Innovative Hub
                  </h2>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                    Numbers, disciplined engineering, and real production outcomes — built for startups, enterprises, and academic innovators.
                  </p>
                </div>

                <div className="space-y-4">
                  {[
                    { title: 'End-to-End Development', desc: 'One dedicated engineering team from schematic concept all the way to mass production.', icon: LayoutGrid },
                    { title: 'Industry Standard Process', desc: 'IPC-compliant PCB layouts, clean firmware, and thoroughly documented test procedures.', icon: ShieldCheck },
                    { title: 'Transparent Milestone Pricing', desc: 'Clear stage-by-stage estimates with zero hidden costs.', icon: FileCode },
                    { title: '100% IP Ownership & NDA', desc: 'Sign-and-share workflows ensuring all designs, source code, and schematics belong to you.', icon: CheckCircle2 },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex gap-4 items-start bg-card/60 backdrop-blur-sm border border-border/60 rounded-2xl p-4 sm:p-5 hover:border-primary/40 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                        <item.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-foreground mb-1">{item.title}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Consultation Booking Form */}
              <div className="bg-card/60 backdrop-blur-sm border border-border/60 shadow-xl rounded-3xl p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary/40" />

                <h3 className="text-2xl font-extrabold text-foreground mb-2">Reserve Consultation Slot</h3>
                <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                  Need guidance on PCB Design, Embedded Firmware, or Manufacturing? Book a 1-on-1 technical session with our senior engineers.
                </p>

                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cons-name">Full Name *</Label>
                      <Input id="cons-name" required placeholder="Your name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-background/60 border-border/60" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cons-company">Company (Optional)</Label>
                      <Input id="cons-company" placeholder="Company / Institution" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} className="bg-background/60 border-border/60" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cons-email">Email Address *</Label>
                      <Input id="cons-email" required type="email" placeholder="you@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="bg-background/60 border-border/60" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cons-phone">Phone Number *</Label>
                      <Input id="cons-phone" required placeholder="+91 90000 00000" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="bg-background/60 border-border/60" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cons-product">Product Name *</Label>
                    <Input id="cons-product" required placeholder="e.g. Smart Water Meter" value={formData.productName} onChange={(e) => setFormData({ ...formData, productName: e.target.value })} className="bg-background/60 border-border/60" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cons-desc">Detailed Description *</Label>
                    <Textarea id="cons-desc" required placeholder="Describe features, users, constraints, references..." value={formData.detailedDescription} onChange={(e) => setFormData({ ...formData, detailedDescription: e.target.value })} className="min-h-[110px] bg-background/60 border-border/60" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cons-comments">Any Comments (Optional)</Label>
                    <Textarea id="cons-comments" placeholder="Any additional comments..." value={formData.comments} onChange={(e) => setFormData({ ...formData, comments: e.target.value })} className="min-h-[72px] bg-background/60 border-border/60" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cons-docs">Upload Documents (Optional)</Label>
                      <Input id="cons-docs" type="file" multiple accept=".pdf,.doc,.docx,.txt" onChange={(e) => setDocuments(Array.from(e.target.files || []))} className="bg-background/60 border-border/60 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
                      {documents.length > 0 && (
                        <p className="text-xs text-muted-foreground truncate">Attached: {documents.map((f) => f.name).join(', ')}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cons-imgs">Upload Images (Optional)</Label>
                      <Input id="cons-imgs" type="file" multiple accept="image/*" onChange={(e) => setImages(Array.from(e.target.files || []))} className="bg-background/60 border-border/60 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
                      {images.length > 0 && (
                        <p className="text-xs text-muted-foreground truncate">Attached: {images.map((f) => f.name).join(', ')}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-border/50">
                    <input type="checkbox" id="terms" required checked={formData.agreedToTerms} onChange={(e) => setFormData({ ...formData, agreedToTerms: e.target.checked })} className="w-4 h-4 rounded border-border text-primary focus:ring-primary" />
                    <label htmlFor="terms" className="text-sm text-muted-foreground cursor-pointer">
                      I agree to the <a href="/terms-conditions" className="text-primary hover:underline" target="_blank">Terms &amp; Conditions</a> and <a href="/privacy-policy" className="text-primary hover:underline" target="_blank">Privacy Policy</a>
                    </label>
                  </div>

                  <Button
                    type="submit"
                    className="w-full rounded-full py-6 text-base font-bold shadow-lg shadow-primary/20 mt-2"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Processing Payment...' : 'Pay ₹49 & Reserve Slot'}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* 6. CUSTOM PROJECT REQUEST FORM */}
        <ProjectBookingForm />

        {/* 7. FAQ SECTION (Matching FAQPage.tsx) */}
        <section className="py-12 md:py-16 border-b border-border/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-extrabold text-foreground tracking-tight mb-3">
                Frequently Asked Questions
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                Straight answers on timelines, intellectual property, and manufacturing.
              </p>
            </div>

            <div className="bg-card/60 backdrop-blur-sm border border-border/60 rounded-2xl p-5 sm:p-8 shadow-sm">
              <Accordion type="single" collapsible className="space-y-2">
                {faqs.length > 0 && faqs.map((faq, index) => (
                  <AccordionItem
                    key={faq._id}
                    value={`item-${index}`}
                    className="border border-border/60 rounded-xl px-4 data-[state=open]:bg-secondary/30"
                  >
                    <AccordionTrigger className="text-left hover:no-underline font-semibold text-foreground text-sm sm:text-base py-4 hover:text-primary transition-colors">
                      {faq.title}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed text-sm pb-4">
                      {faq.description}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* 8. FINAL CTA */}
        <section className="py-12 md:py-16 pb-20">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="bg-card/60 backdrop-blur-sm border border-primary/25 rounded-3xl p-8 md:p-12 text-center shadow-lg">
              <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4 tracking-tight">
                Let&apos;s build something <span className="text-primary">impactful.</span>
              </h2>
              <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                Ready to convert your idea into a reliable, market-ready product? Reserve your consultation slot with our engineering team today.
              </p>
              <Button
                size="lg"
                className="rounded-full px-10 py-6 text-base font-bold shadow-lg shadow-primary/20"
                onClick={() => document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Book Consultation
              </Button>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default ProductDevelopmentPage;
