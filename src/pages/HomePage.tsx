import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Settings, Calendar, Clock, ArrowRight, Cpu, ShieldCheck, Wrench, LayoutGrid, ShoppingCart, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SEO from '@/components/SEO';
import { workshopsApi, Workshop, feedbackApi } from '@/services/api';
import { useFreshData } from '@/hooks/useFreshData';
import ScrollReveal from '@/components/ScrollReveal';
import { useToast } from '@/hooks/use-toast';

const offerings = [
  {
    icon: Zap,
    title: 'E-Shop for Components',
    description: 'Explore a vast catalog of high-quality electrical and electronic components for your projects.',
    path: '/eshop',
    hoverColor: 'hover:border-emerald-500/70',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    isExternal: false,
  },
  {
    icon: Settings,
    title: 'Project Kits',
    description: 'Get everything you need in one kit.',
    path: '/project-kits',
    hoverColor: 'hover:border-primary/70',
    image: 'https://images.unsplash.com/photo-1620634415912-ec5aa1e89d0d?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
    isExternal: false,
  },
  {
    icon: Cpu,
    title: 'Product Development',
    description: 'Bespoke design, rapid prototyping, PCB routing, 3D printing and industrial manufacturing for custom engineering products.',
    path: '/product-development',
    hoverColor: 'hover:border-blue-500/70',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    isExternal: false,
  },
];


