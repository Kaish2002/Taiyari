import { LiveNotificationSettings, NotificationItem } from '../types';
import { 
  Zap, 
  Bell, 
  Flame, 
  Sparkles, 
  Radio, 
  Shield, 
  AlertCircle, 
  Megaphone,
  CheckCircle2
} from 'lucide-react';

export const BADGE_ICONS: { id: string; label: string; icon: any }[] = [
  { id: 'zap', label: 'Lightning Zap', icon: Zap },
  { id: 'bell', label: 'Notification Bell', icon: Bell },
  { id: 'flame', label: 'Hot Flame', icon: Flame },
  { id: 'sparkles', label: 'Sparkles', icon: Sparkles },
  { id: 'radio', label: 'Live Radio / Broadcast', icon: Radio },
  { id: 'shield', label: 'Official Shield', icon: Shield },
  { id: 'alert', label: 'Alert Warning', icon: AlertCircle },
  { id: 'megaphone', label: 'Megaphone', icon: Megaphone },
  { id: 'none', label: 'No Icon', icon: CheckCircle2 },
];

export const COLOR_PRESETS = [
  { name: 'Navy Midnight (Default)', bg: '#0f172a', border: '#1e293b', text: '#f8fafc', accent: '#38bdf8' },
  { name: 'Deep Indigo', bg: '#1e1b4b', border: '#312e81', text: '#e0e7ff', accent: '#818cf8' },
  { name: 'Crimson Alert', bg: '#450a0a', border: '#7f1d1d', text: '#fee2e2', accent: '#f87171' },
  { name: 'Emerald Live', bg: '#064e3b', border: '#065f46', text: '#d1fae5', accent: '#34d399' },
  { name: 'Amber Notice', bg: '#451a03', border: '#78350f', text: '#fef3c7', accent: '#fbbf24' },
  { name: 'Clean White / Light', bg: '#ffffff', border: '#e2e8f0', text: '#0f172a', accent: '#4f46e5' },
];

export const BADGE_COLOR_PRESETS = [
  { name: 'Crimson Red', bg: '#dc2626', text: '#ffffff' },
  { name: 'Amber Orange', bg: '#d97706', text: '#ffffff' },
  { name: 'Emerald Green', bg: '#059669', text: '#ffffff' },
  { name: 'Royal Indigo', bg: '#4f46e5', text: '#ffffff' },
  { name: 'Neon Purple', bg: '#9333ea', text: '#ffffff' },
  { name: 'Cyan Blue', bg: '#0284c7', text: '#ffffff' },
];

export const DEFAULT_LIVE_NOTIFICATION_SETTINGS: LiveNotificationSettings = {
  strip: {
    enabled: true,
    bgColor: '#0f172a',
    borderColor: '#1e293b',
    textColor: '#f8fafc',
    accentColor: '#38bdf8',
    borderRadius: 'none',
    height: 'normal',
    animationSpeed: 'normal',
    animationDirection: 'left',
    pauseOnHover: true,
    showViewAll: true,
    viewAllLabel: 'View All Updates',
    viewAllUrl: '/live-forms',
  },
  badge: {
    visible: true,
    text: 'LIVE',
    icon: 'zap',
    bgColor: '#dc2626',
    textColor: '#ffffff',
    pulse: true,
  },
  items: [
    {
      id: 'notif-1',
      text: 'SSC CGL 2026 Official Notification: 14,500+ Vacancies Announced — Online Application Portal Open',
      url: '/live-forms',
      isExternal: false,
      enabled: true,
      important: true,
      order: 1,
      startDate: null,
      endDate: null,
    },
    {
      id: 'notif-2',
      text: 'UPSC Civil Services 2026 Prelims Exam Calendar & Application Schedule Released',
      url: '/live-forms',
      isExternal: false,
      enabled: true,
      important: false,
      order: 2,
      startDate: null,
      endDate: null,
    },
    {
      id: 'notif-3',
      text: 'New Shift PYQ Drill Sets with Step-by-Step Verified Solutions Added to Question Bank',
      url: '/pyqs',
      isExternal: false,
      enabled: true,
      important: false,
      order: 3,
      startDate: null,
      endDate: null,
    },
  ],
};

export { filterActiveNotifications, getNotificationItemStatus } from '../utils/notificationsSchedule';
