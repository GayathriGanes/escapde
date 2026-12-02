import React, { useState } from 'react';
import {
  Globe,
  Layout,
  MessageSquare,
  HelpCircle,
  Sparkles,
  Save,
  Check,
  Compass,
  Star,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';

export const WebsiteContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'hero' | 'about' | 'collections' | 'testimonials' | 'faq'>('hero');
  const [isSaved, setIsSaved] = useState(false);

  const [heroContent, setHeroContent] = useState({
    badgeText: 'Handcrafted Luxury Travel',
    headline: 'Where Every Journey’s Perfectly Mapped',
    subheadline: 'Bespoke domestic and international itineraries curated around your pace, preferences and style.',
    primaryCta: 'Explore Collections',
    secondaryCta: 'Request Custom Quote',
  });

  const [aboutContent, setAboutContent] = useState({
    title: 'The Art of Thoughtful Travel',
    story: 'At Escapde Travels, we believe travel shouldn’t feel like a cookie-cutter checklist. Founded in Coimbatore, we curate journeys that balance scenic immersion, luxury boutique stays, and flawless timing.',
    philosophy: 'From private Swiss rail carriages to intimate Dal Lake houseboats, our itineraries are hand-stitched with room to breathe.',
    stat1: '100% Tailored Routes',
    stat2: '24/7 Dedicated Support',
  });

  const [testimonials, setTestimonials] = useState([
    {
      id: 1,
      author: 'Vikram & Radhika S.',
      location: 'Bangalore',
      trip: 'Switzerland Alpine Explorer',
      quote: 'Our anniversary trip across Lucerne and Interlaken was magical. Every train transfer and hotel check-in was seamless.',
      rating: 5,
    },
    {
      id: 2,
      author: 'Dr. Anand K.',
      location: 'Chennai',
      trip: 'Kashmir Scenic Retreat',
      quote: 'Staying on the Dal Lake houseboat and taking the Gulmarg Gondola was unforgettable for our entire family.',
      rating: 5,
    },
  ]);

  const [faqs, setFaqs] = useState([
    {
      id: 1,
      question: 'How does booking work with Escapde Travels?',
      answer: 'After exploring our packages or submitting a custom enquiry, our travel specialist consults with you directly. We issue a formal itemized quotation and coordinate all confirmations with you.',
    },
    {
      id: 2,
      question: 'Can I customize the existing packages?',
      answer: 'Yes, every itinerary on our website can be extended, upgraded, or redesigned around your preferred dates, flights, and accommodation category.',
    },
    {
      id: 3,
      question: 'Do packages include international flights and visas?',
      answer: 'Our standard packages focus on land arrangements, scenic rail, accommodation and private transfers. However, we assist with flight suggestions and visa documentation support.',
    },
  ]);

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Website Content Management
            </h2>
            <span className="rounded bg-[#FBF6EF] px-2 py-0.5 text-xs font-semibold text-[#915C27] border border-[#E8CDA9]">
              Live Public Sections
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Configure copy, hero messages, curated collections, traveler reviews and FAQ guides on the public site.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
        >
          {isSaved ? (
            <>
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>Published Changes!</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save & Publish</span>
            </>
          )}
        </button>
      </div>

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 border-b border-[#DDD6CB] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('hero')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'hero'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Layout className="h-4 w-4" />
          <span>Hero Banner</span>
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'about'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>About Escapde</span>
        </button>
        <button
          onClick={() => setActiveTab('testimonials')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'testimonials'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Testimonials ({testimonials.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'faq'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>FAQ Section ({faqs.length})</span>
        </button>
      </div>

      {/* Content Form Body */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-6 space-y-6 shadow-xs">
        {/* Tab 1: Hero */}
        {activeTab === 'hero' && (
          <div className="space-y-4 max-w-3xl">
            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Hero Pill Badge Text
              </label>
              <input
                type="text"
                value={heroContent.badgeText}
                onChange={(e) => setHeroContent({ ...heroContent, badgeText: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Main Headline (H1)
              </label>
              <input
                type="text"
                value={heroContent.headline}
                onChange={(e) => setHeroContent({ ...heroContent, headline: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-sm font-bold text-[#29271F] font-display transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Supporting Subheadline
              </label>
              <textarea
                rows={3}
                value={heroContent.subheadline}
                onChange={(e) => setHeroContent({ ...heroContent, subheadline: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                  Primary CTA Button Label
                </label>
                <input
                  type="text"
                  value={heroContent.primaryCta}
                  onChange={(e) => setHeroContent({ ...heroContent, primaryCta: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                  Secondary CTA Button Label
                </label>
                <input
                  type="text"
                  value={heroContent.secondaryCta}
                  onChange={(e) => setHeroContent({ ...heroContent, secondaryCta: e.target.value })}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: About Escapde */}
        {activeTab === 'about' && (
          <div className="space-y-4 max-w-3xl">
            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Section Heading
              </label>
              <input
                type="text"
                value={aboutContent.title}
                onChange={(e) => setAboutContent({ ...aboutContent, title: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-sm font-bold text-[#29271F] font-display transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Brand Story Paragraph
              </label>
              <textarea
                rows={4}
                value={aboutContent.story}
                onChange={(e) => setAboutContent({ ...aboutContent, story: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#514A41] leading-relaxed transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                Planning Philosophy
              </label>
              <textarea
                rows={3}
                value={aboutContent.philosophy}
                onChange={(e) => setAboutContent({ ...aboutContent, philosophy: e.target.value })}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#514A41] leading-relaxed transition-all"
              />
            </div>
          </div>
        )}

        {/* Tab 3: Testimonials */}
        {activeTab === 'testimonials' && (
          <div className="space-y-4 max-w-3xl">
            <div className="space-y-3">
              {testimonials.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[#29271F] text-xs">{t.author}</h4>
                      <p className="text-[11px] text-[#915C27] font-semibold">{t.trip} • {t.location}</p>
                    </div>
                    <div className="flex text-[#D4AF6A] text-sm">
                      {'★'.repeat(t.rating)}
                    </div>
                  </div>
                  <p className="text-xs text-[#514A41] italic leading-relaxed">"{t.quote}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: FAQ */}
        {activeTab === 'faq' && (
          <div className="space-y-4 max-w-3xl">
            <div className="space-y-3">
              {faqs.map((faq) => (
                <div key={faq.id} className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-1.5">
                  <h4 className="font-bold text-[#29271F] text-xs flex items-center gap-2">
                    <span className="text-[#915C27] font-extrabold">Q:</span> {faq.question}
                  </h4>
                  <p className="text-xs text-[#514A41] leading-relaxed pl-5">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
