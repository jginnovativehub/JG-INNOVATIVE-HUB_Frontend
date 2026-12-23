import React, { useEffect, useState } from 'react';
import { projectBookingApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Loader2, Rocket } from 'lucide-react';
import { loadFormDraft, saveFormDraft, clearFormDraft, saveFileDrafts, loadFileDrafts, clearFileDrafts } from '@/utils/formDraft';

const PROJECT_BOOKING_DRAFT_KEY = 'ih_project_booking_draft';
const PROJECT_BOOKING_DOCS_KEY = 'ih_project_booking_docs';
const PROJECT_BOOKING_IMGS_KEY = 'ih_project_booking_imgs';

const EMPTY_PROJECT_BOOKING_FORM = {
  name: '',
  company: '',
  email: '',
  phone: '',
  productName: '',
  productCategory: 'IoT',
  currentStage: 'Idea',
  estimatedBudget: '',
  expectedTimeline: '',
  problemStatement: '',
  detailedDescription: '',
  agreedToTerms: false
};

const ProjectBookingForm = () => {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState(() =>
    loadFormDraft(PROJECT_BOOKING_DRAFT_KEY, EMPTY_PROJECT_BOOKING_FORM)
  );
  const [documents, setDocuments] = useState<File[]>([]);
  const [images, setImages] = useState<File[]>([]);

  useEffect(() => {
    saveFormDraft(PROJECT_BOOKING_DRAFT_KEY, formData);
  }, [formData]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadFileDrafts(PROJECT_BOOKING_DOCS_KEY), loadFileDrafts(PROJECT_BOOKING_IMGS_KEY)])
      .then(([docs, imgs]) => {
        if (cancelled) return;
        if (docs.length > 0) setDocuments((prev) => (prev.length > 0 ? prev : docs));
        if (imgs.length > 0) setImages((prev) => (prev.length > 0 ? prev : imgs));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      saveFormDraft(PROJECT_BOOKING_DRAFT_KEY, formData);
      const [docsSaved, imgsSaved] = await Promise.all([
        saveFileDrafts(PROJECT_BOOKING_DOCS_KEY, documents),
        saveFileDrafts(PROJECT_BOOKING_IMGS_KEY, images),
      ]);
      toast({
        title: 'Login Required',
        description:
          docsSaved && imgsSaved
            ? 'Please login to submit your project request. Your form details are saved.'
            : 'Please login to submit your project request. Your form details are saved (large attachments over 1.5 MB will need to be re-selected).',
      });
      return navigate(`/login?redirect=${encodeURIComponent('/product-development#project-booking')}`);
    }

    if (!formData.agreedToTerms) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must agree to the Terms & Conditions.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('email', formData.email);
      submitData.append('phone', formData.phone);
      submitData.append('company', formData.company);
      submitData.append('productName', formData.productName);
      submitData.append('productCategory', formData.productCategory);
      submitData.append('currentStage', formData.currentStage);
      submitData.append('estimatedBudget', formData.estimatedBudget);
      submitData.append('expectedTimeline', formData.expectedTimeline);
      submitData.append('problemStatement', formData.problemStatement);
      submitData.append('detailedDescription', formData.detailedDescription);

      const combinedMessage = `
Category: ${formData.productCategory}
Stage: ${formData.currentStage}
Budget: ${formData.estimatedBudget}
Timeline: ${formData.expectedTimeline}

Problem Statement:
${formData.problemStatement}

Detailed Description:
${formData.detailedDescription}
`;
      submitData.append('message', combinedMessage);
      submitData.append('subject', `Custom Project: ${formData.productName}`);

      documents.forEach(file => submitData.append('attachments', file));
      images.forEach(file => submitData.append('attachments', file));

      const res = await projectBookingApi.submit(submitData);
      if (res.success) {
        toast({ title: 'Success', description: 'Project requested successfully! Please check your spam/junk folder for the confirmation email.' });
        clearFormDraft(PROJECT_BOOKING_DRAFT_KEY);
        clearFileDrafts(PROJECT_BOOKING_DOCS_KEY);
        clearFileDrafts(PROJECT_BOOKING_IMGS_KEY);
        setFormData(EMPTY_PROJECT_BOOKING_FORM);
        setDocuments([]);
        setImages([]);
      } else {
        toast({ variant: 'destructive', title: 'Error', description: res.message || 'Failed to submit project request' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission error';
      toast({ variant: 'destructive', title: 'Error', description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-12 md:py-16 bg-muted/5 border-b border-border/10" id="project-booking">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-card/60 backdrop-blur-sm rounded-3xl border border-border/60 shadow-xl overflow-hidden p-6 sm:p-10 relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary/40" />
          <div className="max-w-2xl mx-auto">
            <div className="text-center sm:text-left mb-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-3">
                <Rocket className="w-3.5 h-3.5" />
                Start a New Build
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-2">
                Order Your Custom Project
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                Want us to engineer a complete product from scratch? Share your project specifications below and our engineering team will get back to you.
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-name">Full Name *</Label>
                  <Input id="pb-name" required placeholder="Your name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pb-company">Company / Institution (Optional)</Label>
                  <Input id="pb-company" placeholder="Company or University" value={formData.company} onChange={(e) => setFormData({...formData, company: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-email">Email Address *</Label>
                  <Input id="pb-email" required type="email" placeholder="you@example.com" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pb-phone">Phone Number *</Label>
                  <Input id="pb-phone" required placeholder="+91 98765 43210" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pb-product">Project Name *</Label>
                <Input id="pb-product" required placeholder="e.g. Smart Agriculture Monitoring System" value={formData.productName} onChange={(e) => setFormData({...formData, productName: e.target.value})} className="bg-background/60 border-border/60" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-category">Project Category *</Label>
                  <select id="pb-category" required className="flex h-10 w-full rounded-md border border-border/60 bg-background/60 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={formData.productCategory} onChange={(e) => setFormData({...formData, productCategory: e.target.value})}>
                    <option>IoT</option>
                    <option>Robotics</option>
                    <option>AI/ML</option>
                    <option>Hardware/PCB</option>
                    <option>Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pb-stage">Current Stage *</Label>
                  <select id="pb-stage" required className="flex h-10 w-full rounded-md border border-border/60 bg-background/60 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={formData.currentStage} onChange={(e) => setFormData({...formData, currentStage: e.target.value})}>
                    <option>Idea</option>
                    <option>Prototype</option>
                    <option>MVP</option>
                    <option>Production Ready</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-budget">Estimated Budget</Label>
                  <Input id="pb-budget" placeholder="e.g. ₹10,000" value={formData.estimatedBudget} onChange={(e) => setFormData({...formData, estimatedBudget: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pb-timeline">Expected Timeline</Label>
                  <Input id="pb-timeline" placeholder="e.g. 3-4 weeks" value={formData.expectedTimeline} onChange={(e) => setFormData({...formData, expectedTimeline: e.target.value})} className="bg-background/60 border-border/60" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pb-problem">Problem Statement *</Label>
                <Textarea id="pb-problem" required placeholder="What problem does this project solve?" value={formData.problemStatement} onChange={(e) => setFormData({...formData, problemStatement: e.target.value})} className="min-h-[80px] bg-background/60 border-border/60" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pb-desc">Detailed Description *</Label>
                <Textarea id="pb-desc" required placeholder="Describe features, users, constraints, references..." value={formData.detailedDescription} onChange={(e) => setFormData({...formData, detailedDescription: e.target.value})} className="min-h-[120px] bg-background/60 border-border/60" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pb-docs">Upload Documents (Optional)</Label>
                  <Input id="pb-docs" type="file" multiple accept=".pdf,.doc,.docx,.txt" onChange={(e) => setDocuments(Array.from(e.target.files || []))} className="bg-background/60 border-border/60 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
                  {documents.length > 0 && (
                    <p className="text-xs text-muted-foreground truncate">Attached: {documents.map((f) => f.name).join(', ')}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pb-imgs">Upload Images (Optional)</Label>
                  <Input id="pb-imgs" type="file" multiple accept="image/*" onChange={(e) => setImages(Array.from(e.target.files || []))} className="bg-background/60 border-border/60 file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20" />
                  {images.length > 0 && (
                    <p className="text-xs text-muted-foreground truncate">Attached: {images.map((f) => f.name).join(', ')}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2 border-t border-border/50">
                <input type="checkbox" id="project_terms" required checked={formData.agreedToTerms} onChange={(e) => setFormData({...formData, agreedToTerms: e.target.checked})} className="w-4 h-4 rounded border-border text-primary focus:ring-primary" />
                <label htmlFor="project_terms" className="text-sm text-muted-foreground cursor-pointer">
                  I agree to the <a href="/terms-conditions" className="text-primary hover:underline" target="_blank">Terms & Conditions</a> and <a href="/privacy-policy" className="text-primary hover:underline" target="_blank">Privacy Policy</a>
                </label>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
                By submitting this project request, you agree to the processing of your project requirements and contact details under our{' '}
                <a href="/privacy-policy" target="_blank" className="text-primary underline">Privacy Policy</a> and India&apos;s DPDP Act, 2023.
              </p>

              <Button type="submit" disabled={isSubmitting} className="w-full rounded-full py-6 text-base font-bold shadow-lg shadow-primary/20">
                {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : null}
                Submit Project Request
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProjectBookingForm;
