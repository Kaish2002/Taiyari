'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  LayoutTemplate, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  CheckCircle2, 
  X, 
  Eye, 
  ArrowUp, 
  ArrowDown, 
  ExternalLink, 
  Play, 
  AlertCircle, 
  Clock, 
  Calendar,
  Sparkles,
  Layers,
  Video,
  Monitor,
  Smartphone,
  ChevronRight,
  ShieldCheck,
  Image as ImageIcon
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { HomeHeroSlide, HeroSlideType, HeroSlideStatus } from '@/lib/types';
import { logAdminActivity } from '@/lib/admin/rbac';
import { AdminMediaLibraryClient } from './AdminMediaLibraryClient';

const SLIDE_TYPES: { id: HeroSlideType; label: string; icon: any }[] = [
  { id: 'mock_test', label: 'CBT Mock Test', icon: Clock },
  { id: 'youtube', label: 'YouTube Video Promo', icon: Video },
  { id: 'live_promo', label: 'Live Session / Masterclass', icon: Sparkles },
  { id: 'custom', label: 'Custom Feature Slide', icon: LayoutTemplate },
  { id: 'banner', label: 'Promotional Banner', icon: Layers },
];

const GRADIENT_PRESETS = [
  { label: 'Deep Indigo (Standard)', value: 'from-brand-950 via-slate-900 to-slate-900' },
  { label: 'Ruby Red (YouTube Accent)', value: 'from-rose-950 via-slate-900 to-slate-900' },
  { label: 'Amber Gold (Live Event)', value: 'from-amber-950 via-slate-900 to-slate-900' },
  { label: 'Emerald Cyan (New Features)', value: 'from-emerald-950 via-slate-900 to-slate-900' },
  { label: 'Midnight Purple', value: 'from-purple-950 via-slate-900 to-slate-900' },
];

