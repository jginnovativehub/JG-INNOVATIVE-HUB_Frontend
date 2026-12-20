import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { internshipsApi, InternshipApplication, InternshipPost } from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { 
  Briefcase, Cpu, Layers, Code, FileText, Link2, 
  User, Mail, Phone, CheckCircle2, AlertCircle, 
  ExternalLink, Calendar, GraduationCap, ChevronRight,
  Sparkles, Award, Wallet, Star, ShieldCheck, ArrowRight, MapPin, Timer } from 'lucide-react';
import SEO from '@/components/SEO';
import ScrollReveal from '@/components/ScrollReveal';

const SKILL_OPTIONS = [
  'C/C++ Programming',
  'Python Programming',
  'Arduino & ESP32 Microcontrollers',
  'STM32 & ARM Cortex-M',
  'PCB Designing (KiCad / Altium)',
  'ROS / ROS2 (Robot Operating System)',
  'IoT Protocols (MQTT, HTTP, WebSockets)',
  'Autonomous Navigation & SLAM',
  '3D CAD Modeling (Fusion360/SolidWorks)',
  'Embedded Linux (Raspberry Pi/Yocto)'
];

const InternshipsPage = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'details' | 'my-applications'>('details');
  const [selectedCategory, setSelectedCategory] = useState<'paid' | 'self-funded'>('paid');
  const [selectedTier, setSelectedTier] = useState<'1-month' | '45-days' | '2-month'>('1-month');
  const [showForm, setShowForm] = useState(false);

  const handleApplyClick = (category: 'paid' | 'self-funded', tier?: '1-month' | '45-days' | '2-month') => {
    if (!isAuthenticated) {
      toast.error('Please log in before applying for an internship.');
      navigate('/login?redirect=/internships');
      return;
    }
    setSelectedCategory(category);
    if (category === 'self-funded' && tier) {
      setSelectedTier(tier);
    }
    setForm(prev => ({ ...prev, yearOfStudy: 'Student' }));
    setShowForm(true);
    
    // Smooth scroll and focus on name field
    setTimeout(() => {
      const element = document.getElementById('application-form-card');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
      const nameInput = document.getElementById('i-name');
      if (nameInput) {
        nameInput.focus();
      }
    }, 100);
  };
  
  
  const [posts, setPosts] = useState<InternshipPost[]>([]);
  useEffect(() => {
    const fetchPosts = async () => {
            try {
        const res = await internshipsApi.getPosts();
        if (res.success) {
          setPosts(res.data);
        } else {
          setPosts((res as any).data || []);
        }
      } catch (err) {}
    };
    fetchPosts();
  }, []);
  
  const paidPosts = posts.filter(p => p.category === 'paid');
  const selfFundedPosts = posts.filter(p => p.category === 'self-funded');
  const [myApplications, setMyApplications] = useState<InternshipApplication[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    skills: '',
    resumeUrl: '',
    coverLetter: '', // optional cover letter / notes
    githubUrl: '',
    linkedinUrl: '',
    personalPortfolioUrl: '',
    yearOfStudy: 'Student' // default
  });

  // Load user data into form when logged in
  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        name: user.name || '',
        email: user.email || '',
        mobile: user.mobile || ''
      }));
    }
  }, [user]);

  // Load user applications
  const fetchMyApplications = async () => {
    if (!isAuthenticated) return;
    setIsLoadingApps(true);
    try {
      const res = await internshipsApi.getMyApplications();
      if (res.success) {
        setMyApplications(res.data);
      }
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setIsLoadingApps(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const loadApplications = async () => {
      if (!isAuthenticated) return;
      setIsLoadingApps(true);
      try {
        const res = await internshipsApi.getMyApplications();
        if (!cancelled && res.success) {
          setMyApplications(res.data);
        }
      } catch (err) {
        console.error('Failed to load applications:', err);
      } finally {
        if (!cancelled) setIsLoadingApps(false);
      }
    };

    if (isAuthenticated) {
      loadApplications();
    }
    
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);



  const loadRazorpay = () =>
    new Promise<void>((resolve, reject) => {
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve();
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Razorpay'));
      document.body.appendChild(script);
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error('Please log in to submit your internship application.');
      navigate('/login?redirect=/internships');
      return;
    }

    // Validation
    if (!form.name.trim() || !form.email.trim() || !form.mobile.trim() || !form.resumeUrl.trim()) {
      toast.error('Please fill out all mandatory fields (Name, Email, Mobile, Resume URL).');
      return;
    }

    const parsedSkills = form.skills.split(',').map(s => s.trim()).filter(s => s.length > 0);
    if (parsedSkills.length === 0) {
      toast.error('Please enter at least one skill.');
      return;
    }

    if (!/^https?:\/\/.+/.test(form.resumeUrl.trim())) {
      toast.error('Resume link must be a valid URL starting with http:// or https://');
      return;
    }

    setIsSubmitting(true);

    if (selectedCategory === 'self-funded') {
      try {
        await loadRazorpay();
        const paymentRes = await internshipsApi.createPayment(selectedTier);
        if (!paymentRes.success || !paymentRes.data) {
          throw new Error(paymentRes.message || 'Failed to create payment order.');
        }
        const orderData = paymentRes.data;

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          order_id: orderData.orderId,
          name: 'Innovative Hub',
          description: `Self-Funded Internship - ${selectedTier === '1-month' ? '1 Month' : selectedTier === '45-days' ? '45 Days' : '2 Months'}`,
          prefill: {
            name: form.name.trim(),
            email: form.email.trim(),
            contact: form.mobile.trim(),
          },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            try {
              setIsSubmitting(true);
              const payload = {
                name: form.name.trim(),
                email: form.email.trim(),
                mobile: form.mobile.trim(),
                skills: parsedSkills,
                resumeUrl: form.resumeUrl.trim(),
                coverLetter: form.coverLetter.trim() || 'Self-funded internship application.',
                githubUrl: form.githubUrl.trim() || undefined,
                linkedinUrl: form.linkedinUrl.trim() || undefined,
                personalPortfolioUrl: form.personalPortfolioUrl.trim() || undefined,
                category: selectedCategory,
                tier: selectedTier,
                yearOfStudy: form.yearOfStudy,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              };

              const res = await internshipsApi.apply(payload);
              if (res.success) {
                toast.success('Your self-funded internship application has been successfully recorded.');
                // Reset form
                setForm(prev => ({
                  ...prev,
                  skills: '',
                  resumeUrl: '',
                  coverLetter: '',
                  githubUrl: '',
                  linkedinUrl: '',
                  personalPortfolioUrl: '',
                  yearOfStudy: 'Student'
                }));
                setShowForm(false);
                toast.success('You can view this application in your user profile.');
                fetchMyApplications();
              }
            } catch (err: unknown) {
              toast.error(err instanceof Error && err.message ? err.message : 'Verification of application failed.');
            } finally {
              setIsSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              toast.error('You closed the payment popup. The application has not been submitted.');
              setIsSubmitting(false);
            }
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (response: any) {
          toast.error(response.error.description || 'Payment Failed');
        });
        rzp.open();
      } catch (err: unknown) {
        toast.error(err instanceof Error && err.message ? err.message : 'Could not initiate payment order. Please try again.');
        setIsSubmitting(false);
      }
    } else {
      // Paid Internship flow
      try {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim(),
          skills: parsedSkills,
          resumeUrl: form.resumeUrl.trim(),
          coverLetter: form.coverLetter.trim() || 'Paid internship application.',
          githubUrl: form.githubUrl.trim() || undefined,
          linkedinUrl: form.linkedinUrl.trim() || undefined,
          personalPortfolioUrl: form.personalPortfolioUrl.trim() || undefined,
          category: selectedCategory,
          yearOfStudy: form.yearOfStudy
        };

        const res = await internshipsApi.apply(payload);
        if (res.success) {
          toast.success('Your internship application has been successfully recorded.');
          // Reset form
          setForm(prev => ({
            ...prev,
            skills: '',
            resumeUrl: '',
            coverLetter: '',
            githubUrl: '',
            linkedinUrl: '',
            personalPortfolioUrl: '',
            yearOfStudy: 'Student'
          }));
          setShowForm(false);
          toast.success('You can view this application in your user profile.');
          fetchMyApplications();
        }
      } catch (err: unknown) {
        toast.error(err instanceof Error && err.message ? err.message : 'Something went wrong during submission.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const getStatusBadge = (status: InternshipApplication['status']) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border border-amber-500/20">Pending Review</Badge>;
      case 'under-review':
        return <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border border-blue-500/20">Under Review</Badge>;
      case 'shortlisted':
        return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">Shortlisted</Badge>;
      case 'rejected':
        return <Badge variant="secondary" className="bg-rose-500/10 text-rose-500 border border-rose-500/20">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <>
      <SEO 
        title="Robotics & IoT Internship Program" 
        description="Apply for live hands-on internships in Robotics Firmware, PCB Design, IoT Architectures, and Autonomous Navigation with ROS at Innovative Hub." 
        path="/internships" 
      />

      <div className="network-bg min-h-screen py-10 sm:py-16 md:py-20 text-foreground">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-foreground tracking-tight mb-4">
              Robotics &amp; IoT Internship Program
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Gain hands-on industry experience in embedded firmware, PCB design, IoT architectures, and autonomous robotics at Innovative Hub.
            </p>
          </div>
          
          {activeTab === 'details' ? (
            <div className="space-y-12">
              {/* Paid Internship Section */}
              <ScrollReveal>
                <div className="bg-card/45 backdrop-blur-md rounded-2xl p-6 sm:p-8 md:p-10 border border-border/60 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full blur-3xl" />
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                    <div className="md:col-span-8 space-y-6">
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full w-fit block">
                          Category 1: Sponsored Stipend
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                          Paid Internship Program
                        </h2>
                        <p className="text-sm text-foreground leading-relaxed text-justify">
                          Work directly on our industry-grade firmware development, PCB design layouts, and control system routing for mobile robots at our Odisha R&D Center. Get mentorship from senior hardware engineers and earn a competitive monthly stipend.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-foreground">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Monthly salary / stipend from company</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Industry-sponsored real product R&D</span>
                        </div>
                        {/* <div className="flex items-center gap-2 font-semibold text-foreground">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                          <span>Eligibility: 3rd & 4th Year B.Tech/MCA/M.Sc students only</span>
                        </div> */}
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>Certificate of Completion + Project Letter</span>
                        </div>
                      </div>
                    </div>



                  </div>
                </div>
                </ScrollReveal>

                {/* DYNAMIC PAID POSTS - RENDERED OUTSIDE THE DESCRIPTION CARD */}
                {paidPosts.length > 0 && (
                  <ScrollReveal delay={100}>
                    <div className="mt-8 mb-4">
                      <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-foreground">
                        <Briefcase className="w-5 h-5 text-primary" />
                        Available Paid Positions
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                        {paidPosts.map(post => (
                          <div key={post._id} className="bg-card border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group hover:border-primary/50 transition-colors flex flex-col">
                            {post.image && (
                              <div className="w-full h-32 mb-4 rounded-lg overflow-hidden border border-border/50">
                                <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                              </div>
                            )}
                            <h3 className="font-bold text-primary mb-2 text-lg">{post.title}</h3>
                            <div className="flex flex-col gap-1.5 mb-3 text-xs text-muted-foreground">
                              {post.location && <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> <span>{post.location}</span></div>}
                              {post.stipend && <div className="flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-emerald-500" /> <span className="font-semibold text-emerald-600 dark:text-emerald-400">{post.stipend}</span></div>}
                              {(post.startDate || post.deadline) && (
                                <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> <span>{post.startDate ? `Starts ${new Date(post.startDate).toLocaleDateString()}` : ''} {post.deadline ? `• Ends ${new Date(post.deadline).toLocaleDateString()}` : ''}</span></div>
                              )}
                              {post.tier && <div className="flex items-center gap-1.5"><Timer className="w-3.5 h-3.5" /> <span>{post.tier}</span></div>}
                            </div>
                            <p className="text-sm text-foreground/80 mb-4 whitespace-pre-wrap">{post.description}</p>
                            
                            {post.skills && post.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-5">
                                {post.skills.map(s => <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>)}
                              </div>
                            )}
                            
                            <Button 
                              onClick={() => handleApplyClick('paid')} 
                              className="w-full font-bold gap-2 group-hover:bg-primary group-hover:text-primary-foreground transition-all mt-auto"
                              variant="default"
                            >
                              Apply Now ??
                              <ArrowRight className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </ScrollReveal>
                )}

                {/* GENERAL APPLY BUTTON (Fallback if no posts or just general application) */}
                {paidPosts.length === 0 && (
                  <div className="flex justify-start mt-4">
                    <Button 
                      onClick={() => handleApplyClick('paid')}
                      className="w-full sm:w-auto font-bold px-8 py-6 rounded-xl gap-2 text-sm shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:scale-[1.02] transition-all"
                    >
                      Apply for Paid Intern (General)
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}

              {/* Self-Funded Internship Section */}
              <div className="space-y-8">
                <ScrollReveal>
                  <div className="text-center max-w-2xl mx-auto space-y-2">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-widest bg-blue-500/10 px-3 py-1 rounded-full w-fit mx-auto block">
                      Category 2: Research & Training
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Self-Funded Research Internship</h2>
                    <p className="text-sm text-foreground">
                      Gain hands-on experience, microcontroller component kits, and official engineering certifications.
                    </p>
                  </div>
                </ScrollReveal>
                
                  {selfFundedPosts.length > 0 && (
                    <div className="mb-8 mt-6">
                      <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-foreground">
                        <Briefcase className="w-5 h-5 text-blue-500" />
                        Available Self-Funded Positions
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                        {selfFundedPosts.map(post => (
                          <div key={post._id} className="bg-card border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group hover:border-blue-500/50 transition-colors flex flex-col">
                            {post.image && (
                              <div className="w-full h-32 mb-4 rounded-lg overflow-hidden border border-border/50">
                                <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                              </div>
                            )}
                            <h3 className="font-bold text-blue-500 mb-2 text-lg">{post.title}</h3>
                            <div className="flex flex-col gap-1.5 mb-3 text-xs text-muted-foreground mt-1">
                              {post.location && <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> <span>{post.location}</span></div>}
                              {post.stipend && <div className="flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-blue-500" /> <span className="font-semibold text-blue-600 dark:text-blue-400">{post.stipend}</span></div>}
                              {(post.startDate || post.deadline) && (
                                <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> <span>{post.startDate ? `Starts ${new Date(post.startDate).toLocaleDateString()}` : ''} {post.deadline ? `• Ends ${new Date(post.deadline).toLocaleDateString()}` : ''}</span></div>
                              )}
                              {post.tier && <div className="flex items-center gap-1.5"><Timer className="w-3.5 h-3.5" /> <span>{post.tier}</span></div>}
                            </div>
                            <p className="text-sm text-foreground/80 mb-4 whitespace-pre-wrap">{post.description}</p>
                            
                            {post.skills && post.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-5">
                                {post.skills.map(s => <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>)}
                              </div>
                            )}
                            
                            <Button 
                              onClick={() => handleApplyClick('self-funded', post.tier as any)} 
                              className="w-full font-bold gap-2 group-hover:bg-blue-600 group-hover:text-white transition-all bg-blue-500/10 text-blue-600 hover:bg-blue-600 hover:text-white mt-auto"
                              variant="outline"
                            >
                              Apply Now ??
                              <ArrowRight className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    
                  ].map((tier) => (
                    <div 
                      key={tier.id}
                      className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 border border-border/60 hover:border-blue-500/50 flex flex-col justify-between group hover:shadow-xl transition-all relative overflow-hidden"
                    >
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-500/30 uppercase font-bold tracking-wider mb-2">
                            {tier.tagline}
                          </Badge>
                          <h3 className="text-lg font-bold text-foreground leading-snug">{tier.duration}</h3>
                          <p className="text-3xl font-black text-primary font-mono mt-2">{tier.price}</p>
                        </div>

                        <ul className="space-y-2 border-t border-border/20 pt-4 text-[11px] text-foreground leading-relaxed min-h-[140px]">
                          {tier.benefits.map((benefit, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6">
                        <Button
                          onClick={() => handleApplyClick('self-funded', tier.id as '1-month' | '45-days' | '2-month')}
                          variant="outline"
                          className="w-full text-xs font-bold py-4 border-blue-500/30 hover:bg-blue-500 hover:text-foreground hover:border-blue-500 transition-colors shadow-sm"
                        >
                          Apply Now ?? ({tier.price})
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

                {/* Application Form Section */}
                {showForm && (
                  <ScrollReveal>
                    <div id="application-form-card" className="max-w-2xl mx-auto scroll-mt-24 pt-4">
                      <Card className="bg-card/60 backdrop-blur-sm border-primary/30 shadow-2xl relative">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setShowForm(false)}
                          className="absolute top-4 right-4 text-xs text-foreground hover:text-foreground"
                        >
                          Close Form
                        </Button>
                        <CardHeader>
                          <CardTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                            <Briefcase className="w-5 h-5 text-primary" />
                            Apply for {selectedCategory === 'paid' ? 'Paid Internship (Stipend)' : `Self-Funded Internship (${selectedTier === '1-month' ? '1 Month' : selectedTier === '45-days' ? '45 Days' : '2 Months'})`}
                          </CardTitle>
                          <CardDescription className="text-foreground text-xs">
                            {selectedCategory === 'paid' 
                              ? 'This is a sponsored position. You will receive a stipend/salary from company. Restricted to 3rd & 4th Year B.Tech/MCA/M.Sc students only.'
                              : `Training tier fee: ${selectedTier === '1-month' ? '₹299' : selectedTier === '45-days' ? '₹399' : '₹499'} payable upon verification.`}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <form onSubmit={handleSubmit} className="space-y-6">
                            
                            {/* Name */}
                            <div className="space-y-1.5">
                              <Label htmlFor="i-name" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <User className="w-3.5 h-3.5 text-primary" /> Full Name
                              </Label>
                              <Input
                                id="i-name"
                                placeholder="Your Full Name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                required
                                className="bg-background/50 border-border rounded-lg text-sm text-foreground"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {/* Email */}
                              <div className="space-y-1.5">
                                <Label htmlFor="i-email" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                  <Mail className="w-3.5 h-3.5 text-primary" /> Email Address
                                </Label>
                                <Input
                                  id="i-email"
                                  type="email"
                                  placeholder="you@example.com"
                                  value={form.email}
                                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                                  required
                                  className="bg-background/50 border-border rounded-lg text-sm text-foreground"
                                />
                              </div>
                              {/* Mobile */}
                              <div className="space-y-1.5">
                                <Label htmlFor="i-mobile" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                  <Phone className="w-3.5 h-3.5 text-primary" /> Mobile / Phone Number
                                </Label>
                                <Input
                                  id="i-mobile"
                                  placeholder="e.g. +91 9876543210"
                                  value={form.mobile}
                                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                                  required
                                  className="bg-background/50 border-border rounded-lg text-sm text-foreground"
                                />
                              </div>
                            </div>

                            {/* Year of study select block */}
                            <div className="space-y-1.5">
                              <Label htmlFor="i-year" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <GraduationCap className="w-3.5 h-3.5 text-primary" /> Current Year of Study
                              </Label>
                              <select
                                id="i-year"
                                value={form.yearOfStudy}
                                onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
                                className="w-full bg-background border border-border px-3 py-2 text-sm rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                              >
                                {selectedCategory === 'paid' ? (
                                    <>
                                      <option value="student">Student</option>
                                      <option value="Working professional or any skilled expertise">Working professional or any skilled expertise</option>
                                    </>
                                  ) : (
                                    <>
                                      <option value="1st-year">1st Year (B.Tech / MCA / M.Sc / Diploma)</option>
                                      <option value="2nd-year">2nd Year (B.Tech / MCA / M.Sc / Diploma)</option>
                                      <option value="3rd & 4th Year B.Tech/MCA/M.Sc">3rd & 4th Year B.Tech/MCA/M.Sc</option>
                                      <option value="Working professional or any skilled expertise">Working professional or any skilled expertise</option>
                                    </>
                                  )}
                              </select>
                              {selectedCategory === 'paid' && (
                                <p className="text-[10px] text-foreground font-medium"></p>
                              )}
                            </div>

                            {/* Skills Input */}
                            <div className="space-y-1.5">
                              <Label htmlFor="i-skills" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <Code className="w-3.5 h-3.5 text-primary" /> Core Skills
                              </Label>
                              <Input
                                id="i-skills"
                                placeholder="e.g. C/C++, Python, Arduino, PCB Designing (comma-separated)"
                                value={form.skills}
                                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                                required
                                className="bg-background/50 border-border rounded-lg text-sm text-foreground placeholder:text-slate-500"
                              />
                              <p className="text-[10px] text-foreground">
                                Please type your core skills, separated by commas.
                              </p>
                            </div>

                            {/* Resume link */}
                            <div className="space-y-1.5">
                              <Label htmlFor="i-resume" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <Link2 className="w-3.5 h-3.5 text-primary" /> Resume URL
                              </Label>
                              <Input
                                id="i-resume"
                                type="url"
                                placeholder="https://drive.google.com/... (Sharing set to 'Anyone with link')"
                                value={form.resumeUrl}
                                onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                                required
                                className="bg-background/50 border-border rounded-lg text-sm text-foreground"
                              />
                              <p className="text-[10px] text-foreground">
                                Please upload your CV/Resume to Google Drive or Dropbox and paste the public link here.
                              </p>
                            </div>

                            {/* Social Links Block */}
                            <div className="space-y-4 border-t border-border/40 pt-4">
                              <Label className="font-bold text-foreground text-xs flex items-center gap-2">
                                <Link2 className="w-3.5 h-3.5 text-primary" /> Profile & Portfolio Links
                              </Label>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {/* LinkedIn */}
                                <div className="space-y-1">
                                  <Label htmlFor="i-linkedin" className="text-[10px] text-foreground uppercase font-semibold">LinkedIn Profile</Label>
                                  <Input
                                    id="i-linkedin"
                                    type="url"
                                    placeholder="https://linkedin.com/in/username"
                                    value={form.linkedinUrl}
                                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                                    className="bg-background/50 border-border rounded-lg text-xs text-foreground"
                                  />
                                </div>

                                {/* GitHub */}
                                <div className="space-y-1">
                                  <Label htmlFor="i-github" className="text-[10px] text-foreground uppercase font-semibold">GitHub Profile</Label>
                                  <Input
                                    id="i-github"
                                    type="url"
                                    placeholder="https://github.com/username"
                                    value={form.githubUrl}
                                    onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                                    className="bg-background/50 border-border rounded-lg text-xs text-foreground"
                                  />
                                </div>

                                {/* Personal Portfolio */}
                                <div className="space-y-1">
                                  <Label htmlFor="i-portfolio" className="text-[10px] text-foreground uppercase font-semibold">Personal Portfolio</Label>
                                  <Input
                                    id="i-portfolio"
                                    type="url"
                                    placeholder="https://myportfolio.com"
                                    value={form.personalPortfolioUrl}
                                    onChange={(e) => setForm({ ...form, personalPortfolioUrl: e.target.value })}
                                    className="bg-background/50 border-border rounded-lg text-xs text-foreground"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Optional notes cover letter */}
                            <div className="space-y-1.5">
                              <Label htmlFor="i-cover" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <FileText className="w-3.5 h-3.5 text-primary" /> Cover Letter / Motivation Note (Optional)
                              </Label>
                              <Textarea
                                id="i-cover"
                                placeholder="Tell us why you want to join our internship team..."
                                value={form.coverLetter}
                                onChange={(e) => setForm({ ...form, coverLetter: e.target.value })}
                                className="min-h-[80px] bg-background/50 border-border rounded-lg text-xs text-foreground"
                              />
                            </div>

                            <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
                              By applying, you consent to the processing of your application data and resume for technical evaluation in accordance with our{' '}
                              <a href="/privacy-policy" target="_blank" className="text-primary underline">Privacy Policy</a> and the DPDP Act, 2023.
                            </p>

                            <Button 
                              type="submit" 
                              className="w-full py-5 font-bold mt-2 rounded-xl text-sm" 
                              disabled={isSubmitting}
                            >
                              {isSubmitting ? 'Submitting Application...' : 'Submit Application'}
                            </Button>
                          </form>
                        </CardContent>
                      </Card>
                    </div>
                  </ScrollReveal>
                )}
              </div>
          ) : (
            /* TAB: Applications list */
            <div className="space-y-6 focus-visible:outline-none">
              {isLoadingApps ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : myApplications.length === 0 ? (
                <Card className="bg-card/40 border-border/60 py-16 text-center max-w-md mx-auto">
                  <CardContent className="space-y-3">
                    <AlertCircle className="w-10 h-10 mx-auto text-foreground" />
                    <h3 className="font-bold text-lg text-foreground">No applications found</h3>
                    <p className="text-sm text-foreground">You haven't submitted any internship applications yet.</p>
                    <Button onClick={() => setActiveTab('details')} size="sm">Browse Internships</Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4 max-w-3xl mx-auto">
                  {myApplications.map((app) => (
                    <Card key={app._id} className="bg-card/50 backdrop-blur-sm border-border hover:border-primary/20 transition-all shadow-md">
                      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3">
                        <div className="space-y-1">
                          <CardTitle className="text-base font-bold flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-primary" />
                            <span>
                              {app.category === 'paid' 
                                ? 'Paid Stipend Internship' 
                                : `Self-Funded Internship (${app.tier === '1-month' ? '1 Month' : app.tier === '45-days' ? '45 Days' : '2 Months'})`}
                            </span>
                          </CardTitle>
                          <CardDescription className="text-[10px] mt-1">
                            Applied on {new Date(app.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} • Year of Study: <span className="capitalize">{app.yearOfStudy?.replace('-', ' ')}</span>
                          </CardDescription>
                        </div>
                        <div className="self-start sm:self-center">
                          {getStatusBadge(app.status)}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 text-sm">
                        <div>
                          <span className="text-[10px] text-muted-foreground block mb-1.5 font-bold uppercase tracking-wider">Skills Selected:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {app.skills.map((skill, idx) => (
                              <Badge key={idx} variant="secondary" className="bg-primary/10 text-primary border-none text-[10px] py-0 px-2.5">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {app.coverLetter && (
                          <div className="border-t border-border/40 pt-3">
                            <span className="text-[10px] text-muted-foreground block mb-1 font-bold uppercase tracking-wider">Cover Letter:</span>
                            <p className="text-xs text-foreground bg-muted/30 p-2.5 rounded-lg border border-border/50">{app.coverLetter}</p>
                          </div>
                        )}
                      </CardContent>
                      <CardFooter className="border-t border-border/40 py-3 bg-muted/5 flex flex-wrap gap-x-6 gap-y-2">
                        <a 
                          href={app.resumeUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Resume CV
                        </a>
                        {app.linkedinUrl && (
                          <a 
                            href={app.linkedinUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            LinkedIn
                          </a>
                        )}
                        {app.githubUrl && (
                          <a 
                            href={app.githubUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            GitHub
                          </a>
                        )}
                        {app.personalPortfolioUrl && (
                          <a 
                            href={app.personalPortfolioUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Portfolio
                          </a>
                        )}
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default InternshipsPage;
