import { SITE_NAME, SITE_URL } from '@/lib/seo';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { parseFeeRows } from '@/lib/live-forms/feeSummary';
import { ageRange, isAdmissionTest } from '@/lib/live-forms/formFacts';

// Loose shape so this works with the raw Supabase row as well as the typed LiveForm.
type FormRow = Record<string, any>;

const STATE_NAMES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Ladakh',
];

const STATE_HINTS: Record<string, string> = {
  bpsc: 'Bihar', uppsc: 'Uttar Pradesh', 'up police': 'Uttar Pradesh', uppbpb: 'Uttar Pradesh', rpsc: 'Rajasthan',
  mpsc: 'Maharashtra', mppsc: 'Madhya Pradesh', tnpsc: 'Tamil Nadu', kpsc: 'Karnataka', wbpsc: 'West Bengal',
  hpsc: 'Haryana', opsc: 'Odisha', gpsc: 'Gujarat', jpsc: 'Jharkhand', cgpsc: 'Chhattisgarh', dsssb: 'Delhi',
};

function toIsoDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 10);
}

function guessRegion(form: FormRow): string | undefined {
  // Banks named after a state, such as Bank of Maharashtra, recruit across India.
  if (form.category === 'Banking') return undefined;
  const hay = `${form.title ?? ''} ${form.organization ?? ''}`;
  const direct = STATE_NAMES.find((s) => hay.toLowerCase().includes(s.toLowerCase()));
  if (direct) return direct;
  const lower = hay.toLowerCase();
  const hint = Object.keys(STATE_HINTS).find((k) => lower.includes(k));
  return hint ? STATE_HINTS[hint] : undefined;
}

function vacancyCount(form: FormRow): number | undefined {
  if (typeof form.vacancies_count === 'number' && form.vacancies_count > 0) return form.vacancies_count;
  const n = parseInt(String(form.vacancies ?? '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function educationCategory(text: string): string | undefined {
  const t = text.toLowerCase();
  if (/post ?graduat|master|m\.?sc|mba|m\.?a\b/.test(t)) return 'postgraduate degree';
  if (/graduat|bachelor|degree|b\.?tech|b\.?e\b|b\.?sc/.test(t)) return 'bachelor degree';
  if (/12th|intermediate|higher secondary|10\+2/.test(t)) return 'high school';
  if (/10th|matric|secondary/.test(t)) return 'high school';
  if (/diploma|iti/.test(t)) return 'associate degree';
  return undefined;
}

/** True from the first day of applications, counted from midnight in India. */
function isStarted(startDate?: string | null): boolean {
  const iso = toIsoDate(startDate);
  return !iso || new Date(`${iso}T00:00:00+05:30`).getTime() <= Date.now();
}

/** True once the last date has passed (the day runs to midnight in India). */
export function isApplicationClosed(lastDate?: string | null): boolean {
  const iso = toIsoDate(lastDate);
  return !!iso && new Date(`${iso}T23:59:59+05:30`).getTime() < Date.now();
}

/**
 * schema.org JobPosting for a government recruitment form.
 * Lets the page appear in Google's job search experience and gives AI answer engines clean facts.
 * Returns null when the form is missing the fields Google requires, is an entrance test, or has
 * closed: Google penalises job markup on pages that offer no open job.
 */
export function buildJobPostingJsonLd(form: FormRow, slug: string) {
  const datePosted = toIsoDate(form.notification_date) || toIsoDate(form.application_start_date) || toIsoDate(form.created_at);
  if (!form.title || !form.organization || !datePosted || isAdmissionTest(form) || isApplicationClosed(form.application_last_date)) return null;

  const validThrough = toIsoDate(form.application_last_date);
  const qualification: string = form.qualification || form.educational_qualification || form.eligibility || '';
  const region = guessRegion(form);
  const openings = vacancyCount(form);
  const feeRows = parseFeeRows(form.application_fee, form.fee_details);
  const fee = feeRows.length
    ? feeRows.map((r) => `${r.category}: ${r.amount}`).join(', ')
    : typeof form.application_fee === 'string' ? form.application_fee : '';

  const parts: string[] = [];
  parts.push(`<p>${form.description || `${form.organization} has released the ${form.title} notification.`}</p>`);
  parts.push('<ul>');
  if (openings) parts.push(`<li>Total vacancies: ${openings.toLocaleString('en-IN')}</li>`);
  if (form.application_start_date) parts.push(`<li>Application start date: ${formatIndianDate(form.application_start_date)}</li>`);
  if (form.application_last_date) parts.push(`<li>Last date to apply: ${formatIndianDate(form.application_last_date)}</li>`);
  if (fee) parts.push(`<li>Application fee: ${fee}</li>`);
  if (ageRange(form)) parts.push(`<li>Age limit: ${ageRange(form)}</li>`);
  if (qualification) parts.push(`<li>Qualification: ${qualification}</li>`);
  if (form.selection_process) parts.push(`<li>Selection process: ${form.selection_process}</li>`);
  parts.push('</ul>');

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: form.title,
    description: parts.join(''),
    datePosted,
    employmentType: 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: form.organization,
      ...(form.official_website ? { sameAs: form.official_website } : {}),
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressCountry: 'IN',
        ...(region ? { addressRegion: region } : {}),
      },
    },
    applicantLocationRequirements: { '@type': 'Country', name: 'India' },
    directApply: false,
    url: `${SITE_URL}/live-forms/${slug}`,
    identifier: { '@type': 'PropertyValue', name: SITE_NAME, value: slug },
  };
  if (validThrough) data.validThrough = `${validThrough}T23:59:59+05:30`;
  if (openings) data.totalJobOpenings = openings;
  if (form.category) data.industry = 'Government';
  if (form.category) data.occupationalCategory = form.category;
  const edu = qualification ? educationCategory(qualification) : undefined;
  if (edu) data.educationRequirements = { '@type': 'EducationalOccupationalCredential', credentialCategory: edu };
  if (qualification) data.qualifications = qualification;
  return data;
}

