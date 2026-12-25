'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { 
  Bell, 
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
  AlertCircle, 
  Clock, 
  Calendar,
  Sparkles,
  Sliders,
  ShieldCheck,
  ChevronRight,
  Monitor,
  Smartphone,
  RotateCcw,
  Save,
  Radio,
  Zap,
  Flame,
  Shield,
  Layers,
  Check,
  Megaphone
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { 
  LiveNotificationSettings, 
  NotificationItem, 
  NotificationBadgeConfig, 
  NotificationStripConfig 
} from '@/lib/types';
import { 
  DEFAULT_LIVE_NOTIFICATION_SETTINGS, 
  BADGE_ICONS, 
  COLOR_PRESETS, 
  BADGE_COLOR_PRESETS, 
  filterActiveNotifications, 
  getNotificationItemStatus,
  mergeNotificationSettings
} from '@/lib/cms/notifications';
import { fetchJobNotificationForms } from '@/lib/cms/jobForms';
import { AUTO_JOB_COUNT, getStripItems, showsLatestJobs, type JobNotificationForm } from '@/lib/utils/jobNotifications';
import { logAdminActivity } from '@/lib/admin/rbac';

export function AdminLiveNotificationsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);

  // Active Tab: 'content' | 'badge' | 'strip'
  const [activeTab, setActiveTab] = useState<'content' | 'badge' | 'strip'>('content');

  // Preview Device: 'desktop' | 'mobile'
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewHovered, setPreviewHovered] = useState(false);

  // Settings State
  const [settings, setSettings] = useState<LiveNotificationSettings>(DEFAULT_LIVE_NOTIFICATION_SETTINGS);
  // What the homepage uses now. Null until it has loaded.
  const savedSettings = useRef<LiveNotificationSettings | null>(null);
  const [jobForms, setJobForms] = useState<JobNotificationForm[]>([]);

  // Item Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  
  // Modal Form Fields
  const [itemText, setItemText] = useState('');
  const [itemUrl, setItemUrl] = useState('');
  const [itemIsExternal, setItemIsExternal] = useState(false);
  const [itemEnabled, setItemEnabled] = useState(true);
  const [itemImportant, setItemImportant] = useState(false);
  const [itemStartDate, setItemStartDate] = useState('');
  const [itemEndDate, setItemEndDate] = useState('');

  // Confirmation for Reset
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    loadSettings();
    fetchJobNotificationForms()
      .then(setJobForms)
      .catch((err) => showNotification(err.message || 'The latest jobs could not be loaded', true));
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('website_settings')
        .select('*')
        .eq('key', 'live_notifications')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      const loaded = mergeNotificationSettings(data?.value);
      savedSettings.current = loaded;
      setSettings(loaded);
    } catch (err: any) {
      console.error('Error loading live notification settings:', err);
      showNotification(err.message || 'Failed to load live notification settings', true);
    } finally {
      setLoading(false);
    }
  };

  /** Writes to the homepage. Returns whether it worked. */
  const publish = async (next: LiveNotificationSettings, message: string): Promise<boolean> => {
    // Without the saved copy, a save would overwrite it with defaults
    if (!savedSettings.current) {
      showNotification('The saved settings did not load. Refresh the page and try again.', true);
      return false;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from('website_settings')
        .upsert([{ key: 'live_notifications', value: next, updated_at: new Date().toISOString() }]);
      if (error) throw error;
      savedSettings.current = next;

      await logAdminActivity('live_notifications.updated', 'website_settings', 'live_notifications', {
        itemCount: next.items.length,
        latestJobs: showsLatestJobs(next),
        stripEnabled: next.strip.enabled,
        activeCount: filterActiveNotifications(next.items).length,
      });
      showNotification(message);
      return true;
    } catch (err: any) {
      console.error('Error saving settings:', err);
      showNotification(err.message || 'Failed to save. Nothing was changed on the homepage.', true);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => publish(settings, 'Saved. The homepage is updated.');

  /**
   * Item changes go live at once. Unsaved badge and styling edits stay on this page
   * until "Save Configuration", and the page keeps the old items if the save fails.
   */
  const publishItems = async (
    change: Partial<Pick<LiveNotificationSettings, 'items' | 'autoJobs'>>,
    message: string
  ): Promise<boolean> => {
    const ok = await publish({ ...(savedSettings.current ?? settings), items: settings.items, autoJobs: settings.autoJobs, ...change }, message);
    if (ok) setSettings((prev) => ({ ...prev, ...change }));
    return ok;
  };

  const handleResetToDefaults = () => {
    setSettings((prev) => ({ ...prev, strip: DEFAULT_LIVE_NOTIFICATION_SETTINGS.strip, badge: DEFAULT_LIVE_NOTIFICATION_SETTINGS.badge }));
    setShowResetConfirm(false);
    showNotification('Design reset. Click "Save Configuration" to publish it.', false);
  };

  // Strip config update helper
  const updateStripConfig = (updates: Partial<NotificationStripConfig>) => {
    setSettings((prev) => ({
      ...prev,
      strip: { ...prev.strip, ...updates },
    }));
  };

  // Badge config update helper
  const updateBadgeConfig = (updates: Partial<NotificationBadgeConfig>) => {
    setSettings((prev) => ({
      ...prev,
      badge: { ...prev.badge, ...updates },
    }));
  };

  // Item Modal Handlers
  const openCreateItemModal = () => {
    setEditingItemIndex(null);
    setItemText('');
    setItemUrl('/live-forms');
    setItemIsExternal(false);
    setItemEnabled(true);
    setItemImportant(false);
    setItemStartDate('');
    setItemEndDate('');
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (index: number) => {
    const item = settings.items[index];
    if (!item) return;

    setEditingItemIndex(index);
    setItemText(item.text);
    setItemUrl(item.url);
    setItemIsExternal(Boolean(item.isExternal));
    setItemEnabled(item.enabled);
    setItemImportant(Boolean(item.important));
    setItemStartDate(item.startDate ? item.startDate.substring(0, 16) : '');
    setItemEndDate(item.endDate ? item.endDate.substring(0, 16) : '');
    setIsItemModalOpen(true);
  };

  const handleSaveItemModal = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!itemText.trim()) {
      showNotification('Notification text cannot be empty', true);
      return;
    }
    if (!itemUrl.trim()) {
      showNotification('Destination URL cannot be empty', true);
      return;
    }

    const newItem: NotificationItem = {
      id: editingItemIndex !== null ? settings.items[editingItemIndex].id : `notif-${Date.now()}`,
      text: itemText.trim(),
      url: itemUrl.trim(),
      isExternal: itemIsExternal,
      enabled: itemEnabled,
      important: itemImportant,
      order: editingItemIndex !== null ? settings.items[editingItemIndex].order : settings.items.length + 1,
      startDate: itemStartDate ? new Date(itemStartDate).toISOString() : null,
      endDate: itemEndDate ? new Date(itemEndDate).toISOString() : null,
    };

    const items = editingItemIndex !== null
      ? settings.items.map((item, idx) => (idx === editingItemIndex ? newItem : item))
      : [...settings.items, newItem];
    // The form stays open with its text when the save fails
    if (await publishItems({ items }, editingItemIndex !== null ? 'Notification updated on the homepage.' : 'Notification added to the homepage.')) {
      setIsItemModalOpen(false);
    }
  };

  const handleDeleteItem = (index: number) => {
    const item = settings.items[index];
    if (!item) return;
    if (!window.confirm(`Delete notification "${item.text.slice(0, 40)}..."?`)) return;

    const items = settings.items.filter((_, idx) => idx !== index).map((it, idx) => ({ ...it, order: idx + 1 }));
    publishItems({ items }, 'Notification deleted from the homepage.');
  };

  const handleDuplicateItem = (index: number) => {
    const item = settings.items[index];
    if (!item) return;

    const copyItem: NotificationItem = {
      ...item,
      id: `notif-${Date.now()}`,
      text: `${item.text} (Copy)`,
      order: settings.items.length + 1,
    };

    publishItems({ items: [...settings.items, copyItem] }, 'Notification duplicated.');
  };

  const handleToggleItemEnabled = (index: number) => {
    const items = settings.items.map((it, idx) => (idx === index ? { ...it, enabled: !it.enabled } : it));
    publishItems({ items }, items[index].enabled ? 'Notification is showing on the homepage.' : 'Notification hidden from the homepage.');
  };

  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= settings.items.length) return;

    const items = [...settings.items];
    [items[index], items[targetIndex]] = [items[targetIndex], items[index]];
    publishItems({ items: items.map((it, idx) => ({ ...it, order: idx + 1 })) }, 'Order updated.');
  };

  // Active items for live preview
  const activeItemsForPreview = useMemo(() => {
    return getStripItems(settings, jobForms);
  }, [settings, jobForms]);
  const latestJobsOn = showsLatestJobs(settings);
  const activeJobs = activeItemsForPreview.filter((item) => item.id.startsWith('job-'));

  // Resolve Badge Icon Component
  const BadgeIconComponent = useMemo(() => {
    const found = BADGE_ICONS.find((i) => i.id === settings.badge.icon);
    return found ? found.icon : Zap;
  }, [settings.badge.icon]);

  // Border radius map
  const radiusClassMap = {
    none: 'rounded-none',
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  };

  // Height map
  const heightClassMap = {
    compact: 'py-1.5 min-h-[36px] text-xs',
    normal: 'py-2.5 min-h-[44px] text-xs sm:text-sm',
    spacious: 'py-3.5 min-h-[52px] text-sm',
  };

  // Animation duration map
  const speedSecondsMap = {
    slow: '45s',
    normal: '28s',
    fast: '16s',
  };

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-6">
        <div className="h-10 w-72 bg-slate-200 rounded-xl animate-pulse" />
        <div className="h-44 bg-slate-100 rounded-3xl animate-pulse" />
        <div className="h-96 bg-slate-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 transition-all animate-in fade-in slide-in-from-top-4 ${
            notification.error ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          {notification.error ? <AlertCircle className="w-5 h-5 text-rose-600" /> : <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          <span className="text-xs font-bold">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="p-1 hover:bg-black/5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-500 mb-1">
            <Link href="/admin" className="hover:text-brand-600 transition-colors">Admin Panel</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/admin/website/hero" className="hover:text-brand-600 transition-colors">Website & Home CMS</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-900 font-black">Live Notification Strip</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-brand-50 text-brand-600 border border-brand-200">
                <Bell className="w-6 h-6" />
              </span>
              <span>Live Notification Strip CMS</span>
            </h1>
            <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
              settings.strip.enabled ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-600 border border-slate-300'
            }`}>
              {settings.strip.enabled ? 'Active on Homepage' : 'Disabled'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Complete visual, content, and date scheduling controls for the breaking announcement ticker on the homepage.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Design</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/25 flex items-center space-x-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving to Supabase...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Configuration</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. INTERACTIVE LIVE PREVIEW SECTION                           */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-sm font-black tracking-wide uppercase text-slate-200">
              Interactive Live Preview (Simulated Homepage Strip)
            </h2>
            <span className="text-[11px] font-bold text-slate-400">
              ({activeItemsForPreview.length} active item{activeItemsForPreview.length !== 1 ? 's' : ''})
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                  previewDevice === 'desktop' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop (Wide)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1.5 transition-all ${
                  previewDevice === 'mobile' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile Frame</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Simulator View Container */}
        <div className="py-2 flex justify-center">
          <div
            className={`w-full transition-all duration-300 ${
              previewDevice === 'mobile' ? 'max-w-sm rounded-3xl p-3 bg-slate-950 border-2 border-slate-700 shadow-2xl' : 'max-w-full'
            }`}
          >
            {/* If strip is disabled or 0 active items */}
            {!settings.strip.enabled ? (
              <div className="p-4 rounded-xl bg-slate-800/80 border border-dashed border-slate-700 text-center space-y-1">
                <p className="text-xs font-bold text-amber-400">Strip is Disabled</p>
                <p className="text-[11px] text-slate-400">
                  The strip will gracefully collapse completely from the homepage without leaving any blank space.
                </p>
              </div>
            ) : activeItemsForPreview.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-800/80 border border-dashed border-slate-700 text-center space-y-1">
                <p className="text-xs font-bold text-rose-400">No Active Notifications Scheduled</p>
                <p className="text-[11px] text-slate-400">
                  There are no custom notifications to show and no latest jobs, so the strip stays hidden on the homepage.
                </p>
              </div>
            ) : (
              /* Simulated Strip Container */
              <div
                style={{
                  backgroundColor: settings.strip.bgColor,
                  borderColor: settings.strip.borderColor,
                  color: settings.strip.textColor,
                }}
                className={`w-full border px-3 sm:px-4 flex items-center justify-between gap-3 shadow-sm transition-all overflow-hidden ${
                  radiusClassMap[settings.strip.borderRadius]
                } ${heightClassMap[settings.strip.height]}`}
                onMouseEnter={() => setPreviewHovered(true)}
                onMouseLeave={() => setPreviewHovered(false)}
              >
                {/* Left: Badge */}
                {settings.badge.visible && (
                  <div
                    style={{
                      backgroundColor: settings.badge.bgColor,
                      color: settings.badge.textColor,
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-black text-[10px] sm:text-xs uppercase tracking-wider shadow-sm select-none"
                  >
                    {settings.badge.pulse && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    )}
                    {settings.badge.icon !== 'none' && (
                      <BadgeIconComponent className="w-3 h-3 shrink-0" />
                    )}
                    <span>{settings.badge.text || 'LIVE'}</span>
                  </div>
                )}

                {/* Center: Live Notification Ticker / Items */}
                <div className="flex-1 overflow-hidden relative">
                  <div
                    className={`flex items-center gap-6 whitespace-nowrap ${
                      settings.strip.pauseOnHover && previewHovered ? '[animation-play-state:paused]' : ''
                    }`}
                    style={{
                      display: 'inline-flex',
                      animation: `ticker ${speedSecondsMap[settings.strip.animationSpeed]} linear infinite ${
                        settings.strip.animationDirection === 'right' ? 'reverse' : 'normal'
                      }`,
                    }}
                  >
                    {/* Double loop for smooth infinite marquee effect */}
                    {[...activeItemsForPreview, ...activeItemsForPreview].map((item, idx) => (
                      <div key={`${item.id}-${idx}`} className="inline-flex items-center gap-2 font-medium">
                        {item.important && (
                          <span
                            style={{ backgroundColor: `${settings.strip.accentColor}25`, color: settings.strip.accentColor }}
                            className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border border-current"
                          >
                            IMPORTANT
                          </span>
                        )}
                        <span className="hover:underline cursor-pointer">
                          {item.text}
                        </span>
                        {item.isExternal ? (
                          <ExternalLink className="w-3 h-3 opacity-60 inline" />
                        ) : null}
                        <span className="opacity-30 mx-2 text-xs">•</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: View All Button */}
                {settings.strip.showViewAll && (
                  <div className="shrink-0 flex items-center">
                    <span
                      style={{ color: settings.strip.accentColor }}
                      className="font-bold text-[11px] sm:text-xs inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>{settings.strip.viewAllLabel || 'View All'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Live CSS Keyframe for Marquee */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes ticker {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
        ` }} />
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. TAB CONTROLS                                               */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`py-3 px-5 font-bold text-xs sm:text-sm border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'content'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notification Items ({settings.items.length + activeJobs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('badge')}
          className={`py-3 px-5 font-bold text-xs sm:text-sm border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'badge'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Badge Customization</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('strip')}
          className={`py-3 px-5 font-bold text-xs sm:text-sm border-b-2 flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'strip'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Strip Styling & Animation</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 1: CONTENT ITEMS                                          */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <section aria-labelledby="latest-jobs-heading" className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 id="latest-jobs-heading" className="text-sm font-bold text-slate-900">Latest {AUTO_JOB_COUNT} jobs</h3>
                <p className="text-xs text-slate-500">
                  Filled from Live forms. A new form shows here when you publish it, and a closed one drops out.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={latestJobsOn}
                aria-labelledby="latest-jobs-heading"
                disabled={saving}
                onClick={() => publishItems({ autoJobs: !latestJobsOn }, latestJobsOn ? 'Latest jobs hidden from the homepage.' : 'Latest jobs are showing on the homepage.')}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${latestJobsOn ? 'bg-emerald-600' : 'bg-slate-300'}`}
              >
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${latestJobsOn ? 'translate-x-5' : ''}`} />
              </button>
            </div>
            {latestJobsOn && (activeJobs.length > 0 ? (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {activeJobs.map((job) => (
                  <li key={job.id} className="pt-2.5 pb-2.5 last:pb-0">
                    <Link href={job.url} target="_blank" className="text-xs sm:text-sm font-semibold text-slate-800 hover:text-brand-700 hover:underline">
                      {job.text}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">No live form is open or upcoming right now.</p>
            ))}
          </section>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Custom notifications</h3>
              <p className="text-xs text-slate-500">
                These show before the latest jobs. Every change here goes live at once.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateItemModal}
              className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Notification</span>
            </button>
          </div>

          {settings.items.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-3xl space-y-3">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No custom notifications</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add one for anything that is not a live form, such as a result or a new mock test.
              </p>
              <button
                type="button"
                onClick={openCreateItemModal}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold shadow-sm"
              >
                + Add notification
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {settings.items.map((item, idx) => {
                const statusMeta = getNotificationItemStatus(item);
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      item.enabled ? 'bg-white border-slate-200 shadow-2xs hover:border-brand-300' : 'bg-slate-50/80 border-slate-200 opacity-60'
                    }`}
                  >
                    {/* Left: Reordering & Text */}
                    <div className="flex items-start sm:items-center space-x-3 flex-1">
                      {/* Reorder Buttons */}
                      <div className="flex flex-col space-y-1">
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, 'up')}
                          disabled={saving || idx === 0}
                          title="Move Up"
                          className="p-1 rounded hover:bg-slate-100 disabled:opacity-20 text-slate-500 transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, 'down')}
                          disabled={saving || idx === settings.items.length - 1}
                          title="Move Down"
                          className="p-1 rounded hover:bg-slate-100 disabled:opacity-20 text-slate-500 transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Item Content */}
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                            #{item.order}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusMeta.badgeClass}`}>
                            {statusMeta.label}
                          </span>
                          {item.important && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 uppercase">
                              ★ Important
                            </span>
                          )}
                          {item.isExternal && (
                            <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-0.5">
                              <ExternalLink className="w-3 h-3" /> External Link
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {item.text}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          <span>
                            Target URL: <code className="text-brand-600 font-mono bg-brand-50 px-1 py-0.5 rounded">{item.url}</code>
                          </span>
                          {item.startDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              Start: {new Date(item.startDate).toLocaleDateString()}
                            </span>
                          )}
                          {item.endDate && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              Expires: {new Date(item.endDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleItemEnabled(idx)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                          item.enabled ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {item.enabled ? 'Enabled' : 'Disabled'}
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDuplicateItem(idx)}
                        title="Duplicate Item"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditItemModal(idx)}
                        title="Edit Item"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeleteItem(idx)}
                        title="Delete Item"
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 2: BADGE CUSTOMIZATION                                    */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'badge' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          {/* Left: Text & Visibility */}
          <div className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <label className="text-xs font-black uppercase text-slate-700 tracking-wider">Badge Visibility</label>
                <p className="text-xs text-slate-500">Show or hide the badge inside the notification strip.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.badge.visible}
                onChange={(e) => updateBadgeConfig({ visible: e.target.checked })}
                className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase text-slate-700 tracking-wider mb-1.5">
                Badge Text / Label
              </label>
              <input
                type="text"
                value={settings.badge.text}
                onChange={(e) => updateBadgeConfig({ text: e.target.value })}
                placeholder="e.g. LIVE, BREAKING, NEW"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">Default is &ldquo;LIVE&rdquo;.</p>
            </div>

            <div className="flex items-center justify-between pt-2 pb-3 border-b border-slate-100">
              <div>
                <label className="text-xs font-black uppercase text-slate-700 tracking-wider">Pulsing Radar Indicator</label>
                <p className="text-xs text-slate-500">Add an attention-grabbing animated pulsing radar dot.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.badge.pulse}
                onChange={(e) => updateBadgeConfig({ pulse: e.target.checked })}
                className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
              />
            </div>

            {/* Badge Icon Selection */}
            <div>
              <label className="block text-xs font-black uppercase text-slate-700 tracking-wider mb-2">
                Badge Icon
              </label>
              <div className="grid grid-cols-3 gap-2">
                {BADGE_ICONS.map((iconItem) => {
                  const Icon = iconItem.icon;
                  const isSelected = settings.badge.icon === iconItem.id;
                  return (
                    <button
                      type="button"
                      key={iconItem.id}
                      onClick={() => updateBadgeConfig({ icon: iconItem.id })}
                      className={`p-2.5 rounded-xl border flex items-center space-x-2 text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="truncate">{iconItem.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Badge Colors */}
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-black uppercase text-slate-700 tracking-wider mb-2">
                Color Presets
              </label>
              <div className="grid grid-cols-2 gap-2">
                {BADGE_COLOR_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.name}
                    onClick={() => updateBadgeConfig({ bgColor: preset.bg, textColor: preset.text })}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 flex items-center space-x-2 text-xs font-bold transition-all cursor-pointer"
                  >
                    <span className="w-4 h-4 rounded-full border border-black/10 shrink-0" style={{ backgroundColor: preset.bg }} />
                    <span className="text-slate-800 truncate">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 tracking-wider mb-1.5">
                  Background Color
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={settings.badge.bgColor}
                    onChange={(e) => updateBadgeConfig({ bgColor: e.target.value })}
                    className="w-10 h-10 rounded-lg cursor-pointer border border-slate-300 p-0.5"
                  />
                  <input
                    type="text"
                    value={settings.badge.bgColor}
                    onChange={(e) => updateBadgeConfig({ bgColor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 tracking-wider mb-1.5">
                  Text Color
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={settings.badge.textColor}
                    onChange={(e) => updateBadgeConfig({ textColor: e.target.value })}
                    className="w-10 h-10 rounded-lg cursor-pointer border border-slate-300 p-0.5"
                  />
                  <input
                    type="text"
                    value={settings.badge.textColor}
                    onChange={(e) => updateBadgeConfig({ textColor: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Visual Sample Preview */}
            <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-center space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Badge Preview
              </span>
              <div
                style={{ backgroundColor: settings.badge.bgColor, color: settings.badge.textColor }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-black text-xs uppercase tracking-wider shadow-sm"
              >
                {settings.badge.pulse && <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />}
                {settings.badge.icon !== 'none' && <BadgeIconComponent className="w-3.5 h-3.5" />}
                <span>{settings.badge.text || 'LIVE'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 3: STRIP STYLING & ANIMATION                              */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'strip' && (
        <div className="space-y-6">
          {/* Master Enable/Disable Strip */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900">Enable Live Notification Strip</h3>
              <p className="text-xs text-slate-500">
                When turned off, the strip will automatically be omitted from the homepage.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.strip.enabled}
              onChange={(e) => updateStripConfig({ enabled: e.target.checked })}
              className="w-6 h-6 accent-brand-600 rounded cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            {/* Color Styling */}
            <div className="space-y-5">
              <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider border-b border-slate-100 pb-2">
                Color Scheme & Theme
              </h4>

              {/* Theme Presets */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">Palette Presets</label>
                <div className="grid grid-cols-2 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.name}
                      onClick={() => updateStripConfig({
                        bgColor: preset.bg,
                        borderColor: preset.border,
                        textColor: preset.text,
                        accentColor: preset.accent,
                      })}
                      className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 flex items-center space-x-2 text-xs font-bold transition-all cursor-pointer text-left"
                    >
                      <div className="flex -space-x-1 shrink-0">
                        <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: preset.bg }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: preset.accent }} />
                      </div>
                      <span className="text-slate-800 truncate text-[11px]">{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Background Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={settings.strip.bgColor}
                      onChange={(e) => updateStripConfig({ bgColor: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.strip.bgColor}
                      onChange={(e) => updateStripConfig({ bgColor: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Border Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={settings.strip.borderColor}
                      onChange={(e) => updateStripConfig({ borderColor: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.strip.borderColor}
                      onChange={(e) => updateStripConfig({ borderColor: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Text Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={settings.strip.textColor}
                      onChange={(e) => updateStripConfig({ textColor: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.strip.textColor}
                      onChange={(e) => updateStripConfig({ textColor: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accent / Link Color</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={settings.strip.accentColor}
                      onChange={(e) => updateStripConfig({ accentColor: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.strip.accentColor}
                      onChange={(e) => updateStripConfig({ accentColor: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Border Radius & Height */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Border Radius</label>
                  <select
                    value={settings.strip.borderRadius}
                    onChange={(e) => updateStripConfig({ borderRadius: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="none">Square (Seamless Full-Width)</option>
                    <option value="sm">Subtle (Rounded Sm)</option>
                    <option value="md">Rounded (Medium)</option>
                    <option value="lg">Soft Card (Large)</option>
                    <option value="full">Pill (Fully Rounded)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Height & Padding</label>
                  <select
                    value={settings.strip.height}
                    onChange={(e) => updateStripConfig({ height: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="compact">Compact (36px)</option>
                    <option value="normal">Normal (44px)</option>
                    <option value="spacious">Spacious (52px)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Animation & Behavior */}
            <div className="space-y-5">
              <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider border-b border-slate-100 pb-2">
                Animation & Controls
              </h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Animation Speed</label>
                  <select
                    value={settings.strip.animationSpeed}
                    onChange={(e) => updateStripConfig({ animationSpeed: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="slow">Slow & Gentle (45s)</option>
                    <option value="normal">Standard / Balanced (28s)</option>
                    <option value="fast">Fast & Dynamic (16s)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Scroll Direction</label>
                  <select
                    value={settings.strip.animationDirection}
                    onChange={(e) => updateStripConfig({ animationDirection: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="left">Left to Right (Ticker)</option>
                    <option value="right">Right to Left</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <div>
                  <label className="text-xs font-bold text-slate-800">Pause on Hover</label>
                  <p className="text-[11px] text-slate-500">Temporarily freeze ticker movement when cursor moves over it.</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.strip.pauseOnHover}
                  onChange={(e) => updateStripConfig({ pauseOnHover: e.target.checked })}
                  className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
                />
              </div>

              {/* View All CTA */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-800">Show &ldquo;View All&rdquo; Button</label>
                    <p className="text-[11px] text-slate-500">Render quick link to all live updates catalog.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.strip.showViewAll}
                    onChange={(e) => updateStripConfig({ showViewAll: e.target.checked })}
                    className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
                  />
                </div>

                {settings.strip.showViewAll && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Button Label</label>
                      <input
                        type="text"
                        value={settings.strip.viewAllLabel}
                        onChange={(e) => updateStripConfig({ viewAllLabel: e.target.value })}
                        placeholder="View All Updates"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Button Destination URL</label>
                      <input
                        type="text"
                        value={settings.strip.viewAllUrl}
                        onChange={(e) => updateStripConfig({ viewAllUrl: e.target.value })}
                        placeholder="/live-forms"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* ITEM CREATE / EDIT MODAL                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-brand-600" />
                <span>{editingItemIndex !== null ? 'Edit Notification Item' : 'Add New Notification Item'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItemModal} className="space-y-4">
              {/* Text */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notification Headline / Text <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={itemText}
                  onChange={(e) => setItemText(e.target.value)}
                  placeholder="e.g. SSC CGL 2026 Tier 1 Answer Key Released — Check Cutoff & Scorecard"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  required
                />
              </div>

              {/* Destination URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Destination URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={itemUrl}
                  onChange={(e) => setItemUrl(e.target.value)}
                  placeholder="e.g. /live-forms/ssc-cgl-2026 or https://ssc.gov.in"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-medium focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  required
                />
              </div>

              {/* Checkboxes: Internal/External, Active, Important */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex items-center space-x-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={itemIsExternal}
                    onChange={(e) => setItemIsExternal(e.target.checked)}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                  <span className="text-xs font-bold text-slate-700">Open in New Tab (External)</span>
                </label>

                <label className="flex items-center space-x-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={itemImportant}
                    onChange={(e) => setItemImportant(e.target.checked)}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                  <span className="text-xs font-bold text-amber-900">Mark as Important</span>
                </label>
              </div>

              {/* Scheduling: Start Date & End Date */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Publish Start Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={itemStartDate}
                    onChange={(e) => setItemStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                  />
                  <span className="text-[10px] text-slate-400">Leave blank for immediate publish</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={itemEndDate}
                    onChange={(e) => setItemEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                  />
                  <span className="text-[10px] text-slate-400">Auto-expires after this date</span>
                </div>
              </div>

              {/* Enable Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs font-bold text-slate-700">Item Status:</span>
                <button
                  type="button"
                  onClick={() => setItemEnabled(!itemEnabled)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    itemEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {itemEnabled ? 'Active / Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItemIndex !== null ? 'Save Item Changes' : 'Add Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* RESET CONFIRMATION MODAL                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white max-w-sm w-full rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900">Reset the design?</h3>
              <p className="text-xs text-slate-500">
                This puts the strip styling and badge back to the default design. Your notifications stay as they are.
              </p>
            </div>
            <div className="flex items-center space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 font-bold text-xs text-white shadow-md transition-colors"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminLiveNotificationsClient;
