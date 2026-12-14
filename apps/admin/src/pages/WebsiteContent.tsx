import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Compass,
  Edit3,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layout,
  Plus,
  RotateCcw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AboutUsEditor } from '../components/content/AboutUsEditor';
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog';
import { VisibilityToggle } from '../components/destinations/VisibilityToggle';
import { Badge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { useAdminStats } from '../context/AdminStatsContext';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  mediaApi,
  websiteContentApi,
  type ApiAboutUsContent,
  type ApiAboutUsState,
  type ApiFaqItem,
  type ApiHeroContent,
  type ApiMedia,
  type ApiTestimonialItem,
} from '../lib/api';

const DEFAULT_ABOUT_US_FORM: ApiAboutUsContent = {
  hero: {
    eyebrow: 'About Escapde',
    title: 'Travel planning should feel personal.',
    copy: 'At Escapde Travels, we believe every journey should be as unique as the traveller taking it.',
    heroImageId: null,
    heroImage: null,
  },
  story: {
    visible: true,
    eyebrow: 'Our story',
    heading: 'Understand the vision. Curate the right experiences.',
    paragraphs: [
      {
        id: 'story-p-1',
        text: 'We specialise in creating thoughtfully planned holidays, meaningful experiences, and seamless travel arrangements tailored to individual preferences, interests, and budgets.',
        order: 1,
        visible: true,
      },
      {
        id: 'story-p-2',
        text: 'From relaxing escapes and adventurous getaways to family holidays, romantic retreats, international explorations and corporate travel requirements, our role is to make planning easier from beginning to end.',
        order: 2,
        visible: true,
      },
    ],
    imageId: null,
    image: null,
  },
  approach: {
    visible: true,
    eyebrow: 'Our approach',
    items: [
      {
        id: 'approach-1',
        title: 'Listen',
        description: 'We begin with your priorities, pace and practical needs.',
        order: 1,
        visible: true,
      },
      {
        id: 'approach-2',
        title: 'Curate',
        description: 'We shape the right route, stays and experiences around them.',
        order: 2,
        visible: true,
      },
      {
        id: 'approach-3',
        title: 'Support',
        description: 'We help coordinate the journey with clear, human communication.',
        order: 3,
        visible: true,
      },
    ],
  },
  mission: {
    visible: true,
    eyebrow: 'Proposed mission',
    statement: 'To make thoughtful, personalised travel planning easier and more human.',
    footnote: 'Editable proposed brand messaging, pending approval.',
  },
  vision: {
    visible: true,
    eyebrow: 'Proposed vision',
    statement: 'A future where every traveller can experience a journey that genuinely fits.',
    footnote: 'Editable proposed brand messaging, pending approval.',
  },
  services: {
    visible: true,
    eyebrow: 'Our services',
    items: [
      { id: 'service-1', text: 'Domestic and international holidays', order: 1, visible: true },
      { id: 'service-2', text: 'Corporate travel arrangements', order: 2, visible: true },
      { id: 'service-3', text: 'Accommodation and flights', order: 3, visible: true },
      { id: 'service-4', text: 'Visa assistance', order: 4, visible: true },
      { id: 'service-5', text: 'Transportation and transfers', order: 5, visible: true },
      { id: 'service-6', text: 'Activities and travel support', order: 6, visible: true },
    ],
    ctaVisible: true,
    ctaLabel: 'Plan your next journey',
    ctaHref: '/plan-your-trip',
  },
};

const DEFAULT_ABOUT_US_STATE: ApiAboutUsState = {
  draft: DEFAULT_ABOUT_US_FORM,
  published: DEFAULT_ABOUT_US_FORM,
  hasUnpublishedChanges: false,
  draftUpdatedAt: null,
  publishedAt: null,
};

const DEFAULT_HERO_FORM: ApiHeroContent = {
  eyebrow: 'Explore more. Experience more.',
  headline: 'Your Next Journey Begins Here.',
  subheadline:
    'Discover extraordinary destinations and thoughtfully curated travel experiences designed around your preferences, interests, and budget.',
  primaryCtaLabel: 'Explore destinations',
  primaryCtaHref: '/destinations',
  secondaryCtaLabel: 'Plan your trip',
  secondaryCtaHref: '/plan-your-trip',
  heroImageId: null,
  heroImage: null,
};

interface TestimonialDraft {
  id?: string;
  name: string;
  content: string;
  location: string;
  trip: string;
  rating: number;
  imageId: string | null;
  image: ApiMedia | null;
  published: boolean;
  visible: boolean;
}

interface FaqDraft {
  id?: string;
  question: string;
  answer: string;
  published: boolean;
}

