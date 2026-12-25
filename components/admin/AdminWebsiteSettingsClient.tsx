'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Globe, 
  Share2, 
  Search, 
  Bell, 
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { logAdminActivity } from '@/lib/admin/rbac';

export function AdminWebsiteSettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<{ message: string; error?: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'seo' | 'social'>('general');

  // General Settings
  const [siteTitle, setSiteTitle] = useState('TaiyariBook');
  const [tagline, setTagline] = useState('Prepare Smart. Practice More. Succeed.');
  const [supportEmail, setSupportEmail] = useState('support@taiyaribook.com');
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerText, setBannerText] = useState('New SSC CGL 2024 Tier 1 Official Shift Tests are now live!');
  const [bannerLink, setBannerLink] = useState('/mock-tests');

  // SEO Settings
  const [metaTitle, setMetaTitle] = useState('TaiyariBook — India’s Dedicated Competitive Exam Preparation Platform');
  const [metaDescription, setMetaDescription] = useState('Practice verified shift PYQs, attempt realistic CBT mock tests, track live government exam notifications, and revise daily current affairs on TaiyariBook.');
  const [ogImageUrl, setOgImageUrl] = useState('/og-image.png');

  // Social Links
  const [youtubeUrl, setYoutubeUrl] = useState('https://www.youtube.com/@Taiyaribookofficial');
  const [telegramUrl, setTelegramUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('https://whatsapp.com/channel/0029VbDREGRFnSzH6VoobR1W');
  const [twitterUrl, setTwitterUrl] = useState('https://twitter.com/taiyaribook');
  const [instagramUrl, setInstagramUrl] = useState('https://instagram.com/taiyaribook');

  useEffect(() => {
    loadSettings();
  }, []);

  const showNotification = (message: string, error = false) => {
    setNotification({ message, error });
    setTimeout(() => setNotification(null), 3500);
  };

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('website_settings').select('*');
      if (error) throw error;

      if (data) {
        data.forEach((row: any) => {
          if (row.key === 'general') {
            const v = row.value || {};
            if (v.siteTitle) setSiteTitle(v.siteTitle);
            if (v.tagline) setTagline(v.tagline);
            if (v.supportEmail) setSupportEmail(v.supportEmail);
            if (v.announcementBanner) {
              setBannerEnabled(!!v.announcementBanner.enabled);
              setBannerText(v.announcementBanner.text || '');
              setBannerLink(v.announcementBanner.link || '');
            }
          } else if (row.key === 'seo') {
            const v = row.value || {};
            if (v.metaTitle) setMetaTitle(v.metaTitle);
            if (v.metaDescription) setMetaDescription(v.metaDescription);
            if (v.ogImageUrl) setOgImageUrl(v.ogImageUrl);
          } else if (row.key === 'social_links') {
            const v = row.value || {};
            if (v.youtube) setYoutubeUrl(v.youtube);
            if (v.telegram) setTelegramUrl(v.telegram);
            if (v.whatsapp) setWhatsappUrl(v.whatsapp);
            if (v.twitter) setTwitterUrl(v.twitter);
            if (v.instagram) setInstagramUrl(v.instagram);
          }
        });
      }
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to load website settings', true);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const generalPayload = {
        key: 'general',
        value: {
          siteTitle: siteTitle.trim(),
          tagline: tagline.trim(),
          supportEmail: supportEmail.trim(),
          announcementBanner: {
            enabled: bannerEnabled,
            text: bannerText.trim(),
            link: bannerLink.trim(),
          },
        },
        updated_at: new Date().toISOString(),
      };

      const seoPayload = {
        key: 'seo',
        value: {
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
          ogImageUrl: ogImageUrl.trim(),
        },
        updated_at: new Date().toISOString(),
      };

      const socialPayload = {
        key: 'social_links',
        value: {
          youtube: youtubeUrl.trim(),
          telegram: telegramUrl.trim(),
          whatsapp: whatsappUrl.trim(),
          twitter: twitterUrl.trim(),
          instagram: instagramUrl.trim(),
        },
        updated_at: new Date().toISOString(),
      };

      const { error: gErr } = await supabase.from('website_settings').upsert([generalPayload]);
      if (gErr) throw gErr;

      const { error: sErr } = await supabase.from('website_settings').upsert([seoPayload]);
      if (sErr) throw sErr;

      const { error: socErr } = await supabase.from('website_settings').upsert([socialPayload]);
      if (socErr) throw socErr;

      await logAdminActivity('settings.updated', 'website_settings', 'all', { general: generalPayload.value });
      showNotification('Website settings successfully saved to Supabase!');
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || 'Failed to save settings', true);
    } finally {
      setSaving(false);
    }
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
            <Sliders className="w-6 h-6 text-brand-600" />
            <span>Website Customization & Global Settings</span>
          </h1>
          <p className="text-xs text-slate-500">
            Control brand identity, public announcements, SEO metadata, and official social media channel links.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving || loading}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center space-x-1.5 transition-all self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'general' ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>General & Announcements</span>
        </button>

        <button
          onClick={() => setActiveTab('seo')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'seo' ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>SEO & Metadata</span>
        </button>

        <button
          onClick={() => setActiveTab('social')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center space-x-2 ${
            activeTab === 'social' ? 'bg-brand-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>Social & Community Channels</span>
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">Loading settings from database...</div>
      ) : (
        <form onSubmit={handleSaveAll} className="space-y-6 text-xs font-semibold text-slate-700">
          
          {/* TAB 1: GENERAL & ANNOUNCEMENT */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 border-b pb-2">Platform Identity</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Platform Brand Name</label>
                    <input
                      type="text"
                      value={siteTitle}
                      onChange={(e) => setSiteTitle(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Public Support Email</label>
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Tagline / Motto</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>

              {/* Announcement Banner Bar */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center space-x-2">
                    <Bell className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-black text-slate-900">Top Header Announcement Banner</h3>
                  </div>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bannerEnabled}
                      onChange={(e) => setBannerEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
                    />
                    <span className="font-bold text-slate-800">Enable Banner on Public Site</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1 font-bold">Announcement Text</label>
                    <input
                      type="text"
                      value={bannerText}
                      onChange={(e) => setBannerText(e.target.value)}
                      placeholder="e.g. New SSC CGL 2024 Tier 1 Official Shift Tests are live!"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Target Route / Link</label>
                    <input
                      type="text"
                      value={bannerLink}
                      onChange={(e) => setBannerLink(e.target.value)}
                      placeholder="/mock-tests"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SEO & METADATA */}
          {activeTab === 'seo' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 border-b pb-2">Search Engine Optimization</h3>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Meta Title (Browser Tab & Search Snippet)</label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Meta Description</label>
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1 font-bold">Default OpenGraph (OG) Preview Image URL</label>
                <input
                  type="text"
                  value={ogImageUrl}
                  onChange={(e) => setOgImageUrl(e.target.value)}
                  placeholder="/og-image.png"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono"
                />
              </div>
            </div>
          )}

          {/* TAB 3: SOCIAL CHANNELS */}
          {activeTab === 'social' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 border-b pb-2">Official Channels & Communities</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1 font-bold">YouTube Channel URL</label>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Telegram Channel / Discussion Group</label>
                  <input
                    type="url"
                    value={telegramUrl}
                    onChange={(e) => setTelegramUrl(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">WhatsApp Channel URL</label>
                  <input
                    type="url"
                    value={whatsappUrl}
                    onChange={(e) => setWhatsappUrl(e.target.value)}
                    placeholder="https://whatsapp.com/channel/..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Twitter / X Handle URL</label>
                  <input
                    type="url"
                    value={twitterUrl}
                    onChange={(e) => setTwitterUrl(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Instagram Official Page URL</label>
                  <input
                    type="url"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-md shadow-brand-500/20 flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>

        </form>
      )}

    </div>
  );
}

export default AdminWebsiteSettingsClient;