const WebsiteFeedback = () => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast({ title: 'Rating Required', description: 'Please select a star rating.', variant: 'destructive' });
      return;
    }
    if (!message.trim()) {
      toast({ title: 'Message Required', description: 'Please enter your feedback message.', variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    try {
      await feedbackApi.submit({ rating, message, device: navigator.userAgent });
      toast({ title: 'Feedback Submitted', description: 'Thank you for your feedback!' });
      setRating(0);
      setMessage('');
    } catch (err) {
      toast({ title: 'Submission Failed', description: err.message || 'Something went wrong', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative z-10 container mx-auto px-4 pb-16 pt-8 border-t border-border/20">
      <ScrollReveal direction="up">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-white mb-2">
          Website Feedback
        </h2>
        <p className="text-center text-xs sm:text-sm text-gray-400 mb-8 max-w-md mx-auto">
          We value your opinion. Let us know how we can improve your experience.
        </p>
      </ScrollReveal>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto bg-[#1a2332]/60 backdrop-blur-sm border border-border/40 p-6 sm:p-8 rounded-2xl">
        <div className="flex justify-center gap-2 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
              className="focus:outline-none transition-transform hover:scale-110"
            >
              <Star
                className={`w-8 h-8 ${
                  star <= (hoverRating || rating)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-gray-500'
                }`}
              />
            </button>
          ))}
        </div>
        <div className="mb-6">
          <textarea
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what you think..."
            className="w-full bg-[#0f172a]/80 border border-border/40 rounded-xl p-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 min-h-[120px] resize-y"
          />
          <p className="text-[11px] text-gray-400 text-right mt-1">{message.length}/2000</p>
        </div>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 py-6 text-sm font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
        </Button>
      </form>
    </div>
  );
};

const HomePage = () => {

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFreshData(async () => {
    try {
      const res = await workshopsApi.getAll({ homepage: true });
      if (res.success) {
        const sorted = [...res.data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        setWorkshops(sorted.slice(0, 3));
      }
    } catch (err) {
      console.error('Failed to fetch workshops:', err);
    } finally {
      setIsLoading(false);
    }
  });

  const homePageJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://inovative-hub.com/#website',
        name: 'Innovative Hub',
        url: 'https://inovative-hub.com/',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://inovative-hub.com/eshop/products?search={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': 'https://inovative-hub.com/#organization',
        name: 'Innovative Hub',
        url: 'https://inovative-hub.com/',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Engineering Products & Services',
          itemListElement: [
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Product Development',
                url: 'https://inovative-hub.com/product-development',
                description:
                  'Custom hardware product development, PCB design, embedded firmware, rapid prototyping, and manufacturing support.',
              },
            },
          ],
        },
      },
      {
        '@type': 'ItemList',
        '@id': 'https://inovative-hub.com/#navigation',
        name: 'Primary Site Navigation',
        itemListElement: [
          {
            '@type': 'SiteNavigationElement',
            position: 1,
            name: 'E-Shop',
            url: 'https://inovative-hub.com/eshop',
          },
          {
            '@type': 'SiteNavigationElement',
            position: 2,
            name: 'All Products',
            url: 'https://inovative-hub.com/eshop/products',
          },
          {
            '@type': 'SiteNavigationElement',
            position: 3,
            name: 'Product Development',
            url: 'https://inovative-hub.com/product-development',
          },
          {
            '@type': 'SiteNavigationElement',
            position: 4,
            name: 'Robotics Workshops',
            url: 'https://inovative-hub.com/workshops',
          },
          {
            '@type': 'SiteNavigationElement',
            position: 5,
            name: 'Project Kits',
            url: 'https://inovative-hub.com/project-kits',
          },
          {
            '@type': 'SiteNavigationElement',
            position: 6,
            name: 'Our Gallery',
            url: 'https://inovative-hub.com/gallery',
          },
        ],
      },
    ],
  });

  return (
    <>
      <SEO
        title="Robotics, IoT & Embedded Systems in Odisha"
        description="Your all-in-one innovation platform for robotics, IoT, embedded systems, and custom hardware product development. Shop electronic components, project kits, PCB prototyping, and workshops."
        keywords="Innovative Hub, product development, custom hardware engineering, PCB design Odisha, robotics, IoT, embedded systems, electronic components, project kits"
        path="/"
        jsonLd={[homePageJsonLd]}
      />
      <section className="relative min-h-screen flex flex-col overflow-x-hidden overflow-y-visible pb-12" aria-label="Home">
        {/* Video Background - covers entire section */}
        <div className="absolute inset-0 z-0">
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="w-full h-full object-cover"
            aria-hidden="true"
          >
            <source src="/videos/hero-video.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-black/65" />
        </div>

        {/* Scrolling Marquee Hiring Line */}
        <div className="relative z-10 w-full bg-primary/10 border-y border-primary/20 py-3 overflow-hidden my-6 backdrop-blur-sm group cursor-pointer hover:bg-primary/20 transition-colors">
          <style>{`
            @keyframes marquee {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(-50%, 0, 0); }
            }
            .animate-marquee-slow {
              display: inline-flex;
              animation: marquee 25s linear infinite;
            }
            .group:hover .animate-marquee-slow {
              animation-play-state: paused;
            }
          `}</style>
          <div className="animate-marquee-slow whitespace-nowrap flex gap-12 text-xs sm:text-sm font-semibold uppercase tracking-wider text-primary">
            <div className="flex gap-12 shrink-0">
              <span>We are hiring interns! Apply as soon as possible • Paid and self-funded positions open • Dive into Robotics, PCB design & IoT •</span>
              <span>We are hiring interns! Apply as soon as possible • Paid and self-funded positions open • Dive into Robotics, PCB design & IoT •</span>
            </div>
            <div className="flex gap-12 shrink-0">
              <span>We are hiring interns! Apply as soon as possible • Paid and self-funded positions open • Dive into Robotics, PCB design & IoT •</span>
              <span>We are hiring interns! Apply as soon as possible • Paid and self-funded positions open • Dive into Robotics, PCB design & IoT •</span>
            </div>
          </div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-4 text-center pt-24 pb-6 md:pt-32 md:pb-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 animate-fade-in italic">
            Innovative Hub
          </h1>
          <p className="text-sm md:text-base text-gray-300 max-w-2xl mx-auto mb-6 animate-fade-in px-4" style={{ animationDelay: '0.2s' }}>
            Your all-in-one innovation platform for robotics, IoT, and embedded systems. We provide the tools, knowledge, and community to transform your ideas into real-world solutions.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <Link to="/eshop">
              <Button size="lg" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-6 text-lg font-bold shadow-lg shadow-primary/20 gap-2 transition-all hover:scale-105 active:scale-95">
                <ShoppingCart className="w-5 h-5" />
                Explore Products
              </Button>
            </Link>
          </div>
        </div>

        {/* Core Offerings - within the same video background */}
        <div className="relative z-10 container mx-auto px-4 pb-16">
          <ScrollReveal direction="up">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-white mb-8">
              Our Core Offerings
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {offerings.map((offering, idx) => {
              const cardContent = (
                <div className={`relative h-full min-h-[270px] rounded-2xl overflow-hidden border border-white/15 ${offering.hoverColor} transition-all duration-500 shadow-xl group hover:shadow-2xl`}>
                  {/* Real Background Image */}
                  <img
                    src={offering.image}
                    alt={offering.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                    loading="lazy"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src !== '/placeholder.svg' && !target.src.endsWith('/placeholder.svg')) {
                        target.onerror = null;
                        target.src = '/placeholder.svg';
                      }
                    }}
                  />
                  {/* Dark Gradient Overlay for High Contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/85 to-[#090d16]/50 group-hover:via-[#090d16]/75 transition-colors duration-300" />
                  
                  {/* Card Body */}
                  <div className="relative z-10 flex flex-col items-center text-center h-full p-6 sm:p-7">
                    <div className="w-14 h-14 rounded-2xl bg-primary/20 backdrop-blur-md border border-primary/30 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-primary/30 transition-all duration-300 shadow-lg">
                      <offering.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2.5 tracking-tight group-hover:text-primary transition-colors duration-300">
                      {offering.title}
                    </h3>
                    <p className="text-sm text-gray-300 leading-relaxed font-normal flex-1 max-w-sm">
                      {offering.description}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider group-hover:translate-x-1 transition-transform">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              );

              return (
                <ScrollReveal key={offering.title} delay={idx * 150} direction="up" className="h-full">
                  {offering.isExternal ? (
                    <a
                      href={offering.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block h-full"
                    >
                      {cardContent}
                    </a>
                  ) : (
                    <Link
                      to={offering.path}
                      className="group block h-full"
                    >
                      {cardContent}
                    </Link>
                  )}
                </ScrollReveal>
              );
            })}
          </div>
        </div>

        {/* Upcoming Workshops Section */}
        <div className="relative z-10 container mx-auto px-4 pb-12 pt-8 border-t border-border/20">
          <ScrollReveal direction="up">
            <h2 className="text-2xl md:text-3xl font-bold text-center text-white mb-2">
              Upcoming Live Workshops
            </h2>
            <p className="text-center text-xs sm:text-sm text-gray-400 mb-8 max-w-md mx-auto">
              Join our live, interactive engineering and robotics workshops hosted by industry experts.
            </p>
          </ScrollReveal>

          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : workshops.length === 0 ? (
            <ScrollReveal direction="scale">
              <div className="text-center py-10 bg-[#1a2332]/40 border border-border/40 rounded-xl max-w-sm mx-auto p-6">
                <Calendar className="w-8 h-8 mx-auto text-gray-500 mb-2" />
                <p className="text-sm text-gray-400">No upcoming workshops scheduled at the moment.</p>
              </div>
            </ScrollReveal>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                {workshops.map((w, idx) => (
                  <ScrollReveal key={w._id} delay={idx * 150} direction="up" className="h-full">
                    <Link 
                      to={`/workshop/${w._id}`}
                      className="bg-[#1a2332]/60 backdrop-blur-sm border border-border/40 p-4 rounded-xl flex flex-col justify-between hover:border-primary/50 transition-all duration-300 hover:bg-[#1a2332]/80 group text-left h-full"
                    >
                      <div>
                        {w.thumbnail ? (
                          <div className="w-full h-32 rounded-lg overflow-hidden mb-3.5">
                            <img src={w.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt={w.title} />
                          </div>
                        ) : (
                          <div className="w-full h-32 bg-gradient-to-br from-[#1e293b] to-[#0f172a] rounded-lg flex items-center justify-center mb-3.5">
                            <Calendar className="w-6 h-6 text-primary/60" />
                          </div>
                        )}
                        <h3 className="text-sm font-bold text-white line-clamp-1 mb-1.5 group-hover:text-primary transition-colors" title={w.title}>
                          {w.title}
                        </h3>
                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mb-4">
                          {w.description}
                        </p>
                      </div>

                      <div className="space-y-1.5 text-[11px] text-gray-400 border-t border-border/20 pt-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>{new Date(w.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-primary" />
                          <span>{w.time} ({w.duration})</span>
                        </div>
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>

              <ScrollReveal direction="fade" delay={300}>
                <div className="text-center mt-10">
                  <Link to="/workshops">
                    <Button variant="outline" className="rounded-full border-primary/40 hover:border-primary text-primary hover:text-white font-semibold gap-2 px-6">
                      View All Workshops
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </ScrollReveal>
            </>
          )}
        </div>
        <WebsiteFeedback />
      </section>
    </>
  );
};

export default HomePage;