/** Question/answer pairs built from the form, shared by the visible FAQ and FAQPage JSON-LD. */
export function buildLiveFormFaqs(form: FormRow): { question: string; answer: string }[] {
  const faqs: { question: string; answer: string }[] = [];
  if (form.application_last_date) {
    faqs.push({
      question: `What is the last date to apply for ${form.title}?`,
      answer: `The last date to apply is ${formatIndianDate(form.application_last_date)}.${form.application_start_date ? ` Applications ${isStarted(form.application_start_date) ? 'opened' : 'open'} on ${formatIndianDate(form.application_start_date)}.` : ''}`,
    });
  }
  const feeRows = parseFeeRows(form.application_fee, form.fee_details);
  const feeText = feeRows.length
    ? feeRows.map((r) => `${r.category}: ${r.amount}`).join('. ') + '.'
    : typeof form.application_fee === 'string' ? form.application_fee : '';
  if (feeText) faqs.push({ question: `What is the application fee for ${form.title}?`, answer: feeText });
  if (ageRange(form)) {
    faqs.push({
      question: `What is the age limit for ${form.title}?`,
      answer: `${ageRange(form)}${form.age_as_on_date ? ` as on ${formatIndianDate(form.age_as_on_date)}` : ''}.${form.age_relaxation ? ` Age relaxation: ${form.age_relaxation}.` : ''}`,
    });
  }
  const qual = form.qualification || form.eligibility;
  if (qual) faqs.push({ question: `Who can apply for ${form.title}?`, answer: String(qual) });
  const openings = vacancyCount(form);
  if (openings) faqs.push({ question: `How many vacancies are there in ${form.title}?`, answer: `There are ${openings.toLocaleString('en-IN')} vacancies in total.` });
  if (form.selection_process) {
    faqs.push({ question: `What is the selection process for ${form.title}?`, answer: String(form.selection_process).replace(/\s*(→|->)\s*/g, ', then ') + '.' });
  }
  return faqs;
}
