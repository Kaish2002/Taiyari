import { bpscAedo } from './bpscAedo.ts';
import { cuetPg } from './cuetPg.ts';
import type { Lang, SyllabusGuide } from './types.ts';
import { upPcsJ } from './upPcsJ.ts';
import { upPoliceConstable } from './upPoliceConstable.ts';
import { uttarakhandPoliceSi } from './uttarakhandPoliceSi.ts';

export const SYLLABUS_GUIDES: SyllabusGuide[] = [upPoliceConstable, bpscAedo, cuetPg, upPcsJ, uttarakhandPoliceSi];

export const getSyllabusGuide = (slug: string) => SYLLABUS_GUIDES.find((guide) => guide.slug === slug);

export const getSyllabusGuideByForm = (formSlug: string) => SYLLABUS_GUIDES.find((guide) => guide.formSlug === formSlug);

export const syllabusPath = (slug: string, lang: Lang) => `${lang === 'hi' ? '/hi' : ''}/syllabus/${slug}`;
