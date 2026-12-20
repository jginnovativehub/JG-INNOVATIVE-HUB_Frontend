import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, ExternalLink, Youtube, MessageCircle } from 'lucide-react';
import { visitorsApi } from '../services/api';

const VISITOR_COUNT_CACHE_KEY = 'ih_visitor_count';

const getCachedVisitorCount = (): number | null => {
  try {
    const raw = sessionStorage.getItem(VISITOR_COUNT_CACHE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
};

const Footer = () => {
  const [visitorCount, setVisitorCount] = useState<number | null>(getCachedVisitorCount);

  useEffect(() => {
    const updateCount = (count: number) => {
      if (!Number.isFinite(count)) return;
      setVisitorCount(count);
      try {
        sessionStorage.setItem(VISITOR_COUNT_CACHE_KEY, String(count));
      } catch {
        // Ignore storage errors
      }
    };

    const fetchVisitors = async () => {
      try {
        const res = await visitorsApi.get();
        if (res.success && typeof res.data?.count === 'number') {
          updateCount(res.data.count);
        }
      } catch (err) {
        console.error('Failed to sync visitor count:', err);
      }
    };

    const handleVisitorUpdated = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      if (typeof count === 'number') updateCount(count);
    };

    if (getCachedVisitorCount() === null) {
      fetchVisitors();
    }
    window.addEventListener('visitor-count-updated', handleVisitorUpdated);

    const interval = setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await visitorsApi.get();
        if (res.success && typeof res.data?.count === 'number') {
          updateCount(res.data.count);
        }
      } catch {
        // Silent error
      }
    }, 60000);

    return () => {
      clearInterval(interval);
      window.removeEventListener('visitor-count-updated', handleVisitorUpdated);
    };
  }, []);

  const quickLinks = [
    { name: 'Home', path: '/' },
    { name: 'E-Shop & Products', path: '/eshop' },
    { name: 'Product Development', path: '/product-development' },
    { name: 'Project Kits', path: '/project-kits' },
    { name: 'Workshops', path: '/workshops' },
    { name: 'Internships', path: '/internships' },
  ];

  const companyLinks = [
    { name: 'About Us', path: '/about' },
    { name: 'Contact Us', path: '/contact' },
    { name: 'FAQ', path: '/faq' },
    { name: 'Gallery', path: '/gallery' },
  ];

  const legalLinks = [
    { name: 'Privacy Policy (DPDP Act)', path: '/privacy-policy' },
    { name: 'Terms & Conditions', path: '/terms-conditions' },
    { name: 'Grievance Redressal', path: '/privacy-policy#grievance' },
  ];

  const socialLinks = [
    { name: 'Instagram', icon: Instagram, url: 'https://www.instagram.com/jginnovativehub' },
    { name: 'Facebook', icon: Facebook, url: 'https://www.facebook.com/share/18CKz7ZSqC/' },
    { name: 'LinkedIn', icon: Linkedin, url: 'https://www.linkedin.com/company/jg-innovative-hub-pvt-ltd/' },
    { name: 'YouTube', icon: Youtube, url: 'https://www.youtube.com/@Inovative_hub' },
    { name: 'WhatsApp', icon: MessageCircle, url: 'https://whatsapp.com/channel/0029Vb8GAtt1NCrPKRvlKr2p' },
  ];

  return (
    <footer className="bg-footer border-t border-border/40 text-footer-text">
      <div className="container mx-auto px-4 py-8 md:py-10 max-w-7xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-6">
          {/* Column 1: Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">Quick Links</h4>
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-footer-muted hover:text-white hover:translate-x-1 transition-all duration-200 inline-block py-1 touch-manipulation"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Company */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">Company</h4>
            <ul className="space-y-2">
              {companyLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-footer-muted hover:text-white hover:translate-x-1 transition-all duration-200 inline-block py-1 touch-manipulation"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Legal */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">Legal</h4>
            <ul className="space-y-2">
              {legalLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-footer-muted hover:text-white hover:translate-x-1 transition-all duration-200 inline-block py-1 touch-manipulation"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-preferences'))}
                  className="text-sm text-footer-muted hover:text-white hover:translate-x-1 transition-all duration-200 inline-block py-1 touch-manipulation text-left cursor-pointer"
                >
                  Consent & Cookie Preferences
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Links / Social */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">INNOVATIVE HUB</h4>
            <p className="text-sm text-footer-muted leading-relaxed mb-4">
              Innovative Hub is an innovation-driven technology and product engineering brand of JG Innovative Hub Pvt. Ltd., founded by Mr. Jagadeswar Pati. We bridge the gap between ideas and implementation by developing innovative, intelligent, and sustainable solutions for a smarter and more connected future.
            </p>
            <div className="text-xs text-footer-muted/90 space-y-1 mb-5">
              <p><strong className="text-white/90">JG Innovative Hub Pvt. Ltd.</strong></p>
              <p>Near Gothapatana Square, Malipada, Bhubaneswar, Odisha - 751003</p>
              <p>GSTIN: <span className="font-mono text-white/90">21AAHCJ3878P1ZZ</span></p>
              <p>
                Email:{' '}
                <a href="mailto:support@inovative-hub.com" className="text-primary hover:underline">
                  support@inovative-hub.com
                </a>
              </p>
              <p>
                Phone:{' '}
                <a href="tel:+917008999645" className="text-primary hover:underline">
                  +91 7008999645
                </a>
              </p>
            </div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-3">Follow Us</h4>
            <div className="flex flex-wrap gap-3.5 mt-2">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white/5 border border-white/10 hover:border-primary/50 flex items-center justify-center text-footer-muted hover:text-white transition-all group touch-manipulation"
                  title={social.name}
                >
                  <social.icon className="w-4.5 h-4.5 group-hover:scale-110 transition-transform duration-200" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-footer-muted text-center sm:text-left">
            © {new Date().getFullYear()} Innovative Hub. All rights reserved.
          </p>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1.5 text-xs text-footer-muted">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span>
              Platform Visitors:{' '}
              {visitorCount !== null ? (
                <strong className="text-white font-mono">{visitorCount.toLocaleString()}</strong>
              ) : (
                <span className="inline-block w-12 h-3.5 bg-white/15 rounded animate-pulse align-middle" aria-label="Loading visitor count" />
              )}
            </span>
          </div>
          <p className="text-xs text-footer-muted/60 text-center sm:text-right">
            Providing tools, knowledge, and community to transform ideas into reality.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
