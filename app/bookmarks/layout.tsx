import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Saved Bookmarks — TaiyariBook',
  robots: {
    index: false,
    follow: false,
  },
};

export default function BookmarksLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
