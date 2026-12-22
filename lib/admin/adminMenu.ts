import type { AdminPermissionId } from '@/lib/types';

export interface AdminMenuItem {
  name: string;
  href: string;
  permission?: AdminPermissionId;
  superAdminOnly?: boolean;
}

export interface AdminMenuGroup {
  label: string;
  /** Closed until needed: pages that are not part of daily work. */
  isFolded?: boolean;
  items: AdminMenuItem[];
}

export const ADMIN_MENU: AdminMenuGroup[] = [
  { label: '', items: [{ name: 'Dashboard', href: '/admin' }] },
  {
    label: 'Questions',
    items: [
      { name: 'Question bank', href: '/admin/questions', permission: 'manage_questions' },
      { name: 'Upload', href: '/admin/questions/import', permission: 'manage_questions' },
      { name: 'Review', href: '/admin/content/review', permission: 'manage_content' },
      { name: 'Reports & messages', href: '/admin/support', permission: 'manage_support' },
    ],
  },
  {
    label: 'Tests',
    items: [
      { name: 'Mock tests', href: '/admin/mock-tests', permission: 'manage_content' },
      { name: 'Practice sets', href: '/admin/practice-sets', permission: 'manage_content' },
      { name: 'PYQ papers', href: '/admin/pyqs', permission: 'manage_content' },
    ],
  },
  {
    label: 'Exams & content',
    items: [
      { name: 'Exams & topics', href: '/admin/exams', permission: 'manage_exams' },
      { name: 'Exam guides', href: '/admin/exam-guides', permission: 'manage_exams' },
      { name: 'Study material', href: '/admin/study-material', permission: 'manage_content' },
      { name: 'Current affairs', href: '/admin/current-affairs', permission: 'manage_content' },
      { name: 'Live forms', href: '/admin/live-forms', permission: 'manage_recruitments' },
    ],
  },
  {
    label: 'Website',
    isFolded: true,
    items: [
      { name: 'Homepage banners', href: '/admin/website/hero', permission: 'manage_hero' },
      { name: 'Notification strip', href: '/admin/website/notifications', permission: 'manage_hero' },
      { name: 'Media library', href: '/admin/media', permission: 'manage_hero' },
      { name: 'Site settings', href: '/admin/website/settings', permission: 'manage_settings' },
    ],
  },
  {
    label: 'People',
    isFolded: true,
    items: [
      { name: 'Students', href: '/admin/users', permission: 'manage_users' },
      { name: 'Admins & moderators', href: '/admin/access/admins', superAdminOnly: true },
      { name: 'Roles & permissions', href: '/admin/access/roles', superAdminOnly: true },
      { name: 'Activity log', href: '/admin/activity', permission: 'view_analytics' },
    ],
  },
];
