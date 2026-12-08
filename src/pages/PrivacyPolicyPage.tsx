import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SEO from '@/components/SEO';
import {
  Shield, CheckCircle2, Lock, FileText, UserCheck, AlertTriangle,
  Mail, Phone, MapPin, Send, HelpCircle, ExternalLink, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { privacyApi } from '@/services/api';

const PrivacyPolicyPage = () => {
  const { toast } = useToast();
  const [grievanceForm, setGrievanceForm] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'access_request',
    subject: '',
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketId: string;
    acknowledgmentSla: string;
    resolutionSla: string;
  } | null>(null);

  const handleGrievanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grievanceForm.name || !grievanceForm.email || !grievanceForm.subject || !grievanceForm.description) {
      toast({
        title: 'Missing information',
        description: 'Please fill in your name, email, subject, and description.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await privacyApi.submitGrievance(grievanceForm);
      if (res.success && res.data) {
        setSubmittedTicket(res.data);
        toast({
          title: 'Grievance Registered',
          description: `Ticket ID: ${res.data.ticketId}. We will acknowledge within 48 hours.`,
        });
        setGrievanceForm({
          name: '',
          email: '',
          phone: '',
          category: 'access_request',
          subject: '',
          description: '',
        });
      } else {
        throw new Error(res.message || 'Failed to submit grievance');
      }
    } catch (err) {
      toast({
        title: 'Submission Error',
        description: err instanceof Error ? err.message : 'Could not submit your grievance. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <SEO
        title="Privacy Policy (DPDP Act, 2023) — Innovative Hub"
        description="Comprehensive Data Protection and Privacy Policy in compliance with India's Digital Personal Data Protection Act, 2023 (DPDP Act)."
        path="/privacy-policy"
      />
      <div className="network-bg">
        {/* Hero Header */}
        <section className="py-16 md:py-20 border-b border-border/40">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-5">
                <Shield className="w-4 h-4" />
                DPDP Act, 2023 Compliant Policy
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold text-foreground mb-4">
                Digital Personal Data Protection & Privacy Policy
              </h1>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                Governed under India&apos;s <strong className="text-foreground">Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>. 
                Learn how JG Innovative Hub Pvt. Ltd. processes, protects, and respects your statutory data rights.
              </p>
              <p className="text-xs text-muted-foreground mt-3">
                Effective Date: November 2023 | Last Updated & Verified: November 2026
              </p>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-12 md:py-16 pb-24">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto space-y-12">
              
              {/* Card 1: Statutory Framework & Fiduciary Details */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">1</span>
                  Statutory Framework & Data Fiduciary Identity
                </h2>
                <p className="text-muted-foreground leading-relaxed text-sm md:text-base">
                  This Privacy Policy is issued in compliance with <strong className="text-foreground">Section 5 of the Digital Personal Data Protection Act, 2023 (Act No. 22 of 2023)</strong> and the operational rules notified thereunder by the Ministry of Electronics and Information Technology (MeitY), Government of India.
                </p>
                <div className="p-4 rounded-lg bg-muted/40 border border-border text-xs md:text-sm space-y-1.5">
                  <p><strong className="text-foreground">Data Fiduciary:</strong> JG Innovative Hub Private Limited (&quot;Innovative Hub&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;)</p>
                  <p><strong className="text-foreground">Data Principal:</strong> Any individual (&quot;you&quot;, &quot;user&quot;, &quot;customer&quot;, &quot;student&quot;) whose digital personal data is collected or processed by our platform.</p>
                  <p><strong className="text-foreground">Jurisdiction:</strong> Republic of India.</p>
                </div>
              </div>

              {/* Card 2: Notice & Lawful Grounds */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-5">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">2</span>
                  Notice & Lawful Grounds for Processing (Sections 5, 6 & 7)
                </h2>
                <p className="text-muted-foreground leading-relaxed text-sm md:text-base">
                  Under the DPDP Act, we only process personal data on two lawful grounds:
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border border-border/80 bg-background/50 space-y-2">
                    <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      Free & Specific Consent (Section 6)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Captured via clear affirmative action (opt-in checkbox) during account registration, project consult booking, workshop signup, or newsletter subscriptions. Pre-ticked boxes are never used.
                    </p>
                  </div>
                  <div className="p-4 rounded-lg border border-border/80 bg-background/50 space-y-2">
                    <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      Certain Legitimate Uses (Section 7)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Where data is provided voluntarily to fulfill a requested service (e.g. shipping your ordered hardware kits, issuing GST invoices, or responding to contact support requests).
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-primary/5 border border-primary/20 text-xs text-foreground leading-relaxed flex items-center justify-between flex-wrap gap-2">
                  <span>Under Section 6(4), you may withdraw your consent at any time as easily as it was given.</span>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-preferences'))}
                    className="text-xs text-primary underline font-medium hover:text-primary/80"
                  >
                    Manage Consent Preferences
                  </button>
                </div>
              </div>

              {/* Card 3: Personal Data Collected & Purpose Limitation */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-5">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">3</span>
                  Itemized Personal Data & Purpose Limitation (Section 5)
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  We adhere strictly to the principle of <strong className="text-foreground">Data Minimization</strong>—collecting only the personal data essential for specified services:
                </p>
                <div className="overflow-x-auto border border-border rounded-lg">
                  <table className="w-full text-left text-xs md:text-sm">
                    <thead className="bg-muted/50 border-b border-border text-foreground font-semibold">
                      <tr>
                        <th className="p-3">Data Category</th>
                        <th className="p-3">Data Attributes</th>
                        <th className="p-3">Purpose & Lawful Basis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-muted-foreground">
                      <tr>
                        <td className="p-3 font-medium text-foreground">Identity & Account</td>
                        <td className="p-3">Full Name, Email Address, Hashed Password, Profile Avatar</td>
                        <td className="p-3">Account creation, authentication, password recovery (Consent)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Contact & Delivery</td>
                        <td className="p-3">10-Digit Mobile, Shipping/Billing Street, City, State, PIN Code</td>
                        <td className="p-3">Delivery of physical electronics components, courier tracking, invoice generation (Legitimate Use / Contract)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Academic / Career</td>
                        <td className="p-3">College Name, Year of Study, Resume URL, GitHub/LinkedIn URLs</td>
                        <td className="p-3">Internship screening, tutor onboarding, course certification (Consent)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Payments</td>
                        <td className="p-3">Transaction ID, Razorpay Order ID, Payment Status</td>
                        <td className="p-3">Payment processing and audit reconciliation. (Note: Card numbers, CVV, and UPI PINs are processed directly by RBI-licensed Razorpay and NEVER stored on our servers).</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Technical Logs</td>
                        <td className="p-3">IP Address, Browser Type, Access Timestamps</td>
                        <td className="p-3">Platform security, fraud prevention, server health (Section 8(5) Security Safeguard)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Card 4: Third-Party Data Processors */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">4</span>
                  Third-Party Data Processors & Cross-Border Transfers
                </h2>
                <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                  We do not sell, rent, or trade your personal data. Personal data is shared solely with vetted <strong className="text-foreground">Data Processors</strong> bound by strict Data Processing Agreements (DPAs) in compliance with Section 8(2) of the Act:
                </p>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <p className="font-semibold text-foreground">Razorpay Software Pvt. Ltd.</p>
                    <p className="text-muted-foreground mt-1">Payment processing, PCI-DSS compliant tokenization, refunds (India).</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <p className="font-semibold text-foreground">Logistics Partners (Shiprocket / Delhivery)</p>
                    <p className="text-muted-foreground mt-1">Doorstep courier shipping and real-time package tracking (India).</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <p className="font-semibold text-foreground">Brevo / SMTP Service</p>
                    <p className="text-muted-foreground mt-1">Transactional emails, account verification tokens, order receipts.</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/20">
                    <p className="font-semibold text-foreground">Cloudinary Inc.</p>
                    <p className="text-muted-foreground mt-1">Encrypted CDN storage for project schematics, documents, and profile avatars.</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Cross-border data processing is carried out in adherence with Central Government guidelines and is never transferred to any restricted countries or territories.
                </p>
              </div>

              {/* Card 5: Data Principal Rights */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-5">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">5</span>
                  Your Rights as a Data Principal (Chapter III)
                </h2>
                <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                  The DPDP Act, 2023 guarantees you the following statutory rights, fully operable via your account settings:
                </p>

                <div className="space-y-3.5">
                  <div className="p-4 rounded-lg border border-border bg-background space-y-1">
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      1. Right to Access Information (Section 11)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You have the right to obtain a summary of your personal data being processed, activities undertaken, and identities of all third parties shared with. You can download an instant, machine-readable JSON archive from your <Link to="/account?tab=privacy" className="text-primary underline font-medium">Account Settings &gt; Privacy</Link>.
                    </p>
                  </div>

                  <div className="p-4 rounded-lg border border-border bg-background space-y-1">
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-primary" />
                      2. Right to Correction and Updating (Section 12(1))
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You can edit, complete, or update any inaccurate or outdated personal data (including addresses, phone number, and academic profile) at any time.
                    </p>
                  </div>

                  <div className="p-4 rounded-lg border border-border bg-background space-y-1">
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                      3. Right to Erasure / Account Deletion (Section 12(3))
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You have the right to request the erasure of your personal data when the purpose for collection is fulfilled or consent is withdrawn. Financial transaction records will be anonymized to comply with mandatory statutory accounting laws (Section 8(7) exception).
                    </p>
                  </div>

                  <div className="p-4 rounded-lg border border-border bg-background space-y-1">
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-primary" />
                      4. Right to Nominate (Section 14)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You have the right to nominate an individual who, in the event of death or incapacity, shall exercise your data rights. You can register your nominee in your <Link to="/account?tab=privacy" className="text-primary underline font-medium">Account Privacy settings</Link>.
                    </p>
                  </div>

                  <div className="p-4 rounded-lg border border-border bg-background space-y-1">
                    <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-primary" />
                      5. Right of Grievance Redressal (Section 13)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You have the right to readily register a grievance regarding any aspect of personal data handling. We commit to acknowledging your grievance within 48 hours and resolving it within 30 calendar days.
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 6: Special Protection for Children */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">6</span>
                  Protection of Children & Minors (Section 9)
                </h2>
                <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                  Innovative Hub takes special care regarding the personal data of individuals under the age of 18 (children):
                </p>
                <ul className="list-disc pl-6 space-y-2 text-xs md:text-sm text-muted-foreground leading-relaxed">
                  <li>Before processing personal data of a minor (e.g. for student workshops or kits), <strong className="text-foreground">verifiable parental or lawful guardian consent</strong> must be provided.</li>
                  <li>We do <strong className="text-foreground">NOT</strong> undertake tracking or behavioral monitoring of children.</li>
                  <li>We do <strong className="text-foreground">NOT</strong> serve targeted advertisements directed at children.</li>
                  <li>We prohibit processing likely to cause any detrimental effect on the well-being of a child.</li>
                </ul>
              </div>

              {/* Card 7: Security Safeguards & Breach Protocol */}
              <div className="bg-card border border-border rounded-xl p-6 md:p-10 shadow-sm space-y-4">
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">7</span>
                  Reasonable Security Safeguards & Incident Notification (Section 8(5), 8(6))
                </h2>
                <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                  We deploy technical and operational controls to prevent personal data breaches:
                </p>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg border border-border bg-background space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-primary" /> Cryptographic Hashing</p>
                    <p className="text-muted-foreground">Passwords hashed with salted bcrypt (10 rounds); never stored in plain text.</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-border bg-background space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-primary" /> TLS 1.3 Transport</p>
                    <p className="text-muted-foreground">End-to-end HTTPS encryption with HSTS and strict CORS origin validation.</p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-border bg-background space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Immutable Audit Logs</p>
                    <p className="text-muted-foreground">Tamper-evident logs of data exports, consent updates, and administrative actions.</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Breach Notification:</strong> In the unlikely event of a personal data breach impacting your data, we will immediately report the incident to the <strong className="text-foreground">Data Protection Board of India (DPBI)</strong> and notify you with remedial actions without undue delay as mandated by Section 8(6).
                </p>
              </div>

              {/* Card 8: Grievance Redressal Form & Officer Contact */}
              <div id="grievance" className="bg-card border border-primary/30 rounded-xl p-6 md:p-10 shadow-lg space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">8</span>
                    Data Protection & Grievance Redressal Mechanism (Section 13)
                  </h2>
                  <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                    If you have any query, complaint, or request regarding your personal data, submit the form below or contact our designated Grievance Officer:
                  </p>
                </div>

                {/* Officer Details */}
                <div className="grid sm:grid-cols-3 gap-4 p-4 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5 text-primary" /> Grievance Officer</p>
                    <p className="text-muted-foreground">Jagadeswar Pati, Data Protection Officer</p>
                    <p className="text-muted-foreground">JG Innovative Hub Pvt. Ltd.</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-primary" /> Contact Channels</p>
                    <p className="text-muted-foreground">grievance@innovative-hub.com</p>
                    <p className="text-muted-foreground">+91 7008999645</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Statutory SLA</p>
                    <p className="text-muted-foreground">Acknowledgment: &lt; 48 hours</p>
                    <p className="text-muted-foreground">Resolution: &lt; 30 calendar days</p>
                  </div>
                </div>

                {/* Interactive Grievance Form */}
                <div className="border border-border rounded-lg p-5 bg-background/50">
                  <h3 className="text-base font-semibold text-foreground mb-3">
                    Register a Privacy Grievance or Data Rights Request
                  </h3>

                  {submittedTicket ? (
                    <div className="p-5 rounded-lg bg-success/10 border border-success/30 text-center space-y-3">
                      <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
                      <h4 className="text-base font-bold text-foreground">Grievance Registered Successfully</h4>
                      <p className="text-xs text-muted-foreground">
                        Your official ticket ID is: <strong className="text-foreground font-mono text-sm">{submittedTicket.ticketId}</strong>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Our Grievance Officer will acknowledge your request within {submittedTicket.acknowledgmentSla} and provide resolution within {submittedTicket.resolutionSla}.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSubmittedTicket(null)}
                        className="text-xs mt-2"
                      >
                        Submit Another Request
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleGrievanceSubmit} className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="g-name" className="text-xs">Your Name *</Label>
                          <Input
                            id="g-name"
                            value={grievanceForm.name}
                            onChange={(e) => setGrievanceForm({ ...grievanceForm, name: e.target.value })}
                            placeholder="Full Name"
                            required
                            className="text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="g-email" className="text-xs">Email Address *</Label>
                          <Input
                            id="g-email"
                            type="email"
                            value={grievanceForm.email}
                            onChange={(e) => setGrievanceForm({ ...grievanceForm, email: e.target.value })}
                            placeholder="you@example.com"
                            required
                            className="text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="g-phone" className="text-xs">Mobile Number (Optional)</Label>
                          <Input
                            id="g-phone"
                            value={grievanceForm.phone}
                            onChange={(e) => setGrievanceForm({ ...grievanceForm, phone: e.target.value })}
                            placeholder="10-digit mobile"
                            className="text-xs"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="g-category" className="text-xs">Request Category *</Label>
                          <Select
                            value={grievanceForm.category}
                            onValueChange={(val) => setGrievanceForm({ ...grievanceForm, category: val })}
                          >
                            <SelectTrigger id="g-category" className="text-xs">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="access_request">Right to Access / Data Export (Section 11)</SelectItem>
                              <SelectItem value="correction_updating">Correction & Updating (Section 12)</SelectItem>
                              <SelectItem value="erasure_deletion">Erasure / Right to be Forgotten (Section 12)</SelectItem>
                              <SelectItem value="consent_withdrawal">Consent Withdrawal (Section 6)</SelectItem>
                              <SelectItem value="marketing_opt_out">Marketing Opt-Out</SelectItem>
                              <SelectItem value="data_breach_inquiry">Security / Breach Inquiry</SelectItem>
                              <SelectItem value="other">Other Data Grievance</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="g-subject" className="text-xs">Subject *</Label>
                        <Input
                          id="g-subject"
                          value={grievanceForm.subject}
                          onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })}
                          placeholder="Brief summary of your request"
                          required
                          className="text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="g-desc" className="text-xs">Description & Specifics *</Label>
                        <Textarea
                          id="g-desc"
                          rows={3}
                          value={grievanceForm.description}
                          onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                          placeholder="Please describe the issue or data rights you wish to exercise..."
                          required
                          className="text-xs"
                        />
                      </div>

                      <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto text-xs flex items-center gap-2">
                        <Send className="w-3.5 h-3.5" />
                        {isSubmitting ? 'Registering...' : 'Submit Grievance'}
                      </Button>
                    </form>
                  )}
                </div>

                <div className="text-xs text-muted-foreground p-3 rounded bg-muted/40 border border-border space-y-1">
                  <p className="font-semibold text-foreground">Escalation to Regulatory Authority:</p>
                  <p>
                    If you are not satisfied with the resolution provided by our Grievance Officer within 30 days, you hold the statutory right under <strong className="text-foreground">Section 13(3) of the DPDP Act</strong> to make a formal complaint to the <strong className="text-foreground">Data Protection Board of India (DPBI)</strong>.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default PrivacyPolicyPage;
