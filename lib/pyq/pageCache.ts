import { revalidatePath, revalidateTag } from 'next/cache';

/** How long the public PYQ pages may show older data. Pages that are cached whole repeat this number. */
export const PYQ_CACHE_SECONDS = 300;
export const PYQ_CACHE_TAG = 'pyq-pages';

/** Call after a paper or its questions change, so that students see it at once. */
export function refreshPyqPages() {
  revalidateTag(PYQ_CACHE_TAG);
  revalidatePath('/pyqs');
  revalidatePath('/pyqs/[slug]', 'page');
  revalidatePath('/pyqs/[slug]/view/[view]', 'page');
  revalidatePath('/exams/[slug]/pyqs/[year]/[tier]/[shift]', 'page');
  revalidatePath('/exams/[slug]/pyq', 'page');
  revalidatePath('/exams/[slug]/pyq/[year]', 'page');
}