export const WebsiteContent: React.FC = () => {
  const { refreshStats } = useAdminStats();
  const { hasAnyPermission } = useAuth();
  const canModifyContent = hasAnyPermission([
    ['website_content', 'edit'],
    ['website_content', 'publish'],
  ]);
  const [activeTab, setActiveTab] = useState<'hero' | 'about' | 'testimonials' | 'faq'>('hero');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [heroContent, setHeroContent] = useState<ApiHeroContent>(DEFAULT_HERO_FORM);
  const [defaultHeroImage, setDefaultHeroImage] = useState<ApiMedia | null>(null);
  const [aboutState, setAboutState] = useState<ApiAboutUsState>(DEFAULT_ABOUT_US_STATE);
  const [aboutDraft, setAboutDraft] = useState<ApiAboutUsContent>(DEFAULT_ABOUT_US_FORM);
  const [testimonials, setTestimonials] = useState<ApiTestimonialItem[]>([]);
  const [faqs, setFaqs] = useState<ApiFaqItem[]>([]);

  // Media library state for Hero & Testimonial image pickers
  const [mediaLibrary, setMediaLibrary] = useState<ApiMedia[]>([]);
  const [heroMediaPickerOpen, setHeroMediaPickerOpen] = useState(false);
  const [heroImageUploading, setHeroImageUploading] = useState(false);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);

  // Testimonial drawer + delete state
  const [testimonialDrawerOpen, setTestimonialDrawerOpen] = useState(false);
  const [testimonialDraft, setTestimonialDraft] = useState<TestimonialDraft>({
    name: '',
    content: '',
    location: '',
    trip: '',
    rating: 5,
    imageId: null,
    image: null,
    published: true,
    visible: true,
  });
  const [testimonialMediaPickerOpen, setTestimonialMediaPickerOpen] = useState(false);
  const [testimonialImageUploading, setTestimonialImageUploading] = useState(false);
  const testimonialUploadRef = useRef<HTMLInputElement | null>(null);
  const [testimonialFormError, setTestimonialFormError] = useState<string | null>(null);
  const [deleteTestimonialTarget, setDeleteTestimonialTarget] =
    useState<ApiTestimonialItem | null>(null);

  // FAQ drawer + delete state
  const [faqDrawerOpen, setFaqDrawerOpen] = useState(false);
  const [faqDraft, setFaqDraft] = useState<FaqDraft>({
    question: '',
    answer: '',
    published: true,
  });
  const [faqFormError, setFaqFormError] = useState<string | null>(null);
  const [deleteFaqTarget, setDeleteFaqTarget] = useState<ApiFaqItem | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([websiteContentApi.get(), mediaApi.list()])
      .then(([contentRes, mediaRes]) => {
        if (!mounted) return;
        setHeroContent(contentRes.hero);
        setDefaultHeroImage(contentRes.defaultHeroImage);
        if (contentRes.about) {
          setAboutState(contentRes.about);
          setAboutDraft(contentRes.about.draft);
        }
        setTestimonials(contentRes.testimonials);
        setFaqs(contentRes.faqs);
        setMediaLibrary(mediaRes.media || []);
      })
      .catch((err) => {
        if (!mounted) return;
        setErrorMessage(
          err instanceof ApiError ? err.message : 'Unable to load website content.',
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const flashSaved = (message: string) => {
    setStatusMessage(message);
    setErrorMessage(null);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  // -------------------------
  // Hero handlers
  // -------------------------
  const handleSaveHero = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const res = await websiteContentApi.updateHero({
        eyebrow: heroContent.eyebrow.trim(),
        headline: heroContent.headline.trim(),
        subheadline: heroContent.subheadline.trim(),
        primaryCtaLabel: heroContent.primaryCtaLabel.trim(),
        primaryCtaHref: heroContent.primaryCtaHref.trim() || '/destinations',
        secondaryCtaLabel: heroContent.secondaryCtaLabel.trim(),
        secondaryCtaHref: heroContent.secondaryCtaHref.trim() || '/plan-your-trip',
        heroImageId: heroContent.heroImageId ?? null,
      });
      setHeroContent(res.hero);
      flashSaved('Hero Section updated and synchronized with the public homepage.');
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to save Hero Section.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleHeroUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setHeroImageUploading(true);
    setErrorMessage(null);
    try {
      const { media } = await mediaApi.uploadFile(file, 'Homepage Hero Banner', 'general');
      setMediaLibrary((prev) => [media, ...prev]);
      refreshStats();
      setHeroContent((prev) => ({
        ...prev,
        heroImageId: media.id,
        heroImage: media,
      }));
      setHeroMediaPickerOpen(false);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to upload hero image.');
    } finally {
      setHeroImageUploading(false);
    }
  };

  // -------------------------
  // Testimonials persistence
  // -------------------------
  const persistTestimonials = async (nextList: ApiTestimonialItem[], message: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const payload = nextList.map((item, idx) => ({
        id: item.id,
        name: item.name,
        content: item.content,
        location: item.location,
        trip: item.trip,
        rating: item.rating,
        imageId: item.imageId ?? null,
        published: item.published,
        visible: item.visible,
        order: idx + 1,
      }));
      const res = await websiteContentApi.updateTestimonials(payload);
      setTestimonials(res.testimonials);
      flashSaved(message);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to save testimonials.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const openAddTestimonial = () => {
    setTestimonialFormError(null);
    setTestimonialMediaPickerOpen(false);
    setTestimonialDraft({
      name: '',
      content: '',
      location: '',
      trip: '',
      rating: 5,
      imageId: null,
      image: null,
      published: true,
      visible: true,
    });
    setTestimonialDrawerOpen(true);
  };

  const openEditTestimonial = (item: ApiTestimonialItem) => {
    setTestimonialFormError(null);
    setTestimonialMediaPickerOpen(false);
    setTestimonialDraft({
      id: item.id,
      name: item.name,
      content: item.content,
      location: item.location,
      trip: item.trip,
      rating: item.rating,
      imageId: item.imageId,
      image: item.image,
      published: item.published,
      visible: item.visible,
    });
    setTestimonialDrawerOpen(true);
  };

  const handleTestimonialImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTestimonialImageUploading(true);
    setTestimonialFormError(null);
    try {
      const { media } = await mediaApi.uploadFile(
        file,
        testimonialDraft.name ? `${testimonialDraft.name} Testimonial` : 'Customer Testimonial',
        'general',
      );
      setMediaLibrary((prev) => [media, ...prev]);
      refreshStats();
      setTestimonialDraft((prev) => ({
        ...prev,
        imageId: media.id,
        image: media,
      }));
      setTestimonialMediaPickerOpen(false);
    } catch (err) {
      setTestimonialFormError(
        err instanceof ApiError ? err.message : 'Failed to upload customer photo.',
      );
    } finally {
      setTestimonialImageUploading(false);
    }
  };

  const handleSaveTestimonialDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = testimonialDraft.name.trim();
    const cleanContent = testimonialDraft.content.trim();
    if (!cleanName) {
      setTestimonialFormError('Customer name is required.');
      return;
    }
    if (!cleanContent) {
      setTestimonialFormError('Testimonial content is required.');
      return;
    }

    const isEditing = Boolean(testimonialDraft.id);
    const updatedItem: ApiTestimonialItem = {
      id: testimonialDraft.id || `temp-${Date.now()}`,
      name: cleanName,
      content: cleanContent,
      location: testimonialDraft.location.trim(),
      trip: testimonialDraft.trip.trim(),
      rating: testimonialDraft.rating,
      imageId: testimonialDraft.imageId ?? null,
      image: testimonialDraft.image ?? null,
      published: testimonialDraft.published,
      visible: testimonialDraft.visible,
      order: isEditing
        ? testimonials.find((t) => t.id === testimonialDraft.id)?.order || testimonials.length
        : testimonials.length + 1,
    };

    const nextList = isEditing
      ? testimonials.map((t) => (t.id === testimonialDraft.id ? updatedItem : t))
      : [...testimonials, updatedItem];

    const ok = await persistTestimonials(
      nextList,
      isEditing ? 'Testimonial updated.' : 'New testimonial added.',
    );
    if (ok) {
      setTestimonialDrawerOpen(false);
    }
  };

  const handleToggleTestimonialPublished = async (id: string) => {
    const nextList = testimonials.map((t) =>
      t.id === id ? { ...t, published: !t.published } : t,
    );
    await persistTestimonials(nextList, 'Testimonial publication status updated.');
  };

  const handleToggleTestimonialVisible = async (id: string, nextVisible: boolean) => {
    const nextList = testimonials.map((t) =>
      t.id === id ? { ...t, visible: nextVisible } : t,
    );
    await persistTestimonials(nextList, 'Testimonial website visibility updated.');
  };

  const handleMoveTestimonial = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= testimonials.length) return;
    const reordered = [...testimonials];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await persistTestimonials(reordered, 'Testimonial display order updated.');
  };

  const handleConfirmDeleteTestimonial = async () => {
    if (!deleteTestimonialTarget) return;
    const nextList = testimonials.filter((t) => t.id !== deleteTestimonialTarget.id);
    const ok = await persistTestimonials(nextList, 'Testimonial deleted.');
    if (ok) {
      setDeleteTestimonialTarget(null);
    }
  };

  // -------------------------
  // FAQ persistence
  // -------------------------
  const persistFaqs = async (nextList: ApiFaqItem[], message: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const payload = nextList.map((item, idx) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        published: item.published,
        order: idx + 1,
      }));
      const res = await websiteContentApi.updateFaqs(payload);
      setFaqs(res.faqs);
      flashSaved(message);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to save FAQs.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const openAddFaq = () => {
    setFaqFormError(null);
    setFaqDraft({
      question: '',
      answer: '',
      published: true,
    });
    setFaqDrawerOpen(true);
  };

  const openEditFaq = (faq: ApiFaqItem) => {
    setFaqFormError(null);
    setFaqDraft({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      published: faq.published,
    });
    setFaqDrawerOpen(true);
  };

  const handleSaveFaqDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuestion = faqDraft.question.trim();
    const cleanAnswer = faqDraft.answer.trim();
    if (!cleanQuestion) {
      setFaqFormError('FAQ question is required.');
      return;
    }
    if (!cleanAnswer) {
      setFaqFormError('FAQ answer is required.');
      return;
    }

    const isEditing = Boolean(faqDraft.id);
    const updatedItem: ApiFaqItem = {
      id: faqDraft.id || `faq-${Date.now()}`,
      question: cleanQuestion,
      answer: cleanAnswer,
      published: faqDraft.published,
      order: isEditing
        ? faqs.find((f) => f.id === faqDraft.id)?.order || faqs.length
        : faqs.length + 1,
    };

    const nextList = isEditing
      ? faqs.map((f) => (f.id === faqDraft.id ? updatedItem : f))
      : [...faqs, updatedItem];

    const ok = await persistFaqs(nextList, isEditing ? 'FAQ updated.' : 'New FAQ added.');
    if (ok) {
      setFaqDrawerOpen(false);
    }
  };

  const handleToggleFaqPublished = async (id: string) => {
    const nextList = faqs.map((f) => (f.id === id ? { ...f, published: !f.published } : f));
    await persistFaqs(nextList, 'FAQ publication status updated.');
  };

  const handleMoveFaq = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= faqs.length) return;
    const reordered = [...faqs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await persistFaqs(reordered, 'FAQ display order updated.');
  };

  const handleConfirmDeleteFaq = async () => {
    if (!deleteFaqTarget) return;
    const nextList = faqs.filter((f) => f.id !== deleteFaqTarget.id);
    const ok = await persistFaqs(nextList, 'FAQ deleted.');
    if (ok) {
      setDeleteFaqTarget(null);
    }
  };

  const handlePersistAbout = async (action: 'draft' | 'publish' | 'discard') => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const payload =
        action === 'discard'
          ? { action: 'discard' as const }
          : {
              action,
              hero: {
                eyebrow: aboutDraft.hero.eyebrow.trim(),
                title: aboutDraft.hero.title.trim(),
                copy: aboutDraft.hero.copy.trim(),
                heroImageId: aboutDraft.hero.heroImageId ?? null,
              },
              story: {
                visible: aboutDraft.story.visible,
                eyebrow: aboutDraft.story.eyebrow.trim(),
                heading: aboutDraft.story.heading.trim(),
                paragraphs: aboutDraft.story.paragraphs
                  .map((p, idx) => ({
                    id: p.id,
                    text: p.text.trim(),
                    order: idx + 1,
                    visible: p.visible,
                  }))
                  .filter((p) => p.text.length > 0),
                imageId: aboutDraft.story.imageId ?? null,
              },
              approach: {
                visible: aboutDraft.approach.visible,
                eyebrow: aboutDraft.approach.eyebrow.trim(),
                items: aboutDraft.approach.items
                  .map((item, idx) => ({
                    id: item.id,
                    title: item.title.trim(),
                    description: item.description.trim(),
                    order: idx + 1,
                    visible: item.visible,
                  }))
                  .filter((item) => item.title.length > 0),
              },
              mission: {
                visible: aboutDraft.mission.visible,
                eyebrow: aboutDraft.mission.eyebrow.trim(),
                statement: aboutDraft.mission.statement.trim(),
                footnote: aboutDraft.mission.footnote.trim(),
              },
              vision: {
                visible: aboutDraft.vision.visible,
                eyebrow: aboutDraft.vision.eyebrow.trim(),
                statement: aboutDraft.vision.statement.trim(),
                footnote: aboutDraft.vision.footnote.trim(),
              },
              services: {
                visible: aboutDraft.services.visible,
                eyebrow: aboutDraft.services.eyebrow.trim(),
                items: aboutDraft.services.items
                  .map((item, idx) => ({
                    id: item.id,
                    text: item.text.trim(),
                    order: idx + 1,
                    visible: item.visible,
                  }))
                  .filter((item) => item.text.length > 0),
                ctaVisible: aboutDraft.services.ctaVisible,
                ctaLabel: aboutDraft.services.ctaLabel.trim(),
                ctaHref: aboutDraft.services.ctaHref.trim() || '/plan-your-trip',
              },
            };

      const res = await websiteContentApi.updateAbout(payload);
      setAboutState(res.about);
      setAboutDraft(res.about.draft);
      refreshStats();

      if (action === 'publish') {
        flashSaved('About Us page published and synchronized with the public website.');
      } else if (action === 'discard') {
        flashSaved('Discarded unpublished About Us draft changes.');
      } else {
        flashSaved('About Us draft saved. Live public /about page remains unchanged until published.');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Failed to save About Us content.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCurrentTab = async () => {
    if (activeTab === 'hero') {
      await handleSaveHero();
    } else if (activeTab === 'about') {
      await handlePersistAbout('publish');
    } else if (activeTab === 'testimonials') {
      await persistTestimonials(testimonials, 'Testimonials synchronized with public website.');
    } else {
      await persistFaqs(faqs, 'FAQs synchronized with public website.');
    }
  };

  const effectiveHeroPreviewImage = heroContent.heroImage || defaultHeroImage;
  const publishedVisibleTestimonialsCount = testimonials.filter(
    (t) => t.published && t.visible,
  ).length;
  const publishedFaqsCount = faqs.filter((f) => f.published).length;

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Website Content Management
            </h2>
            <span className="rounded bg-[#F6F8EF] px-2 py-0.5 text-xs font-semibold text-[#505C28] border border-[#D4DFB1]">
              Synced with PostgreSQL
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Manage the live public Hero Banner, About Us page, customer Testimonials, and FAQ Section.
          </p>
        </div>

        {canModifyContent && (
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'about' && (
              <button
                type="button"
                onClick={() => handlePersistAbout('draft')}
                disabled={isSaving || loading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-4 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] transition-colors disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>Save Draft</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveCurrentTab}
              disabled={isSaving || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Upload className="h-4 w-4 animate-pulse" />
                  <span>Saving...</span>
                </>
              ) : isSaved ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>Published Changes!</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save &amp; Publish</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-4 py-3 text-xs text-[#A33E32]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D4DFB1] bg-[#F6F8EF] px-4 py-3 text-xs text-[#505C28]">
          <Check className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 border-b border-[#DDD6CB] pb-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'hero'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Layout className="h-4 w-4" />
          <span>Hero Banner</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('about')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'about'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Compass className="h-4 w-4" />
          <span>About Us</span>
          {aboutState.hasUnpublishedChanges && (
            <span className="rounded-full bg-[#FAF3E4] px-1.5 py-0.2 text-[9px] font-bold text-[#82520F] border border-[#E8CDA9]">
              Draft
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('testimonials')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'testimonials'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <Star className="h-4 w-4" />
          <span>Testimonials ({testimonials.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('faq')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'faq'
              ? 'border-[#915C27] text-[#915C27]'
              : 'border-transparent text-[#746B60] hover:text-[#29271F]'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>FAQ Section ({faqs.length})</span>
        </button>
      </div>

      {/* Content Body */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-6 space-y-6 shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-xs text-[#746B60]">
            Loading live website content...
          </div>
        ) : (
          <>
            {/* Tab 1: Hero Banner */}
            {activeTab === 'hero' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                      Hero Eyebrow Text
                    </label>
                    <input
                      type="text"
                      value={heroContent.eyebrow}
                      onChange={(e) =>
                        setHeroContent({ ...heroContent, eyebrow: e.target.value })
                      }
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
                      onChange={(e) =>
                        setHeroContent({ ...heroContent, headline: e.target.value })
                      }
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
                      onChange={(e) =>
                        setHeroContent({ ...heroContent, subheadline: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] leading-relaxed transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                        Primary CTA Label
                      </label>
                      <input
                        type="text"
                        value={heroContent.primaryCtaLabel}
                        onChange={(e) =>
                          setHeroContent({ ...heroContent, primaryCtaLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                        Primary CTA Link
                      </label>
                      <input
                        type="text"
                        value={heroContent.primaryCtaHref}
                        onChange={(e) =>
                          setHeroContent({ ...heroContent, primaryCtaHref: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] font-mono transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                        Secondary CTA Label
                      </label>
                      <input
                        type="text"
                        value={heroContent.secondaryCtaLabel}
                        onChange={(e) =>
                          setHeroContent({ ...heroContent, secondaryCtaLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#514A41] uppercase tracking-wider mb-1.5">
                        Secondary CTA Link
                      </label>
                      <input
                        type="text"
                        value={heroContent.secondaryCtaHref}
                        onChange={(e) =>
                          setHeroContent({ ...heroContent, secondaryCtaHref: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#8E8476] bg-[#FAF8F4] p-2.5 text-xs text-[#29271F] font-mono transition-all"
                      />
                    </div>
                  </div>

                  {/* Hero Background Image */}
                  <div className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="block text-xs font-bold text-[#514A41] uppercase tracking-wider">
                          Hero Background Image
                        </span>
                        <p className="text-[11px] text-[#746B60] mt-0.5">
                          {heroContent.heroImage
                            ? `Custom media selected: ${heroContent.heroImage.filename}`
                            : defaultHeroImage
                              ? `Using default destination image (${defaultHeroImage.filename})`
                              : 'No hero image selected yet'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={heroUploadRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleHeroUploadFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => setHeroMediaPickerOpen((open) => !open)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
                        >
                          <ImageIcon className="h-3.5 w-3.5 text-[#915C27]" />
                          <span>Choose from Media</span>
                        </button>
                        <button
                          type="button"
                          disabled={heroImageUploading}
                          onClick={() => heroUploadRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3 py-1.5 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5] disabled:opacity-50"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{heroImageUploading ? 'Uploading...' : 'Upload New'}</span>
                        </button>
                        {heroContent.heroImageId && (
                          <button
                            type="button"
                            onClick={() =>
                              setHeroContent((prev) => ({
                                ...prev,
                                heroImageId: null,
                                heroImage: null,
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Use Default</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {heroMediaPickerOpen && (
                      <div className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#514A41]">
                            Select Media Library Image
                          </span>
                          <button
                            type="button"
                            onClick={() => setHeroMediaPickerOpen(false)}
                            className="text-xs text-[#746B60] hover:text-[#29271F]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto">
                          {mediaLibrary.map((m) => {
                            const selected = heroContent.heroImageId === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setHeroContent((prev) => ({
                                    ...prev,
                                    heroImageId: m.id,
                                    heroImage: m,
                                  }));
                                  setHeroMediaPickerOpen(false);
                                }}
                                className={`group relative overflow-hidden rounded-lg border text-left transition-all ${
                                  selected
                                    ? 'border-[#915C27] ring-2 ring-[#915C27]/30'
                                    : 'border-[#DDD6CB] hover:border-[#8E8476]'
                                }`}
                              >
                                <img
                                  src={m.url}
                                  alt={m.alt || m.filename}
                                  className="h-16 w-full object-cover"
                                />
                                <span className="block truncate px-1.5 py-1 text-[10px] text-[#514A41] bg-[#FFFDFC]">
                                  {m.filename}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Homepage Hero Preview */}
                <div className="xl:col-span-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                      Live Public Hero Preview
                    </span>
                    <Badge variant="bronze" size="sm">
                      Homepage Header
                    </Badge>
                  </div>
                  <div className="relative overflow-hidden rounded-2xl border border-[#173d38] bg-[#123a36] min-h-[300px] flex items-end p-6 text-white">
                    {effectiveHeroPreviewImage && (
                      <img
                        src={effectiveHeroPreviewImage.url}
                        alt={effectiveHeroPreviewImage.alt || 'Hero Preview'}
                        className="absolute inset-0 h-full w-full object-cover opacity-75"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#092b28]/90 via-[#092b28]/45 to-transparent" />
                    <div className="relative z-10 max-w-md space-y-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#e5d8bb]">
                        {heroContent.eyebrow}
                      </p>
                      <h3 className="font-display text-3xl leading-[0.9] tracking-tight text-white">
                        {heroContent.headline}
                      </h3>
                      <p className="text-xs leading-5 text-white/80 line-clamp-3">
                        {heroContent.subheadline}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="rounded-full bg-[#FBF6EF] px-3.5 py-1.5 text-[11px] font-bold text-[#123a36]">
                          {heroContent.primaryCtaLabel}
                        </span>
                        <span className="rounded-full border border-white/40 px-3.5 py-1.5 text-[11px] font-bold text-white">
                          {heroContent.secondaryCtaLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: About Us */}
            {activeTab === 'about' && (
              <AboutUsEditor
                aboutState={aboutState}
                draft={aboutDraft}
                onChange={setAboutDraft}
                mediaLibrary={mediaLibrary}
                onMediaUploaded={(media) => {
                  setMediaLibrary((prev) => [media, ...prev]);
                  refreshStats();
                }}
                isSaving={isSaving}
                onSaveDraft={() => handlePersistAbout('draft')}
                onPublish={() => handlePersistAbout('publish')}
                onDiscardDraft={() => handlePersistAbout('discard')}
              />
            )}

            {/* Tab 3: Testimonials */}
            {activeTab === 'testimonials' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E2D8] pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#29271F] font-display">
                      Customer Testimonials ({publishedVisibleTestimonialsCount} Live on Website)
                    </h3>
                    <p className="text-xs text-[#746B60] mt-0.5">
                      Only <strong>Published</strong> testimonials with <strong>Show on Website</strong> enabled appear publicly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddTestimonial}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Testimonial</span>
                  </button>
                </div>

                {testimonials.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[#29271F]">
                      No customer testimonials added yet.
                    </p>
                    <p className="text-xs text-[#746B60] max-w-md mx-auto">
                      Add verified traveler reviews here. You can keep reviews as Draft, publish them, and independently control website visibility.
                    </p>
                    <button
                      type="button"
                      onClick={openAddTestimonial}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3.5 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add First Testimonial</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {testimonials.map((t, idx) => (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-3"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            {t.image?.url ? (
                              <img
                                src={t.image.url}
                                alt={t.image.alt || t.name}
                                className="h-11 w-11 rounded-full object-cover border border-[#DDD6CB] shrink-0"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EFE8DB] text-xs font-bold text-[#915C27] border border-[#DDD6CB]">
                                {t.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold text-[#746B60] uppercase tracking-wider">
                                  #{idx + 1}
                                </span>
                                <h4 className="font-bold text-[#29271F] text-sm">{t.name}</h4>
                                <span className="text-[#C7933E] text-xs">
                                  {'★'.repeat(t.rating)}
                                  <span className="text-[#DDD6CB]">{'★'.repeat(5 - t.rating)}</span>
                                </span>
                              </div>
                              {(t.trip || t.location) && (
                                <p className="text-[11px] text-[#915C27] font-semibold mt-0.5">
                                  {[t.trip, t.location].filter(Boolean).join(' • ')}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleToggleTestimonialPublished(t.id)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                t.published
                                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
                                  : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60] hover:bg-[#F2EEE7]'
                              }`}
                            >
                              <Globe className="h-3 w-3" />
                              <span>{t.published ? 'Published' : 'Draft (Unpublished)'}</span>
                            </button>

                            <VisibilityToggle
                              visible={t.visible}
                              onChange={(next) => handleToggleTestimonialVisible(t.id, next)}
                              ariaLabel={`Toggle website visibility for ${t.name}`}
                            />

                            <div className="flex items-center gap-1 border-l border-[#DDD6CB] pl-2">
                              <button
                                type="button"
                                disabled={idx === 0 || isSaving}
                                onClick={() => handleMoveTestimonial(idx, -1)}
                                title="Move Up"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-40"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === testimonials.length - 1 || isSaving}
                                onClick={() => handleMoveTestimonial(idx, 1)}
                                title="Move Down"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-40"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => openEditTestimonial(t)}
                                title="Edit Testimonial"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => setDeleteTestimonialTarget(t)}
                                title="Delete Testimonial"
                                className="rounded-lg border border-[#E5B8B0] bg-[#FCF0ED] p-1 text-[#A33E32] hover:bg-[#F7DDD8]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#514A41] italic leading-relaxed">
                          &ldquo;{t.content}&rdquo;
                        </p>

                        <div className="text-[10px] font-medium text-[#746B60]">
                          Public status:{' '}
                          {t.published && t.visible ? (
                            <span className="text-[#505C28] font-semibold">
                              Visible on public homepage
                            </span>
                          ) : t.published && !t.visible ? (
                            <span className="text-[#82520F] font-semibold">
                              Published but hidden from public website
                            </span>
                          ) : (
                            <span className="text-[#746B60] font-semibold">
                              Draft — hidden until published
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: FAQ Section */}
            {activeTab === 'faq' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E2D8] pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#29271F] font-display">
                      Frequently Asked Questions ({publishedFaqsCount} Published)
                    </h3>
                    <p className="text-xs text-[#746B60] mt-0.5">
                      Only <strong>Published</strong> FAQs are shown on the public website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddFaq}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add FAQ</span>
                  </button>
                </div>

                {faqs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DDD6CB] bg-[#FAF8F4] p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[#29271F]">No FAQs added yet.</p>
                    <p className="text-xs text-[#746B60]">
                      Create helpful traveller questions and publish them when ready.
                    </p>
                    <button
                      type="button"
                      onClick={openAddFaq}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#915C27] bg-[#FBF6EF] px-3.5 py-2 text-xs font-semibold text-[#915C27] hover:bg-[#F4E7D5]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add First FAQ</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {faqs.map((faq, idx) => (
                      <div
                        key={faq.id}
                        className="rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] p-4 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <h4 className="font-bold text-[#29271F] text-xs flex items-start gap-2">
                            <span className="text-[#915C27] font-extrabold shrink-0">
                              Q{idx + 1}:
                            </span>
                            <span>{faq.question}</span>
                          </h4>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleToggleFaqPublished(faq.id)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                faq.published
                                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28] hover:bg-[#EAF0D8]'
                                  : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60] hover:bg-[#F2EEE7]'
                              }`}
                            >
                              <Globe className="h-3 w-3" />
                              <span>{faq.published ? 'Published' : 'Draft (Unpublished)'}</span>
                            </button>

                            <div className="flex items-center gap-1 border-l border-[#DDD6CB] pl-2">
                              <button
                                type="button"
                                disabled={idx === 0 || isSaving}
                                onClick={() => handleMoveFaq(idx, -1)}
                                title="Move Up"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-40"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === faqs.length - 1 || isSaving}
                                onClick={() => handleMoveFaq(idx, 1)}
                                title="Move Down"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7] disabled:opacity-40"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => openEditFaq(faq)}
                                title="Edit FAQ"
                                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1 text-[#514A41] hover:bg-[#F2EEE7]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => setDeleteFaqTarget(faq)}
                                title="Delete FAQ"
                                className="rounded-lg border border-[#E5B8B0] bg-[#FCF0ED] p-1 text-[#A33E32] hover:bg-[#F7DDD8]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#514A41] leading-relaxed pl-6 whitespace-pre-line">
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Testimonial Drawer */}
      <Drawer
        isOpen={testimonialDrawerOpen}
        onClose={() => setTestimonialDrawerOpen(false)}
        title={testimonialDraft.id ? 'Edit Testimonial' : 'Add Testimonial'}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveTestimonialDrawer} className="space-y-4">
          {testimonialFormError && (
            <div className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-3.5 py-2.5 text-xs text-[#A33E32]">
              {testimonialFormError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={testimonialDraft.name}
              onChange={(e) =>
                setTestimonialDraft({ ...testimonialDraft, name: e.target.value })
              }
              placeholder="e.g. Vikram & Radhika S."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Customer Location
              </label>
              <input
                type="text"
                value={testimonialDraft.location}
                onChange={(e) =>
                  setTestimonialDraft({ ...testimonialDraft, location: e.target.value })
                }
                placeholder="e.g. Bangalore"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Trip / Package
              </label>
              <input
                type="text"
                value={testimonialDraft.trip}
                onChange={(e) =>
                  setTestimonialDraft({ ...testimonialDraft, trip: e.target.value })
                }
                placeholder="e.g. Kerala Backwater Escape"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Rating
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setTestimonialDraft({ ...testimonialDraft, rating: star })}
                  className={`rounded-lg border px-2.5 py-1 text-sm transition-colors ${
                    star <= testimonialDraft.rating
                      ? 'border-[#E8CDA9] bg-[#FBF6EF] text-[#C7933E]'
                      : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#C9C1B4]'
                  }`}
                >
                  ★
                </button>
              ))}
              <span className="ml-2 text-xs text-[#746B60]">{testimonialDraft.rating} / 5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Testimonial / Review Content *
            </label>
            <textarea
              required
              rows={4}
              value={testimonialDraft.content}
              onChange={(e) =>
                setTestimonialDraft({ ...testimonialDraft, content: e.target.value })
              }
              placeholder="Write the verified customer testimonial..."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] leading-relaxed"
            />
          </div>

          {/* Customer Image */}
          <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#514A41]">
                Customer Photo (Optional)
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={testimonialUploadRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleTestimonialImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => setTestimonialMediaPickerOpen((open) => !open)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#8E8476] bg-[#FFFDFC] px-2.5 py-1 text-[11px] font-semibold text-[#29271F]"
                >
                  <ImageIcon className="h-3 w-3 text-[#915C27]" />
                  <span>Media Library</span>
                </button>
                <button
                  type="button"
                  disabled={testimonialImageUploading}
                  onClick={() => testimonialUploadRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#915C27] bg-[#FBF6EF] px-2.5 py-1 text-[11px] font-semibold text-[#915C27]"
                >
                  <Upload className="h-3 w-3" />
                  <span>{testimonialImageUploading ? 'Uploading...' : 'Upload'}</span>
                </button>
              </div>
            </div>

            {testimonialDraft.image?.url && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={testimonialDraft.image.url}
                    alt={testimonialDraft.image.alt || testimonialDraft.name}
                    className="h-10 w-10 rounded-full object-cover border border-[#DDD6CB]"
                  />
                  <span className="truncate text-xs text-[#514A41]">
                    {testimonialDraft.image.filename}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialDraft({ ...testimonialDraft, imageId: null, image: null })
                  }
                  className="text-xs text-[#A33E32] hover:underline shrink-0"
                >
                  Remove
                </button>
              </div>
            )}

            {testimonialMediaPickerOpen && (
              <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-2">
                {mediaLibrary.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setTestimonialDraft({
                        ...testimonialDraft,
                        imageId: m.id,
                        image: m,
                      });
                      setTestimonialMediaPickerOpen(false);
                    }}
                    className="overflow-hidden rounded border border-[#DDD6CB] hover:border-[#915C27]"
                  >
                    <img src={m.url} alt={m.alt || m.filename} className="h-14 w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Publication & Website Visibility */}
          <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#29271F]">Publication Status</span>
                <p className="text-[11px] text-[#746B60]">
                  Drafts are saved in Admin only and never shown publicly.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setTestimonialDraft({
                    ...testimonialDraft,
                    published: !testimonialDraft.published,
                  })
                }
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  testimonialDraft.published
                    ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
                    : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60]'
                }`}
              >
                {testimonialDraft.published ? 'Published' : 'Draft'}
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-[#E8E2D8] pt-3">
              <div>
                <span className="text-xs font-bold text-[#29271F]">Website Visibility</span>
                <p className="text-[11px] text-[#746B60]">
                  Hide a published testimonial without unpublishing or deleting it.
                </p>
              </div>
              <VisibilityToggle
                visible={testimonialDraft.visible}
                onChange={(next) => setTestimonialDraft({ ...testimonialDraft, visible: next })}
                size="sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setTestimonialDrawerOpen(false)}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Testimonial'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* Add / Edit FAQ Drawer */}
      <Drawer
        isOpen={faqDrawerOpen}
        onClose={() => setFaqDrawerOpen(false)}
        title={faqDraft.id ? 'Edit FAQ' : 'Add FAQ'}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveFaqDrawer} className="space-y-4">
          {faqFormError && (
            <div className="rounded-xl border border-[#E5B8B0] bg-[#FCF0ED] px-3.5 py-2.5 text-xs text-[#A33E32]">
              {faqFormError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Question *
            </label>
            <input
              type="text"
              required
              value={faqDraft.question}
              onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })}
              placeholder="e.g. How early should I book an international holiday?"
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
              Answer *
            </label>
            <textarea
              required
              rows={5}
              value={faqDraft.answer}
              onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })}
              placeholder="Write a clear, helpful answer..."
              className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] p-2.5 text-xs text-[#29271F] leading-relaxed"
            />
          </div>

          <div className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] p-3.5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#29271F]">Publication Status</span>
              <p className="text-[11px] text-[#746B60]">
                Only published FAQs are displayed on the public website.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFaqDraft({ ...faqDraft, published: !faqDraft.published })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                faqDraft.published
                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#505C28]'
                  : 'border-[#DDD6CB] bg-[#FFFDFC] text-[#746B60]'
              }`}
            >
              {faqDraft.published ? 'Published' : 'Draft'}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setFaqDrawerOpen(false)}
              className="rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save FAQ'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* Delete Testimonial Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTestimonialTarget)}
        onClose={() => setDeleteTestimonialTarget(null)}
        onConfirm={handleConfirmDeleteTestimonial}
        title="Delete Testimonial"
        message={
          deleteTestimonialTarget
            ? `Are you sure you want to permanently delete the testimonial from "${deleteTestimonialTarget.name}"?`
            : ''
        }
        confirmLabel="Delete Testimonial"
        variant="danger"
        isSubmitting={isSaving}
      />

      {/* Delete FAQ Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteFaqTarget)}
        onClose={() => setDeleteFaqTarget(null)}
        onConfirm={handleConfirmDeleteFaq}
        title="Delete FAQ"
        message={
          deleteFaqTarget
            ? `Are you sure you want to permanently delete "${deleteFaqTarget.question}"?`
            : ''
        }
        confirmLabel="Delete FAQ"
        variant="danger"
        isSubmitting={isSaving}
      />
    </div>
  );
};
