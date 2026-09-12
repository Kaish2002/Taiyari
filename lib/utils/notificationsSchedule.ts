export interface BaseNotificationItem {
  id: string;
  text: string;
  url: string;
  isExternal?: boolean;
  enabled: boolean;
  important?: boolean;
  order: number;
  startDate?: string | null;
  endDate?: string | null;
}

/**
 * Filters items that are active and within their scheduling window (if dates provided).
 * Sorts by order ascending.
 */
export function filterActiveNotifications<T extends BaseNotificationItem>(items: T[] = [], now: Date = new Date()): T[] {
  const currentTime = now.getTime();

  return items
    .filter((item) => {
      if (!item.enabled) return false;

      // Start Date check
      if (item.startDate) {
        const start = new Date(item.startDate).getTime();
        if (!isNaN(start) && currentTime < start) {
          return false;
        }
      }

      // End Date check
      if (item.endDate) {
        const end = new Date(item.endDate).getTime();
        if (!isNaN(end) && currentTime > end) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Returns the status label and color for an admin list item.
 */
export function getNotificationItemStatus<T extends BaseNotificationItem>(item: T, now: Date = new Date()): {
  status: 'active' | 'scheduled' | 'expired' | 'disabled';
  label: string;
  badgeClass: string;
} {
  if (!item.enabled) {
    return { status: 'disabled', label: 'Disabled', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' };
  }

  const currentTime = now.getTime();

  if (item.startDate) {
    const start = new Date(item.startDate).getTime();
    if (!isNaN(start) && currentTime < start) {
      return { status: 'scheduled', label: 'Scheduled', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
  }

  if (item.endDate) {
    const end = new Date(item.endDate).getTime();
    if (!isNaN(end) && currentTime > end) {
      return { status: 'expired', label: 'Expired', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
  }

  return { status: 'active', label: 'Live Now', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}