export function AdminHeroManagerClient() {
  const [slides, setSlides] = useState<HomeHeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HomeHeroSlide | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewSlide, setPreviewSlide] = useState<HomeHeroSlide | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [mediaTargetField, setMediaTargetField] = useState<'imageUrl' | 'mobileImageUrl'>('imageUrl');

  // Form Fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [slideType, setSlideType] = useState<HeroSlideType>('custom');
  const [badgeText, setBadgeText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [mobileImageUrl, setMobileImageUrl] = useState('');
  const [bgGradient, setBgGradient] = useState('from-brand-950 via-slate-900 to-slate-900');
  const [ctaPrimaryLabel, setCtaPrimaryLabel] = useState('');
  const [ctaPrimaryUrl, setCtaPrimaryUrl] = useState('');
  const [ctaPrimaryTarget, setCtaPrimaryTarget] = useState<'_self' | '_blank'>('_self');
  const [ctaSecondaryLabel, setCtaSecondaryLabel] = useState('');
  const [ctaSecondaryUrl, setCtaSecondaryUrl] = useState('');
  const [ctaSecondaryTarget, setCtaSecondaryTarget] = useState<'_self' | '_blank'>('_self');
  const [videoUrl, setVideoUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [status, setStatus] = useState<HeroSlideStatus>('published');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [extraDataJson, setExtraDataJson] = useState('{}');

  useEffect(() => {
    loadSlides();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const triggerRevalidate = () => {
    fetch('/api/revalidate?path=/', { method: 'POST' }).catch(() => {});
  };

  const loadSlides = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('home_hero_slides')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSlides(data || []);
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to fetch hero slides', true);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingSlide(null);
    setTitle('');
    setSubtitle('');
    setDescription('');
    setSlideType('custom');
    setBadgeText('FEATURED');
    setImageUrl('');
    setMobileImageUrl('');
    setBgGradient('from-brand-950 via-slate-900 to-slate-900');
    setCtaPrimaryLabel('Explore Now →');
    setCtaPrimaryUrl('/exams');
    setCtaPrimaryTarget('_self');
    setCtaSecondaryLabel('Learn More');
    setCtaSecondaryUrl('/about');
    setCtaSecondaryTarget('_self');
    setVideoUrl('');
    setDisplayOrder(slides.length + 1);
    setStatus('published');
    setStartTime('');
    setEndTime('');
    setExtraDataJson('{}');
    setIsModalOpen(true);
  };

  const openEditModal = (slide: HomeHeroSlide) => {
    setEditingSlide(slide);
    setTitle(slide.title);
    setSubtitle(slide.subtitle || '');
    setDescription(slide.description || '');
    setSlideType(slide.slide_type);
    setBadgeText(slide.badge_text || '');
    setImageUrl(slide.image_url || '');
    setMobileImageUrl(slide.mobile_image_url || '');
    setBgGradient(slide.bg_gradient || 'from-brand-950 via-slate-900 to-slate-900');
    setCtaPrimaryLabel(slide.cta_primary_label || '');
    setCtaPrimaryUrl(slide.cta_primary_url || '');
    setCtaPrimaryTarget(slide.cta_primary_target || '_self');
    setCtaSecondaryLabel(slide.cta_secondary_label || '');
    setCtaSecondaryUrl(slide.cta_secondary_url || '');
    setCtaSecondaryTarget(slide.cta_secondary_target || '_self');
    setVideoUrl(slide.video_url || '');
    setDisplayOrder(slide.display_order);
    setStatus(slide.status);
    setStartTime(slide.start_time ? slide.start_time.substring(0, 16) : '');
    setEndTime(slide.end_time ? slide.end_time.substring(0, 16) : '');
    setExtraDataJson(JSON.stringify(slide.extra_data || {}, null, 2));
    setIsModalOpen(true);
  };

  const handleDuplicate = async (slide: HomeHeroSlide) => {
    try {
      const newOrder = slides.length + 1;
      const payload = {
        title: `Copy of ${slide.title}`,
        subtitle: slide.subtitle,
        description: slide.description,
        slide_type: slide.slide_type,
        badge_text: slide.badge_text,
        image_url: slide.image_url,
        mobile_image_url: slide.mobile_image_url,
        bg_gradient: slide.bg_gradient,
        cta_primary_label: slide.cta_primary_label,
        cta_primary_url: slide.cta_primary_url,
        cta_primary_target: slide.cta_primary_target,
        cta_secondary_label: slide.cta_secondary_label,
        cta_secondary_url: slide.cta_secondary_url,
        cta_secondary_target: slide.cta_secondary_target,
        video_url: slide.video_url,
        extra_data: slide.extra_data,
        display_order: newOrder,
        status: 'draft' as HeroSlideStatus,
      };

      const { data, error } = await supabase
        .from('home_hero_slides')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      await logAdminActivity('hero.duplicate', 'home_hero_slides', data.id, { originalTitle: slide.title });
      triggerRevalidate();
      showNotification(`Duplicated "${slide.title}" as draft.`);
      loadSlides();
    } catch (err: any) {
      showNotification(err.message || 'Failed to duplicate slide', true);
    }
  };

  const handleToggleStatus = async (slide: HomeHeroSlide) => {
    const newStatus: HeroSlideStatus = slide.status === 'published' ? 'draft' : 'published';
    try {
      const { error } = await supabase
        .from('home_hero_slides')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', slide.id);

      if (error) throw error;

      await logAdminActivity(`hero.${newStatus}`, 'home_hero_slides', slide.id, { title: slide.title });
      triggerRevalidate();
      setSlides((prev) => prev.map((s) => s.id === slide.id ? { ...s, status: newStatus } : s));
      showNotification(`Slide is now ${newStatus}.`);
    } catch (err: any) {
      showNotification(err.message || 'Failed to toggle status', true);
    }
  };

  const handleDelete = async (id: string, slideTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${slideTitle}"?`)) return;
    try {
      const { error } = await supabase.from('home_hero_slides').delete().eq('id', id);
      if (error) throw error;

      await logAdminActivity('hero.deleted', 'home_hero_slides', id, { title: slideTitle });
      triggerRevalidate();
      showNotification('Slide deleted successfully.');
      setSlides((prev) => prev.filter((s) => s.id !== id));
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete slide', true);
    }
  };

  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === slides.length - 1)
    ) {
      return;
    }

    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...slides];
    const temp = reordered[index];
    reordered[index] = reordered[targetIdx];
    reordered[targetIdx] = temp;

    // Re-assign display_order sequentially
    const updates = reordered.map((item, idx) => ({
      id: item.id,
      display_order: idx + 1,
    }));

    setSlides(reordered.map((item, idx) => ({ ...item, display_order: idx + 1 })));

    try {
      for (const u of updates) {
        await supabase
          .from('home_hero_slides')
          .update({ display_order: u.display_order, updated_at: new Date().toISOString() })
          .eq('id', u.id);
      }
      await logAdminActivity('hero.reordered', 'home_hero_slides', undefined, { count: updates.length });
      triggerRevalidate();
    } catch (err) {
      console.error('Failed to save order to database:', err);
      showNotification('Failed to persist order in database', true);
    }
  };

  const isValidUrl = (url: string): boolean => {
    if (!url) return true;
    const trimmed = url.trim();
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return true;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showNotification('Please enter a title for the hero slide', true);
      return;
    }

    if (ctaPrimaryUrl && !isValidUrl(ctaPrimaryUrl)) {
      showNotification('Primary CTA URL must be a valid internal path (e.g. /mock-tests) or full https:// URL', true);
      return;
    }

    if (ctaSecondaryUrl && !isValidUrl(ctaSecondaryUrl)) {
      showNotification('Secondary CTA URL must be a valid internal path (e.g. /pyqs) or full https:// URL', true);
      return;
    }

    if (videoUrl && !isValidUrl(videoUrl)) {
      showNotification('Video URL must be a valid http:// or https:// URL', true);
      return;
    }

    setSaving(true);
    try {
      let parsedExtra = {};
      try {
        parsedExtra = JSON.parse(extraDataJson);
      } catch (e) {
        throw new Error('Extra Data must be valid JSON');
      }

      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        description: description.trim() || null,
        slide_type: slideType,
        badge_text: badgeText.trim() || null,
        image_url: imageUrl.trim() || null,
        mobile_image_url: mobileImageUrl.trim() || null,
        bg_gradient: bgGradient,
        cta_primary_label: ctaPrimaryLabel.trim() || null,
        cta_primary_url: ctaPrimaryUrl.trim() || null,
        cta_primary_target: ctaPrimaryTarget,
        cta_secondary_label: ctaSecondaryLabel.trim() || null,
        cta_secondary_url: ctaSecondaryUrl.trim() || null,
        cta_secondary_target: ctaSecondaryTarget,
        video_url: videoUrl.trim() || null,
        extra_data: parsedExtra,
        display_order: Number(displayOrder) || 1,
        status,
        start_time: startTime ? new Date(startTime).toISOString() : null,
        end_time: endTime ? new Date(endTime).toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      if (editingSlide) {
        const { error } = await supabase
          .from('home_hero_slides')
          .update(payload)
          .eq('id', editingSlide.id);
        if (error) throw error;

        await logAdminActivity('hero.updated', 'home_hero_slides', editingSlide.id, { title });
        showNotification('Hero slide updated successfully!');
      } else {
        const { data, error } = await supabase
          .from('home_hero_slides')
          .insert([payload])
          .select()
          .single();
        if (error) throw error;

        await logAdminActivity('hero.created', 'home_hero_slides', data.id, { title });
        showNotification('New hero slide created successfully!');
      }

      triggerRevalidate();
      setIsModalOpen(false);
      loadSlides();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save slide', true);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPreview = (slide: HomeHeroSlide) => {
    setPreviewSlide(slide);
    setIsPreviewModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-in fade-in duration-150 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.error ? <AlertCircle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <LayoutTemplate className="w-6 h-6 text-brand-600" />
            <span>Home Page Hero Section CMS</span>
          </h1>
          <p className="text-xs text-slate-500">
            Create, reorder, preview, and publish dynamic slides on the public TaiyariBook home page hero carousel.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-2xs"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>View Real Home Page</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>

          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Hero Slide</span>
          </button>
        </div>
      </div>

      {/* Slide Cards List */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">Loading hero slides...</div>
      ) : slides.length > 0 ? (
        <div className="space-y-3">
          {slides.map((slide, index) => {
            const isPublished = slide.status === 'published';
            return (
              <div
                key={slide.id}
                className={`p-5 rounded-2xl border transition-all ${
                  isPublished
                    ? 'bg-white border-slate-200 shadow-xs hover:border-brand-200'
                    : 'bg-slate-50 border-dashed border-slate-300 opacity-80'
                } flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
              >
                {/* Left: Reorder & Status & Info */}
                <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
                  {/* Order Controls */}
                  <div className="flex flex-col items-center justify-center space-y-1 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shrink-0">
                    <button
                      onClick={() => handleReorder(index, 'up')}
                      disabled={index === 0}
                      className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                      title="Move slide up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-black text-slate-700">{slide.display_order}</span>
                    <button
                      onClick={() => handleReorder(index, 'down')}
                      disabled={index === slides.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                      title="Move slide down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Details */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                        isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {slide.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        {slide.slide_type.replace('_', ' ')}
                      </span>
                      {slide.badge_text && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600">
                          Badge: {slide.badge_text}
                        </span>
                      )}
                      {slide.start_time && new Date(slide.start_time).toISOString() > new Date().toISOString() && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          Scheduled: Starts {new Date(slide.start_time).toLocaleDateString()}
                        </span>
                      )}
                      {slide.end_time && new Date(slide.end_time).toISOString() < new Date().toISOString() && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                          Expired
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {slide.title}
                    </h3>
                    {slide.subtitle && (
                      <p className="text-xs text-slate-500 line-clamp-1">{slide.subtitle}</p>
                    )}
                    {slide.cta_primary_label && (
                      <div className="text-[11px] text-brand-600 font-medium">
                        CTA: {slide.cta_primary_label} → {slide.cta_primary_url}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center space-x-2 self-end lg:self-center shrink-0">
                  <button
                    onClick={() => handleOpenPreview(slide)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1"
                    title="Live Preview"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>Preview</span>
                  </button>

                  <button
                    onClick={() => handleToggleStatus(slide)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      isPublished
                        ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {isPublished ? 'Unpublish' : 'Publish'}
                  </button>

                  <button
                    onClick={() => handleDuplicate(slide)}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    title="Duplicate Hero Slide"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => openEditModal(slide)}
                    className="p-2 rounded-xl text-slate-500 hover:text-brand-600 hover:bg-brand-50"
                    title="Edit Slide"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(slide.id, slide.title)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete Slide"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300 space-y-3">
          <LayoutTemplate className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No Hero Slides Configured</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            The public homepage is currently displaying hardcoded fallback slides. Create your first CMS hero slide to take full control.
          </p>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs"
          >
            + Create Hero Slide
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT / CREATE HERO SLIDE MODAL */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {editingSlide ? 'Edit Hero Slide' : 'Create New Hero Slide'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-4 text-xs font-semibold text-slate-700">
              {/* Slide Type & Status Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Slide Template Type</label>
                  <select
                    value={slideType}
                    onChange={(e) => setSlideType(e.target.value as HeroSlideType)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    {SLIDE_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Publishing Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as HeroSlideStatus)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              {/* Title & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 mb-1 font-bold">Headline / Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Ace Competitive Exams with Real CBT Engine"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Badge / Tag</label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. LIVE CBT PLATFORM"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              {/* Subtitle */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Subtitle / Accent</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Comprehensive All-India Mock Tests & Shift PYQs"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-700 mb-1 font-bold">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the primary value proposition..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              {/* Primary CTA */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Primary Call To Action (Button 1)</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Label</label>
                    <input
                      type="text"
                      value={ctaPrimaryLabel}
                      onChange={(e) => setCtaPrimaryLabel(e.target.value)}
                      placeholder="e.g. Explore Mock Tests →"
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">URL / Route</label>
                    <input
                      type="text"
                      value={ctaPrimaryUrl}
                      onChange={(e) => setCtaPrimaryUrl(e.target.value)}
                      placeholder="/mock-tests"
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Target</label>
                    <select
                      value={ctaPrimaryTarget}
                      onChange={(e) => setCtaPrimaryTarget(e.target.value as '_self' | '_blank')}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="_self">Same Tab (_self)</option>
                      <option value="_blank">New Tab (_blank)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Secondary CTA */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Secondary Call To Action (Button 2)</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Label</label>
                    <input
                      type="text"
                      value={ctaSecondaryLabel}
                      onChange={(e) => setCtaSecondaryLabel(e.target.value)}
                      placeholder="e.g. Browse PYQs"
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">URL / Route</label>
                    <input
                      type="text"
                      value={ctaSecondaryUrl}
                      onChange={(e) => setCtaSecondaryUrl(e.target.value)}
                      placeholder="/pyqs"
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Target</label>
                    <select
                      value={ctaSecondaryTarget}
                      onChange={(e) => setCtaSecondaryTarget(e.target.value as '_self' | '_blank')}
                      className="w-full p-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="_self">Same Tab (_self)</option>
                      <option value="_blank">New Tab (_blank)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Gradient & Video URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Ambient Gradient Style</label>
                  <select
                    value={bgGradient}
                    onChange={(e) => setBgGradient(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    {GRADIENT_PRESETS.map((g) => (
                      <option key={g.value} value={g.value}>{g.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Video Link (YouTube / MP4)</label>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              {/* Hero Media & Image Assets */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <ImageIcon className="w-4 h-4 text-brand-600" />
                    <span>Slide Images & Media Assets</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Paste URL or pick from library</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Desktop Image */}
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1 font-bold">Desktop Image URL</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://... or /image.png"
                        className="flex-1 p-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMediaTargetField('imageUrl');
                          setIsMediaPickerOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-[10px] flex items-center space-x-1 shadow-2xs whitespace-nowrap"
                        title="Open Media Library"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Library</span>
                      </button>
                    </div>
                  </div>

                  {/* Mobile Image */}
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1 font-bold">Mobile Image URL (Optional)</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={mobileImageUrl}
                        onChange={(e) => setMobileImageUrl(e.target.value)}
                        placeholder="https://... (optimized for mobile)"
                        className="flex-1 p-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMediaTargetField('mobileImageUrl');
                          setIsMediaPickerOpen(true);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] flex items-center space-x-1 shadow-2xs whitespace-nowrap"
                        title="Open Media Library"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Library</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thumbnail Preview if Image URL exists */}
                {imageUrl && (
                  <div className="flex items-center space-x-3 p-2 bg-white rounded-xl border border-slate-200">
                    <img src={imageUrl} alt="Desktop Preview" className="w-16 h-10 object-cover rounded-lg border border-slate-200" />
                    <div className="text-[11px] text-slate-500 truncate flex-1 font-mono">{imageUrl}</div>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Display Order & Scheduling */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Display Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10))}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold">Start Time (Optional)</label>
                    {startTime && (
                      <button
                        type="button"
                        onClick={() => setStartTime('')}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Clear (Show Now)
                      </button>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Leave empty to show immediately once published.</p>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold">End Time (Optional)</label>
                    {endTime && (
                      <button
                        type="button"
                        onClick={() => setEndTime('')}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        Clear (No End)
                      </button>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Leave empty to show indefinitely.</p>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20"
                >
                  {saving ? 'Saving...' : editingSlide ? 'Save Changes' : 'Create Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LIVE PREVIEW MODAL */}
      {/* ========================================================================= */}
      {isPreviewModalOpen && previewSlide && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-4xl w-full shadow-2xl space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Eye className="w-5 h-5 text-brand-400" />
                <h3 className="text-base font-black">Hero Slide Live Preview</h3>
              </div>

              {/* Viewport switcher */}
              <div className="flex items-center space-x-2 bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg ${previewDevice === 'desktop' ? 'bg-brand-600 text-white' : 'text-slate-400'}`}
                  title="Desktop View"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg ${previewDevice === 'mobile' ? 'bg-brand-600 text-white' : 'text-slate-400'}`}
                  title="Mobile View"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>

              <button onClick={() => setIsPreviewModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated Stage */}
            <div className="flex justify-center p-4 bg-slate-950 rounded-2xl border border-slate-800/80 overflow-hidden">
              <div
                className={`transition-all duration-300 ${
                  previewDevice === 'desktop' ? 'w-full' : 'max-w-sm'
                } bg-gradient-to-b ${previewSlide.bg_gradient || 'from-brand-950 via-slate-900 to-slate-900'} p-8 rounded-2xl border border-slate-800 shadow-xl space-y-4`}
              >
                {previewSlide.badge_text && (
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-brand-500/20 text-brand-300 border border-brand-500/30">
                    {previewSlide.badge_text}
                  </span>
                )}

                <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                  {previewSlide.title}
                </h1>

                {previewSlide.subtitle && (
                  <p className="text-sm font-semibold text-brand-300">{previewSlide.subtitle}</p>
                )}

                {previewSlide.description && (
                  <p className="text-xs text-slate-400 leading-relaxed">{previewSlide.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {previewSlide.cta_primary_label && (
                    <span className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md">
                      {previewSlide.cta_primary_label}
                    </span>
                  )}
                  {previewSlide.cta_secondary_label && (
                    <span className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/60 text-slate-300 font-bold text-xs">
                      {previewSlide.cta_secondary_label}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MEDIA LIBRARY PICKER MODAL */}
      {isMediaPickerOpen && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <AdminMediaLibraryClient
              isPickerMode={true}
              onSelectAsset={(url) => {
                if (mediaTargetField === 'imageUrl') {
                  setImageUrl(url);
                } else {
                  setMobileImageUrl(url);
                }
                setIsMediaPickerOpen(false);
              }}
              onClose={() => setIsMediaPickerOpen(false)}
            />
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminHeroManagerClient;
