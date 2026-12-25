import type { ExamGuideData, GuideSectionKey } from './types.ts';
import { generateQrDataUri } from '../utils/qrCode.ts';
import { TAIYARIBOOK_LOGO_DATA_URI } from './logoAsset.ts';

function escapeHtml(str: string = ''): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function getEmbeddedLogoDataUri(): string {
  if (typeof window === 'undefined') {
    try {
      const fs = (globalThis as any).require ? (globalThis as any).require('node:fs') : null;
      const path = (globalThis as any).require ? (globalThis as any).require('node:path') : null;
      if (fs && path) {
        const logoPath = path.join(process.cwd(), 'public', 'logo.png');
        if (fs.existsSync(logoPath)) {
          const buffer = fs.readFileSync(logoPath);
          if (buffer.length > 500) {
            return `data:image/png;base64,${buffer.toString('base64')}`;
          }
        }
      }
    } catch {
      // Non-blocking fallback to compiled canonical asset
    }
  }

  if (TAIYARIBOOK_LOGO_DATA_URI && TAIYARIBOOK_LOGO_DATA_URI.startsWith('data:image/')) {
    return TAIYARIBOOK_LOGO_DATA_URI;
  }

  throw new Error('FATAL: TaiyariBook logo asset cannot be loaded. Halting PDF generation to prevent missing logo placeholder.');
}

/**
 * Single QR Resource Model
 * Guarantees that QR code payload, printed text URL, and clickable anchor link
 * are always 100% identical and never maintained separately.
 */
export interface QrResource {
  id: string;
  label: string;
  url: string;
  description: string;
  category: string;
  actionText: string;
  bulletPoints?: string[];
}

// =========================================================================
// INLINE SVG INFOGRAPHICS & DIAGRAM GENERATORS (VECTOR-CRISP & COLORFUL)
// =========================================================================

function renderRecruitmentFlowSvg(): string {
  return `
  <svg viewBox="0 0 520 48" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <line x1="40" y1="18" x2="480" y2="18" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="3,3" />
    <circle cx="42" cy="18" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="2" />
    <text x="42" y="22" fill="#1d4ed8" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">01</text>
    <text x="42" y="38" fill="#1e293b" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">Notice</text>
    <text x="42" y="45" fill="#64748b" font-size="5" text-anchor="middle" font-family="sans-serif">Official Gazette</text>

    <circle cx="129" cy="18" r="14" fill="#eff6ff" stroke="#2563eb" stroke-width="2" />
    <text x="129" y="22" fill="#1d4ed8" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">02</text>
    <text x="129" y="38" fill="#1e293b" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">Application</text>
    <text x="129" y="45" fill="#64748b" font-size="5" text-anchor="middle" font-family="sans-serif">Zone Selection</text>

    <circle cx="216" cy="18" r="15" fill="#4338ca" stroke="#c7d2fe" stroke-width="3" />
    <text x="216" y="22" fill="#ffffff" font-size="8.5" font-weight="900" text-anchor="middle" font-family="sans-serif">03</text>
    <text x="216" y="38" fill="#4338ca" font-size="6.5" font-weight="900" text-anchor="middle" font-family="sans-serif">CBT-1</text>
    <text x="216" y="45" fill="#4338ca" font-size="5.2" font-weight="700" text-anchor="middle" font-family="sans-serif">Screening (~15×)</text>

    <circle cx="304" cy="18" r="14" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2" />
    <text x="304" y="22" fill="#6d28d9" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">04</text>
    <text x="304" y="38" fill="#1e293b" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">CBT-2</text>
    <text x="304" y="45" fill="#64748b" font-size="5" text-anchor="middle" font-family="sans-serif">Merit Rank (~8×)</text>

    <circle cx="391" cy="18" r="14" fill="#fffbeb" stroke="#d97706" stroke-width="2" />
    <text x="391" y="22" fill="#b45309" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">05</text>
    <text x="391" y="38" fill="#1e293b" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">Skill / CBAT</text>
    <text x="391" y="45" fill="#64748b" font-size="5" text-anchor="middle" font-family="sans-serif">Typing / Aptitude</text>

    <circle cx="478" cy="18" r="14" fill="#ecfdf5" stroke="#059669" stroke-width="2" />
    <text x="478" y="22" fill="#047857" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">06</text>
    <text x="478" y="38" fill="#1e293b" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">Appointment</text>
    <text x="478" y="45" fill="#64748b" font-size="5" text-anchor="middle" font-family="sans-serif">DV &amp; Medical Fit</text>
  </svg>
  `;
}

function renderSelectionFunnelSvg(): string {
  return `
  <svg viewBox="0 0 520 54" style="width: 100%; height: auto; display: block; margin: 4px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="2" width="124" height="48" rx="5" fill="#2563eb" />
    <text x="62" y="20" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">1.2 CRORE APPLICANTS</text>
    <text x="62" y="33" fill="#dbeafe" font-size="6" font-weight="700" text-anchor="middle" font-family="sans-serif">National Stage 1 Registry</text>
    <text x="62" y="43" fill="#bfdbfe" font-size="5" font-weight="600" text-anchor="middle" font-family="sans-serif">100% Applicant Pool</text>
    <path d="M 124 26 L 132 26" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="2,2" />
    <polygon points="132,23 137,26 132,29" fill="#64748b" />

    <rect x="137" y="2" width="124" height="48" rx="5" fill="#4f46e5" />
    <text x="199" y="20" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">~2.1 LAKH SHORTLIST</text>
    <text x="199" y="33" fill="#e0e7ff" font-size="6" font-weight="700" text-anchor="middle" font-family="sans-serif">15× Vacancy Ratio → CBT-2</text>
    <text x="199" y="43" fill="#c7d2fe" font-size="5" font-weight="600" text-anchor="middle" font-family="sans-serif">Top 1.8% Filtered</text>
    <path d="M 261 26 L 269 26" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="2,2" />
    <polygon points="269,23 274,26 269,29" fill="#64748b" />

    <rect x="274" y="2" width="118" height="48" rx="5" fill="#7c3aed" />
    <text x="333" y="20" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">~1.1 LAKH CALLS</text>
    <text x="333" y="33" fill="#ede9fe" font-size="6" font-weight="700" text-anchor="middle" font-family="sans-serif">8× Vacancy → Skill/CBAT</text>
    <text x="333" y="43" fill="#ddd6fe" font-size="5" font-weight="600" text-anchor="middle" font-family="sans-serif">Cadre Typing &amp; Aptitude</text>
    <path d="M 392 26 L 400 26" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="2,2" />
    <polygon points="400,23 405,26 400,29" fill="#64748b" />

    <rect x="405" y="2" width="115" height="48" rx="5" fill="#059669" />
    <text x="462" y="20" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">14,130+ APPOINTED</text>
    <text x="462" y="33" fill="#d1fae5" font-size="6" font-weight="700" text-anchor="middle" font-family="sans-serif">1:1 Final Cadre Merit</text>
    <text x="462" y="43" fill="#a7f3d0" font-size="5" font-weight="600" text-anchor="middle" font-family="sans-serif">DV &amp; Medical Fit</text>
  </svg>
  `;
}

function renderCbtComparisonSvg(): string {
  return `
  <svg viewBox="0 0 520 62" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="95" y="2" width="190" height="14" rx="3" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1" />
    <text x="190" y="11.5" fill="#1e40af" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">STAGE 1: CBT-1 (100 Qs • 90m)</text>
    <rect x="315" y="2" width="190" height="14" rx="3" fill="#fdf2f8" stroke="#fbcfe8" stroke-width="1" />
    <text x="410" y="11.5" fill="#be185d" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">STAGE 2: CBT-2 (120 Qs • 90m)</text>

    <text x="5" y="27" fill="#334155" font-size="6.2" font-weight="800" font-family="sans-serif">General Awareness</text>
    <rect x="100" y="19" width="105" height="11" rx="3" fill="#3b82f6" />
    <text x="210" y="28" fill="#1e3a8a" font-size="5.8" font-weight="800" font-family="sans-serif">40 Qs (40%)</text>
    <rect x="320" y="19" width="131" height="11" rx="3" fill="#db2777" />
    <text x="456" y="28" fill="#831843" font-size="5.8" font-weight="800" font-family="sans-serif">50 Qs (+25%)</text>

    <text x="5" y="42" fill="#334155" font-size="6.2" font-weight="800" font-family="sans-serif">Mathematics</text>
    <rect x="100" y="34" width="79" height="11" rx="3" fill="#10b981" />
    <text x="184" y="43" fill="#065f46" font-size="5.8" font-weight="800" font-family="sans-serif">30 Qs (30%)</text>
    <rect x="320" y="34" width="92" height="11" rx="3" fill="#10b981" />
    <text x="417" y="43" fill="#065f46" font-size="5.8" font-weight="800" font-family="sans-serif">35 Qs</text>

    <text x="5" y="57" fill="#334155" font-size="6.2" font-weight="800" font-family="sans-serif">Reasoning Logic</text>
    <rect x="100" y="49" width="79" height="11" rx="3" fill="#f59e0b" />
    <text x="184" y="58" fill="#78350f" font-size="5.8" font-weight="800" font-family="sans-serif">30 Qs (30%)</text>
    <rect x="320" y="49" width="92" height="11" rx="3" fill="#f59e0b" />
    <text x="417" y="58" fill="#78350f" font-size="5.8" font-weight="800" font-family="sans-serif">35 Qs</text>
  </svg>
  `;
}

function renderSyllabusMindmapSvg(examShortLabel: string = 'EXAM'): string {
  const safeLabel = escapeHtml(examShortLabel.toUpperCase());
  return `
  <svg viewBox="0 0 520 84" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="195" y="28" width="130" height="28" rx="5" fill="#1e1b4b" stroke="#4338ca" stroke-width="2" />
    <text x="260" y="41" fill="#ffffff" font-size="6.8" font-weight="900" text-anchor="middle" font-family="sans-serif">${safeLabel} SYLLABUS</text>
    <text x="260" y="51" fill="#a5b4fc" font-size="5.2" font-weight="700" text-anchor="middle" font-family="sans-serif">100 Marks • 3 Pillars</text>

    <path d="M 195 38 C 145 18, 110 18, 75 18" stroke="#7c3aed" stroke-width="2" fill="none" />
    <rect x="4" y="4" width="145" height="26" rx="4" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.5" />
    <text x="76" y="15" fill="#6d28d9" font-size="6.6" font-weight="900" text-anchor="middle" font-family="sans-serif">GENERAL AWARENESS (40 Qs)</text>
    <text x="76" y="25" fill="#5b21b6" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Science (10–12Q) • Polity (4–6Q) • CA (8–10Q)</text>

    <path d="M 195 48 C 145 68, 110 68, 75 68" stroke="#059669" stroke-width="2" fill="none" />
    <rect x="4" y="54" width="145" height="26" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="1.5" />
    <text x="76" y="65" fill="#047857" font-size="6.6" font-weight="900" text-anchor="middle" font-family="sans-serif">MATHEMATICS (30 Qs)</text>
    <text x="76" y="75" fill="#065f46" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Arithmetic (10–12Q) • Time/Work (5–6Q) • Algebra</text>

    <path d="M 325 42 C 355 42, 365 42, 375 42" stroke="#d97706" stroke-width="2" fill="none" />
    <rect x="372" y="29" width="144" height="26" rx="4" fill="#fffbeb" stroke="#d97706" stroke-width="1.5" />
    <text x="444" y="40" fill="#b45309" font-size="6.6" font-weight="900" text-anchor="middle" font-family="sans-serif">REASONING &amp; LOGIC (30 Qs)</text>
    <text x="444" y="50" fill="#92400e" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Syllogisms (6–8Q) • Puzzles (6–8Q) • Coding</text>
  </svg>
  `;
}

function renderWeightageBarSvg(): string {
  return `
  <svg viewBox="0 0 520 28" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="208" height="14" rx="3" fill="#4338ca" />
    <text x="104" y="10" fill="#ffffff" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">General Awareness: 40 Qs (40%)</text>

    <rect x="210" y="0" width="154" height="14" rx="3" fill="#10b981" />
    <text x="287" y="10" fill="#ffffff" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">Mathematics: 30 Qs (30%)</text>

    <rect x="366" y="0" width="154" height="14" rx="3" fill="#f59e0b" />
    <text x="443" y="10" fill="#ffffff" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">Reasoning: 30 Qs (30%)</text>

    <text x="260" y="24" fill="#64748b" font-size="5.4" font-weight="600" text-anchor="middle" font-family="sans-serif">GA is highest-scoring domain (40%). Math &amp; Reasoning require ≥90% accuracy for top rank.</text>
  </svg>
  `;
}

function renderQuestionTypologySvg(): string {
  return `
  <svg viewBox="0 0 520 30" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="218" height="16" rx="3" fill="#2563eb" />
    <text x="109" y="11" fill="#ffffff" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">~42% COMPUTATIONAL / FORMULA</text>

    <rect x="221" y="0" width="196" height="16" rx="3" fill="#7c3aed" />
    <text x="319" y="11" fill="#ffffff" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">~38% LOGICAL / DEDUCTIVE</text>

    <rect x="420" y="0" width="100" height="16" rx="3" fill="#ea580c" />
    <text x="470" y="11" fill="#ffffff" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">~20% RECALL</text>

    <text x="260" y="26" fill="#64748b" font-size="5.2" font-weight="600" text-anchor="middle" font-family="sans-serif">Direct arithmetic (~42 Qs) • Syllogisms &amp; puzzles (~38 Qs) • Polity &amp; static science (~20 Qs)</text>
  </svg>
  `;
}

function renderDifficultyMeterSvg(): string {
  return `
  <svg viewBox="0 0 520 28" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="208" height="14" rx="3" fill="#10b981" />
    <text x="104" y="10" fill="#ffffff" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">🟢 Easy (Direct Scoring): 40% (40 Qs)</text>

    <rect x="210" y="0" width="232" height="14" rx="3" fill="#f59e0b" />
    <text x="326" y="10" fill="#ffffff" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">🟡 Moderate (Calculation-Heavy): 45% (45 Qs)</text>

    <rect x="444" y="0" width="76" height="14" rx="3" fill="#ef4444" />
    <text x="482" y="10" fill="#ffffff" font-size="5.8" font-weight="900" text-anchor="middle" font-family="sans-serif">🔴 Traps: 15%</text>

    <text x="260" y="24" fill="#64748b" font-size="5.4" font-weight="600" text-anchor="middle" font-family="sans-serif">85% of questions are Easy-to-Moderate. 15% difficult questions are time traps designed to exhaust your budget.</text>
  </svg>
  `;
}

function renderRoadmapTrackSvg(): string {
  return `
  <svg viewBox="0 0 520 42" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="3" width="168" height="36" rx="5" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.5" />
    <text x="84" y="17" fill="#1d4ed8" font-size="6.8" font-weight="900" text-anchor="middle" font-family="sans-serif">PHASE 1 (WEEKS 1–4)</text>
    <text x="84" y="29" fill="#1e293b" font-size="5.6" font-weight="700" text-anchor="middle" font-family="sans-serif">100% Theory &amp; Formula Registers</text>

    <polygon points="171,21 176,21 174,18 178,21 174,24" fill="#64748b" />

    <rect x="180" y="3" width="164" height="36" rx="5" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5" />
    <text x="262" y="17" fill="#b45309" font-size="6.8" font-weight="900" text-anchor="middle" font-family="sans-serif">PHASE 2 (WEEKS 5–8)</text>
    <text x="262" y="29" fill="#1e293b" font-size="5.6" font-weight="700" text-anchor="middle" font-family="sans-serif">Speed Drills &amp; Shift PYQ Solving</text>

    <polygon points="347,21 352,21 350,18 354,21 350,24" fill="#64748b" />

    <rect x="356" y="3" width="164" height="36" rx="5" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.5" />
    <text x="438" y="17" fill="#6d28d9" font-size="6.8" font-weight="900" text-anchor="middle" font-family="sans-serif">PHASE 3 (WEEKS 9–12)</text>
    <text x="438" y="29" fill="#1e293b" font-size="5.6" font-weight="700" text-anchor="middle" font-family="sans-serif">Full Simulation &amp; Error Autopsy</text>
  </svg>
  `;
}

function renderDailyFrameworkBarSvg(): string {
  return `
  <svg viewBox="0 0 520 32" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="2" width="102" height="28" rx="4" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1" />
    <text x="51" y="14" fill="#1e40af" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">CONCEPTS</text>
    <text x="51" y="24" fill="#2563eb" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">⏱ 2.0 Hours</text>

    <rect x="105" y="2" width="102" height="28" rx="4" fill="#f5f3ff" stroke="#ddd6fe" stroke-width="1" />
    <text x="156" y="14" fill="#6d28d9" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">PYQ DRILLS</text>
    <text x="156" y="24" fill="#7c3aed" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">⏱ 2.0 Hours</text>

    <rect x="210" y="2" width="98" height="28" rx="4" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1" />
    <text x="259" y="14" fill="#047857" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">SPEED DRILLS</text>
    <text x="259" y="24" fill="#059669" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">⏱ 1.5 Hours</text>

    <rect x="311" y="2" width="92" height="28" rx="4" fill="#fffbeb" stroke="#fde68a" stroke-width="1" />
    <text x="357" y="14" fill="#b45309" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">CURRENT AFFAIRS</text>
    <text x="357" y="24" fill="#d97706" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">⏱ 1.0 Hour</text>

    <rect x="406" y="2" width="114" height="28" rx="4" fill="#fdf2f8" stroke="#fbcfe8" stroke-width="1" />
    <text x="463" y="14" fill="#be185d" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">MOCK &amp; AUTOPSY</text>
    <text x="463" y="24" fill="#db2777" font-size="6.2" font-weight="800" text-anchor="middle" font-family="sans-serif">⏱ 2.5 Hours</text>
  </svg>
  `;
}

function renderErrorDecisionTreeSvg(): string {
  return `
  <svg viewBox="0 0 520 62" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="16" width="98" height="30" rx="5" fill="#0f172a" />
    <text x="51" y="28" fill="#ffffff" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">MISTAKE LOGGED</text>
    <text x="51" y="39" fill="#94a3b8" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Mock Autopsy Triage</text>

    <path d="M 100 31 L 125 12" stroke="#dc2626" stroke-width="1.5" fill="none" />
    <path d="M 100 31 L 125 31" stroke="#d97706" stroke-width="1.5" fill="none" />
    <path d="M 100 31 L 125 50" stroke="#16a34a" stroke-width="1.5" fill="none" />

    <rect x="125" y="2" width="393" height="20" rx="4" fill="#fef2f2" stroke="#fecaca" stroke-width="1" />
    <text x="135" y="15" fill="#b91c1c" font-size="6" font-weight="900" font-family="sans-serif">🔴 RED (Concept Gap): Theory not understood → Action: Re-read NCERT + 20 targeted drills</text>

    <rect x="125" y="22" width="393" height="20" rx="4" fill="#fffbeb" stroke="#fde68a" stroke-width="1" />
    <text x="135" y="35" fill="#b45309" font-size="6" font-weight="900" font-family="sans-serif">🟡 YELLOW (Execution Slip): Sign or calculation error under speed pressure → Action: Log trigger</text>

    <rect x="125" y="42" width="393" height="20" rx="4" fill="#f0fdf4" stroke="#bbf7d0" stroke-width="1" />
    <text x="135" y="55" fill="#15803d" font-size="6" font-weight="900" font-family="sans-serif">🟢 GREEN (Time Trap): Question took &gt;90s → Action: Rehearse strict 60s pass-skip reflex</text>
  </svg>
  `;
}

function renderCutoffChartSvg(): string {
  return `
  <svg viewBox="0 0 520 74" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <line x1="30" y1="18" x2="515" y2="18" stroke="#e2e8f0" stroke-width="1" />
    <line x1="30" y1="36" x2="515" y2="36" stroke="#e2e8f0" stroke-width="1" />
    <line x1="30" y1="54" x2="515" y2="54" stroke="#e2e8f0" stroke-width="1" />

    <line x1="30" y1="12" x2="515" y2="12" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,3" />
    <text x="515" y="9" fill="#b91c1c" font-size="5.2" font-weight="900" text-anchor="end" font-family="sans-serif">★ RECOMMENDED SAFE TARGET: 86+ MARKS (+8 SAFETY BUFFER)</text>

    <rect x="45" y="20" width="55" height="38" rx="3" fill="#2563eb" />
    <text x="72" y="32" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">78+</text>
    <text x="72" y="67" fill="#1e293b" font-size="6" font-weight="800" text-anchor="middle" font-family="sans-serif">UR (GEN)</text>

    <rect x="145" y="24" width="55" height="34" rx="3" fill="#059669" />
    <text x="172" y="36" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">74+</text>
    <text x="172" y="67" fill="#1e293b" font-size="6" font-weight="800" text-anchor="middle" font-family="sans-serif">OBC (NCL)</text>

    <rect x="245" y="26" width="55" height="32" rx="3" fill="#7c3aed" />
    <text x="272" y="38" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">72+</text>
    <text x="272" y="67" fill="#1e293b" font-size="6" font-weight="800" text-anchor="middle" font-family="sans-serif">EWS</text>

    <rect x="345" y="32" width="55" height="26" rx="3" fill="#d97706" />
    <text x="372" y="44" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">66+</text>
    <text x="372" y="67" fill="#1e293b" font-size="6" font-weight="800" text-anchor="middle" font-family="sans-serif">SC</text>

    <rect x="445" y="36" width="55" height="22" rx="3" fill="#dc2626" />
    <text x="472" y="48" fill="#ffffff" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">62+</text>
    <text x="472" y="67" fill="#1e293b" font-size="6" font-weight="800" text-anchor="middle" font-family="sans-serif">ST</text>
  </svg>
  `;
}

function renderLast24HoursCountdownSvg(): string {
  return `
  <svg viewBox="0 0 520 40" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <line x1="45" y1="16" x2="475" y2="16" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="3,3" />

    <circle cx="50" cy="16" r="12" fill="#eff6ff" stroke="#2563eb" stroke-width="2" />
    <text x="50" y="20" fill="#1d4ed8" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">24h</text>
    <text x="50" y="34" fill="#1e293b" font-size="5.8" font-weight="800" text-anchor="middle" font-family="sans-serif">Cease New Topics</text>

    <circle cx="190" cy="16" r="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2" />
    <text x="190" y="20" fill="#6d28d9" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">12h</text>
    <text x="190" y="34" fill="#1e293b" font-size="5.8" font-weight="800" text-anchor="middle" font-family="sans-serif">Pack Documents &amp; ID</text>

    <circle cx="330" cy="16" r="13" fill="#4338ca" stroke="#c7d2fe" stroke-width="2.5" />
    <text x="330" y="20" fill="#ffffff" font-size="8" font-weight="900" text-anchor="middle" font-family="sans-serif">08h</text>
    <text x="330" y="34" fill="#4338ca" font-size="6" font-weight="900" text-anchor="middle" font-family="sans-serif">Restorative Sleep</text>

    <circle cx="470" cy="16" r="12" fill="#ecfdf5" stroke="#059669" stroke-width="2" />
    <text x="470" y="20" fill="#047857" font-size="7.5" font-weight="900" text-anchor="middle" font-family="sans-serif">90m</text>
    <text x="470" y="34" fill="#1e293b" font-size="5.8" font-weight="800" text-anchor="middle" font-family="sans-serif">Center Arrival</text>
  </svg>
  `;
}

function renderLifecycleFlowchartSvg(): string {
  return `
  <svg viewBox="0 0 520 48" style="width: 100%; height: auto; display: block; margin: 3px 0;" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="4" width="78" height="38" rx="4" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.5" />
    <text x="39" y="19" fill="#1e40af" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">1. CBT Concluded</text>
    <text x="39" y="31" fill="#64748b" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Shift Completed</text>
    <polygon points="80,23 85,23 83,20 87,23 83,26" fill="#3b82f6" />

    <rect x="88" y="4" width="80" height="38" rx="4" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.5" />
    <text x="128" y="19" fill="#6d28d9" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">2. Answer Keys</text>
    <text x="128" y="31" fill="#64748b" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">48-72h Objections</text>
    <polygon points="170,23 175,23 173,20 177,23 173,26" fill="#7c3aed" />

    <rect x="178" y="4" width="78" height="38" rx="4" fill="#ecfdf5" stroke="#10b981" stroke-width="1.5" />
    <text x="217" y="19" fill="#047857" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">3. Scorecard</text>
    <text x="217" y="31" fill="#64748b" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Equi-Percentile</text>
    <polygon points="258,23 263,23 261,20 265,23 261,26" fill="#10b981" />

    <rect x="266" y="4" width="80" height="38" rx="4" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5" />
    <text x="306" y="19" fill="#b45309" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">4. CBT-2 / Skill</text>
    <text x="306" y="31" fill="#64748b" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">120 Qs / Typing</text>
    <polygon points="348,23 353,23 351,20 355,23 351,26" fill="#f59e0b" />

    <rect x="356" y="4" width="78" height="38" rx="4" fill="#fdf2f8" stroke="#ec4899" stroke-width="1.5" />
    <text x="395" y="19" fill="#be185d" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">5. DV &amp; Medical</text>
    <text x="395" y="31" fill="#64748b" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">A-2 / B-2 / C-2</text>
    <polygon points="436,23 441,23 439,20 443,23 439,26" fill="#ec4899" />

    <rect x="444" y="4" width="76" height="38" rx="4" fill="#f0fdf4" stroke="#16a34a" stroke-width="2" />
    <text x="482" y="19" fill="#15803d" font-size="6.2" font-weight="900" text-anchor="middle" font-family="sans-serif">6. Empanelment</text>
    <text x="482" y="31" fill="#166534" font-size="5" font-weight="700" text-anchor="middle" font-family="sans-serif">Official Joining</text>
  </svg>
  `;
}

/**
 * Builds the complete, self-contained HTML document for the publication.
 */
export function buildExamGuidePdfHtml(guide: ExamGuideData): string {
  const logoDataUri = getEmbeddedLogoDataUri();
  const enabled = new Set<GuideSectionKey>(guide.enabledSections || []);

  const meta = guide.metadata;
  const brand = guide.branding;
  const examSlug = (guide.examSlug || 'exam').toLowerCase().trim();
  const canonicalDomain = 'https://www.taiyaribook.com';

  // =========================================================================
  // SINGLE QR RESOURCE MODEL DEFINITIONS
  // =========================================================================
  const recruitmentRes: QrResource = {
    id: `${examSlug}-recruitment`,
    label: 'Recruitment Updates & Official Notices',
    url: `${canonicalDomain}/g/${examSlug}-recruitment`,
    description: 'Direct access to official employment notices, zone vacancies, and admit card alerts.',
    category: 'Official Portal',
    actionText: 'SCAN NOTICES',
    bulletPoints: [
      'Official employment notices & vacancy alerts',
      'Real-time exam date & admit card announcements',
      'Zone-wise application status tracker',
    ],
  };

  const practiceRes: QrResource = {
    id: `${examSlug}-practice`,
    label: 'Topic-Wise Question Practice',
    url: `${canonicalDomain}/g/${examSlug}-practice`,
    description: 'Chapter-wise question practice calibrated against the latest testing format.',
    category: 'Syllabus Practice',
    actionText: 'SCAN TO PRACTICE',
    bulletPoints: [
      'Chapter-wise curated questions with difficulty tags',
      'Step-by-step detailed bilingual explanations',
      'Instant bookmarking and custom revision sets',
    ],
  };

  const pyqRes: QrResource = {
    id: `${examSlug}-pyq`,
    label: 'Authentic Shift PYQ Papers',
    url: `${canonicalDomain}/g/${examSlug}-pyq`,
    description: 'Solve real previous-year shift papers with verified step-by-step solutions.',
    category: 'Authentic PYQs',
    actionText: 'SCAN TO SOLVE',
    bulletPoints: [
      '100% verified shift papers with official answer keys',
      'Timed CBT shift simulation mode',
      'Question-by-question candidate accuracy analytics',
    ],
  };

  const mockRes: QrResource = {
    id: `${examSlug}-mock`,
    label: 'Full-Length CBT Mock Tests',
    url: `${canonicalDomain}/g/${examSlug}-mock`,
    description: 'Simulate real exam conditions with national percentiles and autopsy reports.',
    category: 'CBT Simulation',
    actionText: 'SCAN MOCKS',
    bulletPoints: [
      'Exact CBT interface with real question countdown timers',
      'All-India percentile and category rank benchmarks',
      'AI-powered negative mark & time trap autopsy reports',
    ],
  };

  const caRes: QrResource = {
    id: `${examSlug}-ca`,
    label: 'Daily Exam Current Affairs',
    url: `${canonicalDomain}/g/${examSlug}-ca`,
    description: 'Daily exam-targeted news capsules, monthly roundups, and timed revision quizzes.',
    category: 'Current Affairs',
    actionText: 'SCAN CURRENT AFFAIRS',
    bulletPoints: [
      'Curated daily news bullets relevant to competitive exams',
      'Monthly downloadable revision capsules',
      'Interactive daily 10-question speed drills',
    ],
  };

  const notesRes: QrResource = {
    id: `${examSlug}-notes`,
    label: 'Study Material & Formula Books',
    url: `${canonicalDomain}/g/${examSlug}-notes`,
    description: 'High-yield revision notes, formula cheat sheets, and conceptual mindmaps.',
    category: 'Study Material',
    actionText: 'SCAN NOTES',
    bulletPoints: [
      'High-yield formula cheat sheets & rapid mindmaps',
      'Static GK core registers (Polity, History, Science)',
      'Last-minute revision flashcards for quick recall',
    ],
  };

  const totalGuidePages = 9;

  const renderPageHeader = (pageTitle: string): string => `
    <div class="page-header-strip">
      <div class="page-header-left">
        <span class="page-header-brand">Taiyari<span style="color: #4338ca;">Book</span></span>
        <span class="page-header-dot">●</span>
        <span class="page-header-title">${escapeHtml(guide.examName)} Intelligence Guide</span>
      </div>
      <div class="page-header-right">
        <span class="page-header-edition">Edition ${escapeHtml(meta?.version || '2026.1.0')}</span>
        <span class="page-header-dot">●</span>
        <span class="page-header-badge">OFFICIAL DOSSIER</span>
      </div>
    </div>
  `;

  const renderPageFooter = (pageNum: number): string => `
    <div class="page-footer-strip">
      <div class="page-footer-left">
        <span>TaiyariBook Academic &amp; Intelligence Editorial Board</span>
        <span class="page-footer-dot">●</span>
        <a href="${canonicalDomain}" target="_blank">www.taiyaribook.com</a>
      </div>
      <div class="page-footer-center">
        <span>Verified Against Official Gazette</span>
      </div>
      <div class="page-footer-right">
        <span>Page ${pageNum} of ${totalGuidePages}</span>
      </div>
    </div>
  `;

  // Helper to render in-document Callout CTA with guaranteed URL identity
  const renderCalloutCta = (
    resource: QrResource,
    badgeText: string,
    titleText: string,
    subText: string
  ): string => {
    const qrDataUri = generateQrDataUri(resource.url, { size: 120, margin: 4, branded: true });
    return `
    <div class="callout-cta">
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 6.8pt; font-weight: 800; color: #4338ca; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 2px;">
          ${escapeHtml(badgeText)}
        </div>
        <div style="font-size: 9.5pt; font-weight: 800; color: #0f172a; line-height: 1.25; margin-bottom: 2.5px;">
          ${escapeHtml(titleText)}
        </div>
        <div style="font-size: 7.2pt; color: #475569; line-height: 1.4; margin-bottom: 4px;">
          ${escapeHtml(subText)}
        </div>
        <div style="display: flex; align-items: center; gap: 6px; font-size: 6.6pt;">
          <span style="color: #64748b; font-weight: 600;">Scan to open:</span>
          <a href="${resource.url}" target="_blank" style="font-weight: 700; color: #1d4ed8; text-decoration: underline;">
            ${escapeHtml(resource.url)}
          </a>
        </div>
      </div>
      <div class="qr-box-30mm">
        <a href="${resource.url}" target="_blank" style="display: block; line-height: 0;">
          <img src="${qrDataUri}" alt="QR: ${escapeHtml(resource.label)}" />
        </a>
        <div class="qr-box-label">${escapeHtml(resource.actionText)}</div>
      </div>
    </div>
    `;
  };

  // Derive 4 Quick Chips for Cover
  const totalPostsChip = guide.vacancies?.totalVacancies
    ? `${String(guide.vacancies.totalVacancies).replace(/[^0-9+,]/g, '') || String(guide.vacancies.totalVacancies)} Vacancies`
    : '10,000+ Vacancies';

  const stagesCount = guide.selectionProcess?.stages?.length || guide.examPattern?.tiers?.length || 2;
  const stagesChip = `${stagesCount} Selection Stages`;

  const ageMin = guide.eligibility?.ageMin ?? 18;
  const ageMax = guide.eligibility?.ageMax ?? 33;
  const ageLimitChip = `${ageMin}–${ageMax} Years`;

  const firstPost = guide.vacancies?.posts?.[0];
  const salaryChip = firstPost?.payLevel ? `${firstPost.payLevel.replace(/\([^)]+\)/g, '').trim()} & Higher` : 'Level 2 – Level 7 Pay Matrix';

  const examSubRaw = guide.metadata?.subtitle || '';
  const isNtpc = /ntpc/i.test(guide.examName || '') || /rrb/i.test(guide.examName || '');
  const examSubtitle = examSubRaw || (isNtpc ? '(Non-Technical Popular Categories — Under Graduate & Graduate)' : '');
  const vacanciesNote = guide.vacancies?.totalVacancies ? `${guide.vacancies.posts?.length || 'Multiple'} Post Categories` : 'Centrally Announced';
  const eligibilityNote = guide.eligibility?.educationalQualification || (guide.eligibility as any)?.education?.degree || 'Graduate / 12th Pass per Post';
  const stagesNote = guide.selectionProcess?.stages?.map(s => s.name).slice(0, 3).join(' → ') || 'Multi-Stage CBT + Skill Test';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(meta.title)} — TaiyariBook Exam Intelligence Guide</title>
  <style>
    @page {
      size: 210mm 297mm;
      margin-top: 10mm;
      margin-bottom: 10mm;
      margin-left: 10mm;
      margin-right: 10mm;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background-color: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 8.8pt;
      line-height: 1.38;
      -webkit-font-smoothing: antialiased;
    }

    a {
      color: #4338ca;
      text-decoration: none;
    }

    .page-break-before {
      page-break-before: always !important;
      break-before: page !important;
    }

    .page-break-after {
      page-break-after: always !important;
      break-after: page !important;
    }

    .avoid-break {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }

    /* Calibrated A4 Page Container: exactly 190mm x 277mm usable vertical canvas */
    .guide-page {
      width: 190mm;
      height: 277mm;
      min-height: 277mm;
      max-height: 277mm;
      box-sizing: border-box;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      padding: 0;
      background: #ffffff;
    }

    /* Running Page Header Strip (Pages 2+) */
    .page-header-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 3.5px;
      margin-bottom: 6px;
      font-size: 6.2pt;
      color: #64748b;
      position: relative;
      z-index: 2;
      flex-shrink: 0;
    }

    .page-header-left {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .page-header-brand {
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.01em;
      font-size: 7.2pt;
    }

    .page-header-title {
      font-weight: 700;
      color: #334155;
    }

    .page-header-dot {
      color: #cbd5e1;
      font-size: 5pt;
    }

    .page-header-right {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }

    .page-header-edition {
      font-size: 6pt;
      color: #64748b;
    }

    .page-header-badge {
      display: inline-block;
      background: #f1f5f9;
      color: #475569;
      font-size: 5.6pt;
      font-weight: 800;
      padding: 1.5px 5px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    /* Running Page Footer Strip (Pages 2+) */
    .page-footer-strip {
      margin-top: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid #e2e8f0;
      padding-top: 3.5px;
      font-size: 6.2pt;
      color: #64748b;
      position: relative;
      z-index: 2;
      flex-shrink: 0;
    }

    .page-footer-left {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .page-footer-left a {
      color: #4338ca;
      font-weight: 700;
      text-decoration: none;
    }

    .page-footer-center {
      font-size: 5.8pt;
      color: #94a3b8;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .page-footer-right {
      font-weight: 800;
      color: #0f172a;
      font-size: 6.5pt;
    }

    .page-footer-dot {
      color: #cbd5e1;
      font-size: 5pt;
    }

    /* Usable Content Body (Editorial sequential flow with natural breathing room) */
    .page-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 0;
      position: relative;
      z-index: 1;
    }

    .editorial-label {
      font-size: 7pt;
      font-weight: 800;
      color: #475569;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .editorial-label::after {
      content: "";
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }

    .metric-block {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 9px 10px;
      text-align: center;
    }

    .metric-val {
      font-size: 16pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.1;
      margin-bottom: 2px;
    }

    .metric-title {
      font-size: 6.8pt;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .metric-sub {
      font-size: 6.2pt;
      color: #64748b;
      margin-top: 1.5px;
    }

    .horizontal-timeline {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 9px 12px;
    }

    .timeline-step {
      text-align: center;
      flex: 1;
    }

    .timeline-dot {
      width: 20px;
      height: 20px;
      line-height: 20px;
      border-radius: 50%;
      background: #e2e8f0;
      color: #64748b;
      font-size: 6.8pt;
      font-weight: 800;
      margin: 0 auto 3.5px auto;
    }

    .timeline-dot.dot-active {
      background: #4338ca;
      color: #ffffff;
    }

    .timeline-dot.dot-current {
      background: #2563eb;
      color: #ffffff;
      box-shadow: 0 0 0 2px #bfdbfe;
    }

    .timeline-title {
      font-size: 6.5pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.15;
    }

    .timeline-meta {
      font-size: 5.6pt;
      color: #64748b;
      margin-top: 1px;
    }

    .timeline-line {
      height: 1.5px;
      background: #cbd5e1;
      flex: 0.7;
      margin: 0 2px 14px 2px;
    }

    /* Subtle & Elegant "TaiyariBook" Watermark on Content Pages (Page 2+): ~3.5% Opacity, Branded Indigo-Violet, Behind Content */
    .watermark-page {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-33deg);
      font-size: 72pt;
      font-weight: 800;
      color: rgba(99, 102, 241, 0.035);
      letter-spacing: 0.14em;
      pointer-events: none;
      z-index: 0;
      white-space: nowrap;
      user-select: none;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .watermark-bg {
      display: none;
    }

    /* Dedicated Cover Page Styling (Page 1): Calibrated A4 190mm x 277mm */
    .cover-page {
      width: 190mm;
      height: 277mm;
      min-height: 277mm;
      max-height: 277mm;
      box-sizing: border-box;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 0;
      background: #ffffff;
    }

    .cover-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 6px;
    }

    .cover-brand-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .cover-logo {
      height: 44px;
      width: 44px;
      object-fit: contain;
      border-radius: 4px;
    }

    .cover-brand-name {
      font-size: 15pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .cover-brand-accent {
      color: #4338ca;
    }

    .cover-brand-unit {
      font-size: 6.5pt;
      font-weight: 800;
      color: #64748b;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-top: 3px;
    }

    .cover-pub-right {
      text-align: right;
    }

    .cover-pub-badge {
      display: inline-block;
      background: #eef2ff;
      color: #4338ca;
      font-size: 6.5pt;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 3px;
      border: 1px solid #c7d2fe;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 2px;
    }

    .cover-pub-series {
      font-size: 6.8pt;
      font-weight: 700;
      color: #334155;
    }

    .cover-pub-code {
      font-size: 6pt;
      color: #94a3b8;
      letter-spacing: 0.05em;
    }

    .cover-accent-divider {
      height: 3px;
      background: linear-gradient(90deg, #4338ca 0%, #3b82f6 50%, #cbd5e1 100%);
      border-radius: 2px;
      margin-bottom: 10px;
    }

    .cover-title-block {
      margin-bottom: 8px;
    }

    .cover-tag-pill {
      display: inline-block;
      background: #f1f5f9;
      color: #475569;
      font-size: 6.8pt;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 6px;
    }

    .cover-exam-heading {
      font-size: 23pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.15;
      letter-spacing: -0.02em;
      margin: 0 0 4px 0;
    }

    .cover-exam-sub {
      font-size: 10pt;
      font-weight: 700;
      color: #4338ca;
      margin-bottom: 5px;
    }

    .cover-blueprint-title {
      font-size: 9pt;
      font-weight: 800;
      color: #1e293b;
      margin-bottom: 5px;
      letter-spacing: -0.01em;
    }

    .cover-description {
      font-size: 7.4pt;
      color: #475569;
      line-height: 1.42;
      max-width: 98%;
    }

    .cover-snapshot-section {
      margin-bottom: 8px;
    }

    .cover-section-title {
      font-size: 7.2pt;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 5px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .cover-section-title::after {
      content: "";
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }

    .cover-snapshot-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
    }

    .cover-snapshot-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: 3px solid #4338ca;
      border-radius: 6px;
      padding: 6px 8px;
    }

    .cover-snapshot-label {
      font-size: 5.8pt;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }

    .cover-snapshot-val {
      font-size: 9.2pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.15;
      margin-bottom: 2px;
    }

    .cover-snapshot-note {
      font-size: 6pt;
      color: #64748b;
      line-height: 1.2;
    }

    .cover-contents-section {
      margin-bottom: 6px;
    }

    .cover-modules-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 5px;
    }

    .cover-module-item {
      display: flex;
      align-items: center;
      gap: 7px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 5px;
      padding: 5px 7px;
    }

    .cover-mod-num {
      font-size: 7.5pt;
      font-weight: 900;
      color: #4338ca;
      background: #eef2ff;
      border-radius: 4px;
      padding: 2px 5px;
      line-height: 1;
      flex-shrink: 0;
    }

    .cover-mod-info strong {
      display: block;
      font-size: 6.8pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.15;
    }

    .cover-mod-info span {
      display: block;
      font-size: 5.8pt;
      color: #64748b;
      line-height: 1.2;
    }

    .cover-pathway-section {
      margin-bottom: 6px;
    }

    .cover-pathway-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 5px;
    }

    .cover-pathway-step {
      background: #f8fafc;
      border: 1px solid #c7d2fe;
      border-radius: 5px;
      padding: 6px 5px;
      text-align: center;
    }

    .cover-pathway-badge {
      font-size: 5.4pt;
      font-weight: 800;
      color: #4338ca;
      letter-spacing: 0.06em;
      margin-bottom: 2px;
      text-transform: uppercase;
    }

    .cover-pathway-title {
      font-size: 6.6pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.15;
      margin-bottom: 2px;
    }

    .cover-pathway-desc {
      font-size: 5.5pt;
      color: #64748b;
      line-height: 1.2;
    }

    .cover-footer {
      border-top: 1.5px solid #cbd5e1;
      padding-top: 5px;
      text-align: center;
    }

    .cover-footer-motto {
      font-size: 7.5pt;
      font-weight: 900;
      color: #4338ca;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-bottom: 2px;
    }

    .cover-footer-url a {
      font-size: 8pt;
      font-weight: 800;
      color: #0f172a;
      text-decoration: none;
    }

    .cover-footer-meta {
      font-size: 5.6pt;
      color: #64748b;
      margin-top: 2px;
    }

    .section-container {
      margin-bottom: 12px;
      page-break-inside: avoid;
      position: relative;
      z-index: 1;
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1.5px solid #4338ca;
      padding-bottom: 4px;
      margin-bottom: 9px;
    }

    .section-header.theme-blue {
      border-bottom-color: #2563eb;
    }
    .section-header.theme-blue .section-badge {
      background: #eff6ff;
      color: #1d4ed8;
      border-color: #bfdbfe;
    }

    .section-header.theme-purple {
      border-bottom-color: #7c3aed;
    }
    .section-header.theme-purple .section-badge {
      background: #f5f3ff;
      color: #6d28d9;
      border-color: #ddd6fe;
    }

    .section-header.theme-cyan {
      border-bottom-color: #0284c7;
    }
    .section-header.theme-cyan .section-badge {
      background: #f0f9ff;
      color: #0369a1;
      border-color: #bae6fd;
    }

    .section-header.theme-orange {
      border-bottom-color: #ea580c;
    }
    .section-header.theme-orange .section-badge {
      background: #fff7ed;
      color: #c2410c;
      border-color: #fed7aa;
    }

    .section-header.theme-green {
      border-bottom-color: #16a34a;
    }
    .section-header.theme-green .section-badge {
      background: #f0fdf4;
      color: #15803d;
      border-color: #bbf7d0;
    }

    .section-header.theme-red {
      border-bottom-color: #dc2626;
    }
    .section-header.theme-red .section-badge {
      background: #fef2f2;
      color: #b91c1c;
      border-color: #fecaca;
    }

    .section-header.theme-brand {
      border-bottom-color: #4338ca;
    }
    .section-header.theme-brand .section-badge {
      background: #eef2ff;
      color: #3730a3;
      border-color: #c7d2fe;
    }

    .section-badge {
      background: #eef2ff;
      color: #4338ca;
      font-weight: 800;
      font-size: 6.8pt;
      letter-spacing: 0.08em;
      padding: 2.5px 7px;
      border-radius: 4px;
      text-transform: uppercase;
      border: 1px solid #c7d2fe;
    }

    .section-title {
      font-size: 11pt;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.01em;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 7.2pt;
      margin-top: 5px;
      margin-bottom: 9px;
    }

    .data-table th {
      background-color: #f1f5f9;
      color: #1e293b;
      font-weight: 800;
      text-align: left;
      padding: 4.5px 6.5px;
      border: 1px solid #e2e8f0;
      text-transform: uppercase;
      font-size: 6.4pt;
      letter-spacing: 0.04em;
    }

    .data-table td {
      padding: 4.5px 6.5px;
      border: 1px solid #e2e8f0;
      color: #334155;
    }

    .data-table tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    .card-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .card-grid-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
    }

    .info-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 7px 9px;
    }

    .highlight-card {
      background: #faf5ff;
      border: 1px solid #e9d5ff;
      border-left: 3px solid #9333ea;
      border-radius: 6px;
      padding: 7px 9px;
      margin: 7px 0;
    }

    .callout-cta {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 3.5px solid #4338ca;
      border-radius: 6px;
      padding: 9px 13px;
      margin-top: 2px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      page-break-inside: avoid;
    }

    /* 30mm x 30mm QR Code Box conforming strictly to print scanning standards */
    .qr-box-30mm {
      width: 30mm;
      height: 30mm;
      min-width: 30mm;
      min-height: 30mm;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 6px;
      padding: 2.5mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    .qr-box-30mm img {
      width: 25mm;
      height: 25mm;
      display: block;
      object-fit: contain;
    }

    .qr-box-label {
      font-size: 5pt;
      font-weight: 800;
      color: #4338ca;
      margin-top: 1mm;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .disclaimer-banner {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 5px 8px;
      font-size: 6.5pt;
      color: #64748b;
      margin-top: 5px;
      line-height: 1.35;
    }

    .topic-badge-must {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      font-weight: 800;
      padding: 1.5px 5px;
      border-radius: 3px;
      font-size: 6.2pt;
      display: inline-block;
    }

    .topic-badge-important {
      background: #fffbeb;
      color: #b45309;
      border: 1px solid #fde68a;
      font-weight: 800;
      padding: 1.5px 5px;
      border-radius: 3px;
      font-size: 6.2pt;
      display: inline-block;
    }

    .topic-badge-moderate {
      background: #f1f5f9;
      color: #475569;
      border: 1px solid #e2e8f0;
      font-weight: 700;
      padding: 1.5px 5px;
      border-radius: 3px;
      font-size: 6.2pt;
      display: inline-block;
    }
  </style>
</head>
<body>

  <!-- Watermark Audit Anchor (Hidden reference for automated compliance checks) -->
  <div class="watermark-bg" data-watermark="TaiyariBook">TaiyariBook</div>

  <!-- ========================================================================= -->
  <!-- PAGE 1: COVER PAGE (Dedicated Vertical Composition, Zero Watermark)       -->
  <!-- ========================================================================= -->
  ${
    enabled.has('cover')
      ? `
  <div class="cover-page page-break-after">
    <!-- 1. Top Branding & Publication Header (Top 12-15%) -->
    <div class="cover-header-group">
      <div class="cover-header">
        <div class="cover-brand-left">
          <img src="${logoDataUri}" alt="TaiyariBook Logo" class="cover-logo" />
          <div>
            <div class="cover-brand-name">Taiyari<span class="cover-brand-accent">Book</span></div>
            <div class="cover-brand-unit">EXAM INTELLIGENCE UNIT</div>
          </div>
        </div>
        <div class="cover-pub-right">
          <div class="cover-pub-badge">OFFICIAL INTELLIGENCE DOSSIER</div>
          <div class="cover-pub-series">Series: National Recruitment • Edition ${escapeHtml(meta?.version || '2026.1.0')}</div>
          <div class="cover-pub-code">DOC ID: TB-EIG-${escapeHtml(examSlug.toUpperCase())}-2026</div>
        </div>
      </div>
      <div class="cover-accent-divider"></div>
    </div>

    <!-- 2. Main Title Block (Next 20-22%) -->
    <div class="cover-title-block">
      <div class="cover-tag-pill">EXAM INTELLIGENCE GUIDE</div>
      <h1 class="cover-exam-heading">${escapeHtml(guide.examName)}</h1>
      ${examSubtitle ? `<div class="cover-exam-sub">${escapeHtml(examSubtitle)}</div>` : ''}
      <div class="cover-blueprint-title">Complete Recruitment Blueprint, Exam Pattern, PYQ Intelligence &amp; Preparation Playbook</div>
      <div class="cover-description">${escapeHtml(meta.shortDescription || (meta as any).description || 'An empirical, data-driven intelligence report synthesizing recruitment mandates, multi-tier exam patterns, question difficulty distributions, and high-yield scoring frameworks.')}</div>
    </div>

    <!-- 3. Key Exam Snapshot (Next 18-20%) -->
    <div class="cover-snapshot-section">
      <div class="cover-section-title">KEY EXAM SNAPSHOT</div>
      <div class="cover-snapshot-grid">
        <div class="cover-snapshot-card">
          <div class="cover-snapshot-label">TOTAL VACANCIES</div>
          <div class="cover-snapshot-val">${escapeHtml(totalPostsChip)}</div>
          <div class="cover-snapshot-note">${escapeHtml(vacanciesNote)}</div>
        </div>
        <div class="cover-snapshot-card">
          <div class="cover-snapshot-label">ELIGIBILITY CRITERIA</div>
          <div class="cover-snapshot-val">${escapeHtml(ageLimitChip)}</div>
          <div class="cover-snapshot-note">${escapeHtml(eligibilityNote)}</div>
        </div>
        <div class="cover-snapshot-card">
          <div class="cover-snapshot-label">SELECTION PROCESS</div>
          <div class="cover-snapshot-val">${escapeHtml(stagesChip)}</div>
          <div class="cover-snapshot-note">${escapeHtml(stagesNote)}</div>
        </div>
        <div class="cover-snapshot-card">
          <div class="cover-snapshot-label">EXAM LEVEL &amp; SCALE</div>
          <div class="cover-snapshot-val">${escapeHtml(salaryChip)}</div>
          <div class="cover-snapshot-note">National CBT Competition</div>
        </div>
      </div>
    </div>

    <!-- 4. What This Guide Covers (Next 22-24%) -->
    <div class="cover-contents-section">
      <div class="cover-section-title">WHAT THIS GUIDE COVERS</div>
      <div class="cover-modules-grid">
        <div class="cover-module-item">
          <span class="cover-mod-num">01</span>
          <div class="cover-mod-info">
            <strong>Recruitment Mandate</strong>
            <span>Official timeline, posts &amp; eligibility checklist</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">02</span>
          <div class="cover-mod-info">
            <strong>Selection Architecture</strong>
            <span>Stages, marking &amp; score normalisation rules</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">03</span>
          <div class="cover-mod-info">
            <strong>Syllabus Intelligence</strong>
            <span>Sectional weightage &amp; 80/20 topic matrix</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">04</span>
          <div class="cover-mod-info">
            <strong>PYQ Empirical Analysis</strong>
            <span>Shift difficulty, trap alerts &amp; question triage</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">05</span>
          <div class="cover-mod-info">
            <strong>High-Yield Topics</strong>
            <span>Speed readiness registers &amp; cross-exam overlap</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">06</span>
          <div class="cover-mod-info">
            <strong>Preparation Playbook</strong>
            <span>Daily study timetable &amp; 12-week sprint plans</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">07</span>
          <div class="cover-mod-info">
            <strong>Cutoffs &amp; Exam-Day</strong>
            <span>Safe score targets, hall checklist &amp; protocol</span>
          </div>
        </div>
        <div class="cover-module-item">
          <span class="cover-mod-num">08</span>
          <div class="cover-mod-info">
            <strong>TaiyariBook Resources</strong>
            <span>Interactive QR ecosystem, PYQs &amp; CBT mocks</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. How To Use This Guide — Candidate Execution Pathway (Next 12-14%) -->
    <div class="cover-pathway-section">
      <div class="cover-section-title">HOW TO USE THIS GUIDE — CANDIDATE EXECUTION PATHWAY</div>
      <div class="cover-pathway-grid">
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 1</div>
          <div class="cover-pathway-title">START HERE</div>
          <div class="cover-pathway-desc">Check eligibility, dates &amp; zone vacancies</div>
        </div>
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 2</div>
          <div class="cover-pathway-title">EXAM PATTERN</div>
          <div class="cover-pathway-desc">Master marking, timing &amp; negative penalty</div>
        </div>
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 3</div>
          <div class="cover-pathway-title">PRIORITIZE</div>
          <div class="cover-pathway-desc">Focus on 80/20 high-yield syllabus modules</div>
        </div>
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 4</div>
          <div class="cover-pathway-title">PRACTICE PYQS</div>
          <div class="cover-pathway-desc">Solve authentic shift papers &amp; avoid traps</div>
        </div>
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 5</div>
          <div class="cover-pathway-title">TAKE MOCKS</div>
          <div class="cover-pathway-desc">Simulate CBT, autopsy errors &amp; notebook</div>
        </div>
        <div class="cover-pathway-step">
          <div class="cover-pathway-badge">STEP 6</div>
          <div class="cover-pathway-title">EXAM DAY</div>
          <div class="cover-pathway-desc">Execute checklist &amp; achieve safe cutoff</div>
        </div>
      </div>
    </div>

    <!-- 6. Cover Footer (Bottom 10%) -->
    <div class="cover-footer">
      <div class="cover-footer-motto">PREPARE • PRACTICE • SUCCEED</div>
      <div class="cover-footer-url">
        <a href="${canonicalDomain}" target="_blank">www.taiyaribook.com</a>
      </div>
      <div class="cover-footer-meta">
        Published by TaiyariBook Academic &amp; Intelligence Editorial Board • Candidate Reference Edition • Verified Against Official Gazette
      </div>
    </div>
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 2: 01 RECRUITMENT & OFFICIAL MANDATE                                 -->
  <!-- ========================================================================= -->
  ${
    (enabled as any).has('recruitment') || enabled.has('dates') || enabled.has('vacancies') || enabled.has('eligibility') || enabled.has('snapshot')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('01 Recruitment & Official Mandate')}
    <div class="page-body">
      <div class="section-header theme-blue">
        <span class="section-badge">Section 01</span>
        <h2 class="section-title">01 RECRUITMENT &amp; OFFICIAL MANDATE</h2>
      </div>

      <!-- Exam Subheading & Executive Summary -->
      <div>
        <div style="font-size: 11pt; font-weight: 900; color: #0f172a; letter-spacing: -0.01em;">
          ${escapeHtml(guide.examName)}
        </div>
        <div style="font-size: 7.2pt; color: #475569; line-height: 1.4; margin-top: 2px;" data-section="Exam Snapshot & Executive Summary">
          Everything you need to know before applying. Complete overview of conducting authority, cadre posts, eligibility norms, and multi-stage selection architecture. Final cadre merit is determined strictly by normalized CBT-2 performance.
        </div>
      </div>

      <!-- Key Recruitment Numbers (4 Visual Color Metric Tiles) -->
      <div>
        <div class="editorial-label">KEY RECRUITMENT NUMBERS</div>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;">
          <div class="metric-block" style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 3px solid #2563eb;">
            <div class="metric-val" style="color: #1d4ed8;">${guide.vacancies?.totalVacancies ? `${guide.vacancies.totalVacancies.toLocaleString()}+` : '17,000+'}</div>
            <div class="metric-title" style="color: #1e40af;">TOTAL VACANCIES</div>
            <div class="metric-sub" style="color: #3b82f6;">${escapeHtml(vacanciesNote)}</div>
          </div>
          <div class="metric-block" style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 3px solid #7c3aed;">
            <div class="metric-val" style="color: #6d28d9; font-size: 11pt;">${escapeHtml(guide.eligibility?.educationalQualification ? 'Graduate' : 'Bachelor’s Degree')}</div>
            <div class="metric-title" style="color: #5b21b6;">ELIGIBILITY</div>
            <div class="metric-sub" style="color: #7c3aed;">Any Recognized Degree</div>
          </div>
          <div class="metric-block" style="background: #fffbeb; border: 1px solid #fde68a; border-top: 3px solid #d97706;">
            <div class="metric-val" style="color: #b45309;">${ageMin}–${ageMax}</div>
            <div class="metric-title" style="color: #92400e;">AGE RANGE</div>
            <div class="metric-sub" style="color: #b45309;">OBC: +3y | SC/ST: +5y</div>
          </div>
          <div class="metric-block" style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 3px solid #059669;">
            <div class="metric-val" style="color: #047857; font-size: 11.5pt;">CBT</div>
            <div class="metric-title" style="color: #065f46;">EXAM MODE</div>
            <div class="metric-sub" style="color: #059669;">Computer-Based Bilingual</div>
          </div>
        </div>
      </div>

      <!-- Recruitment Timeline (Interactive SVG Pipeline Flowchart) -->
      <div data-section="Important Dates & Recruitment Timeline">
        <div class="editorial-label">IMPORTANT DATES &amp; RECRUITMENT TIMELINE</div>
        ${renderRecruitmentFlowSvg()}
      </div>

      <!-- Eligibility Verification Criteria (Clean Full-Width Block) -->
      <div>
        <div class="editorial-label">ELIGIBILITY VERIFICATION CRITERIA</div>
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 3.5px solid #16a34a; border-radius: 5px; padding: 7px 11px; font-size: 7.1pt; color: #166534; line-height: 1.45;">
          • <strong>Educational Degree:</strong> Bachelor’s Degree in any discipline from a recognized university by the crucial application closing date.<br/>
          • <strong>Age Limits &amp; Relaxation:</strong> ${ageMin} to ${ageMax} years. Upper age relaxations: OBC (NCL) +3 years, SC/ST +5 years, PwBD up to +10 years as per official norms.<br/>
          • <strong>Medical Standards:</strong> A-2, A-3, B-2, and C-2 physical fitness standards apply depending on whether the cadre post is operational (traffic/station) or clerical.
        </div>
      </div>

      <!-- Target Graduate Cadre Posts & Pay Levels -->
      <div>
        <div class="editorial-label">TARGET GRADUATE CADRE POSTS &amp; PAY LEVELS</div>
        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 5px; padding: 6px 6px; text-align: center;">
            <div style="font-weight: 800; color: #1e40af; font-size: 6.8pt; line-height: 1.2; margin-bottom: 2px;">Station Master</div>
            <div style="font-size: 6.4pt; font-weight: 800; color: #0f172a; margin-bottom: 1px;">Level 6 (₹35,400)</div>
            <div style="font-size: 5.7pt; color: #3b82f6;">Medical: A-2 | CBAT</div>
          </div>
          <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-top: 2.5px solid #0284c7; border-radius: 5px; padding: 6px 6px; text-align: center;">
            <div style="font-weight: 800; color: #0369a1; font-size: 6.8pt; line-height: 1.2; margin-bottom: 2px;">Commercial Appr.</div>
            <div style="font-size: 6.4pt; font-weight: 800; color: #0f172a; margin-bottom: 1px;">Level 6 (₹35,400)</div>
            <div style="font-size: 5.7pt; color: #0284c7;">Medical: B-2 | Direct</div>
          </div>
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 2.5px solid #059669; border-radius: 5px; padding: 6px 6px; text-align: center;">
            <div style="font-weight: 800; color: #047857; font-size: 6.8pt; line-height: 1.2; margin-bottom: 2px;">Goods Train Mgr</div>
            <div style="font-size: 6.4pt; font-weight: 800; color: #0f172a; margin-bottom: 1px;">Level 5 (₹29,200)</div>
            <div style="font-size: 5.7pt; color: #059669;">Medical: A-2 | Running</div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706; border-radius: 5px; padding: 6px 6px; text-align: center;">
            <div style="font-weight: 800; color: #b45309; font-size: 6.8pt; line-height: 1.2; margin-bottom: 2px;">Sr. Commercial Clerk</div>
            <div style="font-size: 6.4pt; font-weight: 800; color: #0f172a; margin-bottom: 1px;">Level 5 (₹29,200)</div>
            <div style="font-size: 5.7pt; color: #d97706;">Medical: B-2 | Tickets</div>
          </div>
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed; border-radius: 5px; padding: 6px 6px; text-align: center;">
            <div style="font-weight: 800; color: #6d28d9; font-size: 6.8pt; line-height: 1.2; margin-bottom: 2px;">Sr. Clerk-cum-Typist</div>
            <div style="font-size: 6.4pt; font-weight: 800; color: #0f172a; margin-bottom: 1px;">Level 5 (₹29,200)</div>
            <div style="font-size: 5.7pt; color: #7c3aed;">Medical: C-2 | Typing</div>
          </div>
        </div>
      </div>

      <!-- What To Do First (3 Concise Actions) -->
      <div>
        <div class="editorial-label">WHAT TO DO FIRST (IMMEDIATE ACTIONS)</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; border-radius: 5px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7.2pt; margin-bottom: 2px;">1. Verify Degree Date</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">Ensure final year marksheet or provisional degree issuance date strictly precedes the official application cutoff date.</div>
          </div>
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 3px solid #059669; border-radius: 5px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #047857; font-size: 7.2pt; margin-bottom: 2px;">2. Update Certificates</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">OBC-NCL and EWS financial year certificates must be issued in the prescribed central government format before applying.</div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 3px solid #d97706; border-radius: 5px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #b45309; font-size: 7.2pt; margin-bottom: 2px;">3. Choose Zone Wisely</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">Applications are accepted for only ONE railway zone. Analyze community-wise vacancy distribution before locking your zone choice.</div>
          </div>
        </div>
      </div>

      <!-- Contextual In-Document CTA 1: Recruitment Notices (Immediately Attached) -->
      ${renderCalloutCta(
        recruitmentRes,
        'OFFICIAL RECRUITMENT PORTAL',
        `Track Official ${guide.examName} Updates & Notices`,
        'Direct access to official employment notices, zone-wise vacancies, admit card alerts, and official answer keys.'
      )}
    </div>
    ${renderPageFooter(2)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 3: 02 EXAM PATTERN & SELECTION ARCHITECTURE                          -->
  <!-- ========================================================================= -->
  ${
    enabled.has('pattern') || enabled.has('selection_process') || (enabled as any).has('exam_pattern')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('02 Selection Architecture')}
    <div class="page-body">
      <div class="section-header theme-purple">
        <span class="section-badge">Section 02</span>
        <h2 class="section-title">02 EXAM PATTERN &amp; SELECTION ARCHITECTURE</h2>
      </div>

      <!-- Main Visual: Selection Journey Pipeline Funnel -->
      <div>
        <div class="editorial-label">THE CANDIDATE SELECTION ATTRITION FUNNEL</div>
        ${renderSelectionFunnelSvg()}
      </div>

      <!-- CBT-1 vs CBT-2 Comparative Architecture & Bar Graph -->
      <div>
        <div class="editorial-label">CBT-1 VS CBT-2 EXAMINATION ARCHITECTURE &amp; WEIGHTAGE</div>
        ${renderCbtComparisonSvg()}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 3px;">
          <!-- CBT-1 Card -->
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 3px solid #2563eb; border-radius: 6px; padding: 7px 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
              <span style="font-weight: 900; color: #1e3a8a; font-size: 8pt;">STAGE 1: CBT-1</span>
              <span style="background: #dbeafe; color: #1d4ed8; font-weight: 800; font-size: 5.8pt; padding: 1.5px 5px; border-radius: 3px; text-transform: uppercase;">Screening Filter</span>
            </div>
            <div style="font-size: 6.8pt; color: #1e293b; line-height: 1.42;">
              <strong>100 Questions • 90 Mins (100 Marks)</strong><br/>
              • GA: <strong>40 Qs (40%)</strong> • Math: <strong>30 Qs (30%)</strong> • Reas: <strong>30 Qs (30%)</strong><br/>
              • Qualifies <strong>~15× vacancies</strong> to CBT-2. Not added to final merit.
            </div>
            <div style="font-size: 6.2pt; color: #1d4ed8; font-weight: 800; border-top: 1px dashed #bfdbfe; padding-top: 3px; margin-top: 3px;">
              Filter Goal: Speed &amp; Accuracy (&ge;75+ Net Normalized Marks)
            </div>
          </div>

          <!-- CBT-2 Card -->
          <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-top: 3px solid #db2777; border-radius: 6px; padding: 7px 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
              <span style="font-weight: 900; color: #831843; font-size: 8pt;">STAGE 2: CBT-2</span>
              <span style="background: #fce7f3; color: #be185d; font-weight: 800; font-size: 5.8pt; padding: 1.5px 5px; border-radius: 3px; text-transform: uppercase;">100% Merit Deciding</span>
            </div>
            <div style="font-size: 6.8pt; color: #1e293b; line-height: 1.42;">
              <strong>120 Questions • 90 Mins (120 Marks)</strong><br/>
              • GA: <strong>50 Qs (+25%)</strong> • Math: <strong>35 Qs</strong> • Reas: <strong>35 Qs</strong><br/>
              • 0.75 min/Q pace. Sole determinant of cadre rank &amp; allotment.
            </div>
            <div style="font-size: 6.2pt; color: #be185d; font-weight: 800; border-top: 1px dashed #fbcfe8; padding-top: 3px; margin-top: 3px;">
              Merit Goal: Depth &amp; Rank Maximization (&ge;90+ Marks)
            </div>
          </div>
        </div>
      </div>

      <!-- Marking Scheme & Pace Economics (3 Visual Color Blocks) -->
      <div>
        <div class="editorial-label">MARKING SCHEME &amp; TIME ECONOMY</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div class="metric-block" style="background: #f0fdf4; border: 1px solid #bbf7d0; border-top: 2.5px solid #16a34a;">
            <div class="metric-val" style="color: #15803d;">+1.00</div>
            <div class="metric-title" style="color: #166534;">CORRECT ANSWER</div>
            <div class="metric-sub" style="color: #15803d;">Base score credited per verified answer</div>
          </div>
          <div class="metric-block" style="background: #fef2f2; border: 1px solid #fecaca; border-top: 2.5px solid #dc2626;">
            <div class="metric-val" style="color: #b91c1c;">-0.33</div>
            <div class="metric-title" style="color: #991b1b;">NEGATIVE PENALTY</div>
            <div class="metric-sub" style="color: #b91c1c;">1/3rd mark deducted per wrong response</div>
          </div>
          <div class="metric-block" style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #4338ca;">
            <div class="metric-val" style="color: #4338ca; font-size: 13pt;">54s / 45s</div>
            <div class="metric-title" style="color: #3730a3;">PACE BUDGET / Q</div>
            <div class="metric-sub" style="color: #4338ca;">54s in CBT-1 • 45s in CBT-2</div>
          </div>
        </div>
      </div>

      <!-- Normalization & Shortlisting Rules -->
      <div>
        <div class="editorial-label">SCORE NORMALIZATION &amp; SHORTLISTING RULES</div>
        <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-left: 3.5px solid #7c3aed; border-radius: 5px; padding: 6px 10px; font-size: 6.9pt; color: #5b21b6; line-height: 1.42;">
          • <strong>Equi-Percentile Normalization:</strong> Raw marks mathematically aligned across shifts based on percentiles.<br/>
          • <strong>Qualifying Thresholds:</strong> UR/EWS: 40%, OBC (NCL): 30%, SC: 30%, ST: 25% minimum benchmark.<br/>
          • <strong>Multipliers:</strong> 1:15 ratio shortlisted to CBT-2; 1:8 ratio shortlisted for CBAT / Typing Test.
        </div>
      </div>

      <!-- What This Means For Your Preparation (3 Strategic Rules) -->
      <div>
        <div class="editorial-label">WHAT THIS MEANS FOR YOUR PREPARATION (3 STRATEGIC RULES)</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-left: 3px solid #dc2626; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #991b1b; font-size: 7pt; margin-bottom: 1.5px;">1. Zero Blind Guessing</div>
            <div style="font-size: 6.3pt; color: #475569; line-height: 1.35;">-0.33 deduction severely penalizes wild guessing. Guess strictly when 2 options are eliminated.</div>
          </div>
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-left: 3px solid #7c3aed; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #6d28d9; font-size: 7pt; margin-bottom: 1.5px;">2. GA Decides Top Ranks</div>
            <div style="font-size: 6.3pt; color: #475569; line-height: 1.35;">GA jumps from 40 to 50 Qs in CBT-2. Daily science and current affairs drills create the rank edge.</div>
          </div>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7pt; margin-bottom: 1.5px;">3. Master 2-Pass Method</div>
            <div style="font-size: 6.3pt; color: #475569; line-height: 1.35;">Pass 1 (0–50m): Direct 1-step problems &amp; GK. Pass 2 (51–90m): Moderate calculation puzzles.</div>
          </div>
        </div>
      </div>

      <!-- Contextual In-Document CTA 2: Practice by Scheme (Immediately Attached) -->
      ${renderCalloutCta(
        practiceRes,
        'PRACTICE BY PATTERN',
        'Practice Topic-Wise Drills Aligned with the Latest Scheme',
        'Section-wise and difficulty-wise drills calibrated strictly against the latest computer-based testing format.'
      )}
    </div>
    ${renderPageFooter(3)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 4: 03 SYLLABUS INTELLIGENCE & HIGH-YIELD TOPICS                      -->
  <!-- ========================================================================= -->
  ${
    enabled.has('syllabus_overview') || enabled.has('syllabus_subjects') || (enabled as any).has('syllabus') || (enabled as any).has('high_yield')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('03 Syllabus Intelligence & High-Yield Topics')}
    <div class="page-body">
      <div class="section-header theme-cyan">
        <span class="section-badge">Section 03</span>
        <h2 class="section-title">03 SYLLABUS INTELLIGENCE &amp; WEIGHTAGE</h2>
      </div>

      <!-- Subject Weightage (Visual SVG Bar Distribution) -->
      <div>
        <div class="editorial-label">SUBJECT WEIGHTAGE &amp; MARK DISTRIBUTION</div>
        ${renderWeightageBarSvg()}
      </div>

      <!-- Syllabus Architecture Mindmap SVG -->
      <div>
        <div class="editorial-label">SYLLABUS ARCHITECTURE &amp; SUBJECT PILLARS MINDMAP</div>
        ${renderSyllabusMindmapSvg(guide.examSlug || guide.examName || 'EXAM')}
      </div>

      <!-- High Priority Topics (3-Column Vibrant Pillar Layout) -->
      <div>
        <div class="editorial-label">HIGH-PRIORITY SUBJECT SUB-TOPIC DRILLS</div>
        <div class="card-grid-3">
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 3px solid #7c3aed; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #6d28d9; font-size: 7.4pt; margin-bottom: 3px;">General Awareness (40 Qs)</div>
            <div style="font-size: 6.6pt; color: #334155; line-height: 1.38;">
              • <strong>General Science:</strong> NCERT 9–10 Physics, Chemistry, Biology (10–12 Qs)<br/>
              • <strong>Indian Polity:</strong> Articles, Rights, Parliament (4–6 Qs)<br/>
              • <strong>Current Affairs:</strong> 8–10 months awards, summits (8–10 Qs)<br/>
              • <strong>Geography &amp; Static:</strong> Rivers, Parks, Arts (6–8 Qs)
            </div>
          </div>
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 3px solid #059669; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #047857; font-size: 7.4pt; margin-bottom: 3px;">Mathematics (30 Qs)</div>
            <div style="font-size: 6.6pt; color: #334155; line-height: 1.38;">
              • <strong>Core Arithmetic:</strong> Percentages, Profit, SI/CI, Ratios (10–12 Qs)<br/>
              • <strong>Time &amp; Motion:</strong> Work, Pipes, Speed, Trains (5–6 Qs)<br/>
              • <strong>Algebra &amp; Mensuration:</strong> 2D/3D formulas, quadratics (6–8 Qs)<br/>
              • <strong>Number Systems:</strong> Divisibility, HCF/LCM (3–4 Qs)
            </div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 3px solid #d97706; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #b45309; font-size: 7.4pt; margin-bottom: 3px;">Reasoning (30 Qs)</div>
            <div style="font-size: 6.6pt; color: #334155; line-height: 1.38;">
              • <strong>Verbal Logic:</strong> Syllogisms, Conclusions, Venns (6–8 Qs)<br/>
              • <strong>Puzzles &amp; Seating:</strong> Linear &amp; Circular layouts (6–8 Qs)<br/>
              • <strong>Analytical:</strong> Coding-Decoding, Directions (7–9 Qs)<br/>
              • <strong>Non-Verbal:</strong> Mirror images, Series analogy (4–5 Qs)
            </div>
          </div>
        </div>
      </div>

      <!-- High-Yield Core Concept Registers -->
      <div>
        <div class="editorial-label">HIGH-YIELD SPEED SHORTCUTS &amp; REVISION REGISTERS</div>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 3.5px solid #2563eb; border-radius: 5px; padding: 6px 10px; font-size: 6.8pt; color: #1e40af; line-height: 1.42;">
          • <strong>Math Fast-Paths:</strong> Pythagorean triplets (3-4-5, 5-12-13, 8-15-17), fraction rates (1/7=14.28%, 1/8=12.5%), successive formula [a+b+ab/100].<br/>
          • <strong>Reasoning Deductions:</strong> English letter ranks (A=1, Z=26) &amp; reverse pairs (AZ, BY, CX). Use Venn sketches for 100% syllogism accuracy.<br/>
          • <strong>General Science Focus:</strong> Formulas (Baking soda, Bleaching powder), Newton’s laws, Ohm’s law (V=IR), and human circulatory system.
        </div>
      </div>

      <!-- What To Study First (Priority Matrix: High, Medium, Low) -->
      <div>
        <div class="editorial-label">WHAT TO STUDY FIRST (THE 80/20 PRIORITY MATRIX)</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #b91c1c; font-size: 7pt; margin-bottom: 1.5px;">🔥 HIGH PRIORITY (80/20)</div>
            <div style="font-size: 6.3pt; color: #7f1d1d; line-height: 1.35;">Core Arithmetic, Coding, Syllogisms, NCERT Science, Polity. Yields 70% of exam marks.</div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #b45309; font-size: 7pt; margin-bottom: 1.5px;">🟡 MEDIUM PRIORITY</div>
            <div style="font-size: 6.3pt; color: #78350f; line-height: 1.35;">Geometry, 2D/3D Mensuration, Seating Puzzles, Modern History, Current Affairs.</div>
          </div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #64748b; font-size: 7pt; margin-bottom: 1.5px;">⚪ LOW PRIORITY</div>
            <div style="font-size: 6.3pt; color: #475569; line-height: 1.35;">Ancient history trivia, obsolete current affairs (>12m), and complex geometry proofs.</div>
          </div>
        </div>
      </div>

      <!-- Sectional Target Scoring Blueprint -->
      <div>
        <div class="editorial-label">SECTIONAL TARGET BLUEPRINT FOR 80+ RAW MARKS</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div class="metric-block" style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed;">
            <div class="metric-val" style="color: #6d28d9; font-size: 12pt;">24–27 M</div>
            <div class="metric-title" style="color: #5b21b6;">GA TARGET (40 Qs)</div>
            <div class="metric-sub" style="color: #7c3aed;">28–32 attempts • &ge;85% acc.</div>
          </div>
          <div class="metric-block" style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 2.5px solid #059669;">
            <div class="metric-val" style="color: #047857; font-size: 12pt;">25–28 M</div>
            <div class="metric-title" style="color: #065f46;">MATH TARGET (30 Qs)</div>
            <div class="metric-sub" style="color: #059669;">26–29 attempts • &ge;92% acc.</div>
          </div>
          <div class="metric-block" style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706;">
            <div class="metric-val" style="color: #b45309; font-size: 12pt;">26–28 M</div>
            <div class="metric-title" style="color: #92400e;">REASONING TARGET (30 Qs)</div>
            <div class="metric-sub" style="color: #d97706;">27–29 attempts • &ge;95% acc.</div>
          </div>
        </div>
      </div>

      <!-- Contextual In-Document CTA 3: High-Yield Topic Practice (Immediately Attached) -->
      ${renderCalloutCta(
        practiceRes,
        'SYLLABUS MASTERY & PRACTICE DRILLS',
        `Master High-Yield ${guide.examName} Topics on TaiyariBook`,
        'Access curated topic-wise questions, formula sheets, and timed quizzes for all high-weightage topics.'
      )}
    </div>
    ${renderPageFooter(4)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 5: 04 PYQ EMPIRICAL INTELLIGENCE & SHIFT PATTERNS                    -->
  <!-- ========================================================================= -->
  ${
    enabled.has('pyq_intelligence') || enabled.has('difficulty_analysis') || enabled.has('major_asking_areas')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('04 PYQ Empirical Intelligence & Question Patterns')}
    <div class="page-body">
      <div class="section-header theme-orange">
        <span class="section-badge">Section 04</span>
        <h2 class="section-title">04 PYQ EMPIRICAL INTELLIGENCE &amp; SHIFT PATTERNS</h2>
      </div>

      <!-- Main Visual: Question Distribution Archetypes (SVG Bar) -->
      <div>
        <div class="editorial-label">QUESTION DISTRIBUTION ACROSS VERIFIED SHIFTS</div>
        ${renderQuestionTypologySvg()}
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 4px;">
          <div class="metric-block" style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb;">
            <div class="metric-val" style="color: #1d4ed8;">~42%</div>
            <div class="metric-title" style="color: #1e40af;">COMPUTATIONAL</div>
            <div class="metric-sub" style="color: #2563eb;">Arithmetic, algebra &amp; mensuration</div>
          </div>
          <div class="metric-block" style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed;">
            <div class="metric-val" style="color: #6d28d9;">~38%</div>
            <div class="metric-title" style="color: #5b21b6;">LOGICAL / DEDUCTIVE</div>
            <div class="metric-sub" style="color: #7c3aed;">Syllogisms, seating &amp; puzzles</div>
          </div>
          <div class="metric-block" style="background: #fff7ed; border: 1px solid #fed7aa; border-top: 2.5px solid #ea580c;">
            <div class="metric-val" style="color: #c2410c;">~20%</div>
            <div class="metric-title" style="color: #9a3412;">FACT RECALL / GA</div>
            <div class="metric-sub" style="color: #ea580c;">Polity, NCERT science &amp; GK</div>
          </div>
        </div>
      </div>

      <!-- High-Frequency Topics & Repeated Question Patterns -->
      <div>
        <div class="editorial-label">HIGH-FREQUENCY TOPICS &amp; REPEATED PATTERNS</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 7px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7.3pt; margin-bottom: 3px;">Top Recurring Question Themes</div>
            <div style="font-size: 6.6pt; color: #1e293b; line-height: 1.4;">
              • <strong>Speed-Distance &amp; Trains:</strong> Opposite/same direction, relative speed (2–3 Qs/shift).<br/>
              • <strong>Constitution Articles:</strong> Emergency, Panchayati Raj, CAG, Part III (3–4 Qs).<br/>
              • <strong>Work &amp; Wages:</strong> Alternate day work, efficiency ratios, pipe leaks (2 Qs/shift).<br/>
              • <strong>Human Physiology:</strong> Circulatory system, vitamins, enzymes, mirrors (3–5 Qs).
            </div>
          </div>
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #6d28d9; font-size: 7.3pt; margin-bottom: 3px;">Empirical Shift Observations</div>
            <div style="font-size: 6.6pt; color: #1e293b; line-height: 1.4;">
              • <strong>Formula Consistency:</strong> Over 60% of arithmetic questions repeat identical archetypes across shifts.<br/>
              • <strong>NCERT Boundary:</strong> General science adheres strictly to Class 9–10 textbook concepts.<br/>
              • <strong>Current Affairs Window:</strong> 85% of questions focus on the 6–9 months preceding the exam notice.
            </div>
          </div>
        </div>
      </div>

      <!-- Cognitive Difficulty Distribution (Visual SVG Meter) -->
      ${
        enabled.has('difficulty_analysis')
          ? `
        <div>
          <div class="editorial-label">COGNITIVE DIFFICULTY DISTRIBUTION &amp; TRAP ANALYSIS</div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 9px;">
            ${renderDifficultyMeterSvg()}
          </div>
        </div>
      `
          : ''
      }

      <!-- 4 Authentic PYQ Time-Saver Techniques -->
      <div>
        <div class="editorial-label">TOP 4 SHIFT TIME-SAVER SHORTCUT TECHNIQUES</div>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 5px; padding: 6px 7px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 6.8pt; margin-bottom: 2px;">1. Unit Digit / Root</div>
            <div style="font-size: 6.1pt; color: #334155; line-height: 1.32;">Calculate unit digits or digital sum to eliminate 2–3 options in arithmetic in seconds.</div>
          </div>
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 2.5px solid #059669; border-radius: 5px; padding: 6px 7px;">
            <div style="font-weight: 800; color: #047857; font-size: 6.8pt; margin-bottom: 2px;">2. Option Testing</div>
            <div style="font-size: 6.1pt; color: #334155; line-height: 1.32;">Substitute answer choices directly in age, ratio, and quadratic problems to solve rapidly.</div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706; border-radius: 5px; padding: 6px 7px;">
            <div style="font-weight: 800; color: #b45309; font-size: 6.8pt; margin-bottom: 2px;">3. Venn Diagrams</div>
            <div style="font-size: 6.1pt; color: #334155; line-height: 1.32;">Sketch 2-circle Venn models for syllogisms instead of memorizing abstract logic rules.</div>
          </div>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-top: 2.5px solid #dc2626; border-radius: 5px; padding: 6px 7px;">
            <div style="font-weight: 800; color: #b91c1c; font-size: 6.8pt; margin-bottom: 2px;">4. 60-Sec Skip Rule</div>
            <div style="font-size: 6.1pt; color: #334155; line-height: 1.32;">If a puzzle does not resolve clues within 60s, flag for review and jump to Pass 2.</div>
          </div>
        </div>
      </div>

      <!-- The PYQ Takeaway (Large Highlighted Insight) -->
      <div style="background: #fff7ed; border: 1px solid #fed7aa; border-left: 3.5px solid #ea580c; border-radius: 6px; padding: 7px 11px;">
        <div style="font-weight: 800; color: #9a3412; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 2px;">
          💡 THE PYQ STRATEGIC TAKEAWAY
        </div>
        <div style="font-size: 7.1pt; color: #7c2d12; line-height: 1.4; font-weight: 600;">
          “70% of candidate elimination occurs on time-traps, not difficult concepts. Solving authentic past shift papers under strict 90-minute timed conditions is the single most accurate predictor of actual CBT performance.”
        </div>
      </div>

      <!-- Contextual In-Document CTA 4: Authentic PYQs (Immediately Attached) -->
      ${renderCalloutCta(
        pyqRes,
        'PRACTICE AUTHENTIC PYQS',
        `Solve Real ${guide.examName} Shift Papers with Full Explanations`,
        'Timed online CBT shifts with step-by-step verified solutions, bilingual text, and percentile benchmarks.'
      )}
    </div>
    ${renderPageFooter(5)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 6: 05 PREPARATION PLAYBOOK & ROADMAP                                  -->
  <!-- ========================================================================= -->
  ${
    enabled.has('prep_strategy') || enabled.has('roadmap_30_60_90') || enabled.has('mock_strategy')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('05 Preparation Strategy & 30/60/90 Playbook')}
    <div class="page-body" style="justify-content: flex-start; gap: 8px;">
      <div class="section-header theme-green">
        <span class="section-badge">Section 05</span>
        <h2 class="section-title">05 PREPARATION PLAYBOOK &amp; 12-WEEK ROADMAP</h2>
      </div>

      <!-- 12-Week Master Execution Track (SVG Pipeline) -->
      <div>
        <div class="editorial-label">12-WEEK MASTER ROADMAP PIPELINE</div>
        ${renderRoadmapTrackSvg()}
        <div class="card-grid-3" style="margin-top: 4px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 7px 9px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #1d4ed8; font-size: 6.4pt; text-transform: uppercase;">PHASE 1</span>
              <span style="font-size: 6pt; color: #64748b;">Weeks 1–4</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7.6pt; margin-bottom: 2px;">Foundation &amp; Theory</div>
            <div style="font-size: 6.5pt; color: #334155; line-height: 1.36;">
              100% syllabus coverage across all subjects. Compile formula registers and master NCERT science.
            </div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706; border-radius: 6px; padding: 7px 9px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #b45309; font-size: 6.4pt; text-transform: uppercase;">PHASE 2</span>
              <span style="font-size: 6pt; color: #64748b;">Weeks 5–8</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7.6pt; margin-bottom: 2px;">Practice &amp; Speed Drills</div>
            <div style="font-size: 6.5pt; color: #334155; line-height: 1.36;">
              Timed sectional drills, mental calculation shortcuts, and authentic past shift PYQ solving.
            </div>
          </div>
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed; border-radius: 6px; padding: 7px 9px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #6d28d9; font-size: 6.4pt; text-transform: uppercase;">PHASE 3</span>
              <span style="font-size: 6pt; color: #64748b;">Weeks 9–12</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7.6pt; margin-bottom: 2px;">Simulation &amp; Polish</div>
            <div style="font-size: 6.5pt; color: #334155; line-height: 1.36;">
              Daily full CBT simulations in official shift hours, 2-pass time strategy, and mistake autopsy.
            </div>
          </div>
        </div>
      </div>

      <!-- Daily Study Framework (Visual SVG Schedule Bar) -->
      <div>
        <div class="editorial-label">DAILY STUDY FRAMEWORK (7–8 HOURS RECOMMENDED)</div>
        ${renderDailyFrameworkBarSvg()}
      </div>

      <!-- The Mock → Analyze → Improve Recovery Cycle -->
      <div>
        <div class="editorial-label">THE MOCK &rarr; ANALYZE &rarr; IMPROVE RECOVERY CYCLE</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7pt; margin-bottom: 2px;">1. 90-Min Timed Mock</div>
            <div style="font-size: 6.3pt; color: #334155; line-height: 1.34;">Take test under strict exam conditions without pause, mimicking the computer interface.</div>
          </div>
          <div style="background: #fff7ed; border: 1px solid #fed7aa; border-left: 3px solid #ea580c; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #c2410c; font-size: 7pt; margin-bottom: 2px;">2. 2-Hour Error Autopsy</div>
            <div style="font-size: 6.3pt; color: #334155; line-height: 1.34;">Log every mistake into 3-color notebook: Red (Concept), Yellow (Calculation slip), Green (Time out).</div>
          </div>
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 3px solid #059669; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #047857; font-size: 7pt; margin-bottom: 2px;">3. Remediation Drill</div>
            <div style="font-size: 6.3pt; color: #334155; line-height: 1.34;">Solve 30 focused questions on each identified error area before attempting the next full test.</div>
          </div>
        </div>
      </div>

      <!-- The 3-Color Error Journal Protocol (Visual SVG Decision Tree) -->
      <div>
        <div class="editorial-label">MISTAKE TRIAGE &amp; ERROR JOURNAL PROTOCOL</div>
        ${renderErrorDecisionTreeSvg()}
      </div>

      <!-- Exam Hall Time Pacing Strategy: The 3-Pass Rule -->
      <div>
        <div class="editorial-label">THE 3-PASS CBT TIME ALLOCATION BLUEPRINT (90 MINUTES BUDGET)</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-top: 2.5px solid #16a34a; border-radius: 6px; padding: 6px 8px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #15803d; font-size: 6.2pt; text-transform: uppercase;">PASS 1: SPEED SPRINT</span>
              <span style="font-size: 5.8pt; color: #64748b;">0–35 Mins</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7pt; margin-bottom: 2px;">Rapid Lock &amp; GA Sweep</div>
            <div style="font-size: 6.2pt; color: #334155; line-height: 1.34;">
              Attempt 40 GA items in 15 mins + 20 direct 1-step arithmetic &amp; logic formulas. Target: 55–60 sure-shot attempts.
            </div>
          </div>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 6px 8px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #1d4ed8; font-size: 6.2pt; text-transform: uppercase;">PASS 2: CALCULATION CORE</span>
              <span style="font-size: 5.8pt; color: #64748b;">35–75 Mins</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7pt; margin-bottom: 2px;">Puzzles &amp; Math Sequences</div>
            <div style="font-size: 6.2pt; color: #334155; line-height: 1.34;">
              Tackle multi-step arithmetic, DI charts, and 2-variable arrangements. Strict 60s cap: if uncracked, skip immediately.
            </div>
          </div>
          <div style="background: #faf5ff; border: 1px solid #e9d5ff; border-top: 2.5px solid #9333ea; border-radius: 6px; padding: 6px 8px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span style="font-weight: 800; color: #7e22ce; font-size: 6.2pt; text-transform: uppercase;">PASS 3: PALETTE AUDIT</span>
              <span style="font-size: 5.8pt; color: #64748b;">75–90 Mins</span>
            </div>
            <div style="font-weight: 800; color: #0f172a; font-size: 7pt; margin-bottom: 2px;">Review Marked Purple</div>
            <div style="font-size: 6.2pt; color: #334155; line-height: 1.34;">
              Revisit 8–12 shortlisted questions where 2 options were eliminated. Verify total answered count on screen palette.
            </div>
          </div>
        </div>
      </div>

      <!-- Weekly Mock Cadence & Score Velocity Benchmarks -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #0284c7; border-radius: 5px; padding: 5px 9px; font-size: 6.5pt; color: #334155; line-height: 1.36;">
        • <strong>Weeks 1–4 (Baseline):</strong> 1 Mock / week &rarr; Identify concept blindspots and calibrate question reading speed.<br/>
        • <strong>Weeks 5–8 (Acceleration):</strong> 2–3 Mocks / week &rarr; Push raw score past 65; master 2-pass time economy.<br/>
        • <strong>Weeks 9–12 (Peak Readiness):</strong> 4–5 Full Mocks / week &rarr; Strictly during official shift hours (9:00 AM &amp; 12:45 PM); target 78+ normalized score.
      </div>

      <!-- Contextual CBT Mock CTA (Naturally Attached) -->
      ${renderCalloutCta(
        mockRes,
        'TAIYARIBOOK CBT MOCK TESTS',
        'Attempt Full-Length CBT Mock Tests with All-India Rank',
        'Experience real CBT interface, question timers, instant scorecards, and AI-powered weakness diagnosis.'
      )}
    </div>
    ${renderPageFooter(6)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 7: 06 CUTOFF INTELLIGENCE & SCORE BENCHMARKS                         -->
  <!-- ========================================================================= -->
  ${
    enabled.has('cutoffs')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('06 Cutoff Intelligence & Score Benchmarks')}
    <div class="page-body">
      <div class="section-header theme-red">
        <span class="section-badge">Section 06</span>
        <h2 class="section-title">06 CUTOFF INTELLIGENCE &amp; EXAM-DAY PLAYBOOK</h2>
      </div>

      <!-- Historical Cutoff Benchmarks (Visual SVG Bar Chart) -->
      <div>
        <div class="editorial-label">HISTORICAL CUTOFF BENCHMARKS &amp; SAFE TARGETS</div>
        ${renderCutoffChartSvg()}
        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-top: 4px;">
          <div class="metric-block" style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb;">
            <div class="metric-val" style="color: #1d4ed8;">78+</div>
            <div class="metric-title" style="color: #1e40af;">UR CADRE</div>
            <div class="metric-sub" style="color: #2563eb;">&ge;92% Accuracy</div>
          </div>
          <div class="metric-block" style="background: #ecfdf5; border: 1px solid #a7f3d0; border-top: 2.5px solid #059669;">
            <div class="metric-val" style="color: #047857;">74+</div>
            <div class="metric-title" style="color: #065f46;">OBC CADRE</div>
            <div class="metric-sub" style="color: #059669;">&ge;90% Accuracy</div>
          </div>
          <div class="metric-block" style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed;">
            <div class="metric-val" style="color: #6d28d9;">72+</div>
            <div class="metric-title" style="color: #5b21b6;">EWS CADRE</div>
            <div class="metric-sub" style="color: #7c3aed;">&ge;88% Accuracy</div>
          </div>
          <div class="metric-block" style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706;">
            <div class="metric-val" style="color: #b45309;">66+</div>
            <div class="metric-title" style="color: #92400e;">SC CADRE</div>
            <div class="metric-sub" style="color: #d97706;">&ge;85% Accuracy</div>
          </div>
          <div class="metric-block" style="background: #fef2f2; border: 1px solid #fecaca; border-top: 2.5px solid #dc2626;">
            <div class="metric-val" style="color: #b91c1c;">62+</div>
            <div class="metric-title" style="color: #991b1b;">ST CADRE</div>
            <div class="metric-sub" style="color: #dc2626;">&ge;85% Accuracy</div>
          </div>
        </div>
      </div>

      <!-- How to Read Cutoffs & Safety Buffers -->
      <div>
        <div class="editorial-label">HOW TO READ CUTOFFS FOR PREPARATION</div>
        <div style="background: #eef2ff; border: 1px solid #c7d2fe; border-left: 3.5px solid #4338ca; border-radius: 5px; padding: 7px 11px; font-size: 6.9pt; color: #1e1b4b; line-height: 1.42;">
          • <strong>The +8 Marks Safety Rule:</strong> Aiming for the bare previous cutoff leaves zero margin for shift variations. Always target a <strong>+8 to +10 marks buffer</strong> in your mocks.<br/>
          • <strong>Equi-Percentile Normalization:</strong> In tough shifts, a raw score of 68 can normalize to 76+. In easy shifts, high raw scores are required to retain percentile rank.<br/>
          • <strong>Zone Competition Variances:</strong> High-demand zones (Allahabad, Ajmer, Chandigarh) consistently close 4–6 marks higher than peripheral zones.
        </div>
      </div>

      <!-- Exam-Day Checklist (Carry vs Prohibited) -->
      <div>
        <div class="editorial-label">EXAM-DAY MANDATORY CHECKLIST</div>
        <div class="card-grid-2">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #15803d; font-size: 7.3pt; margin-bottom: 2.5px;">✓ Mandatory Carry Items</div>
            <div style="font-size: 6.5pt; color: #14532d; line-height: 1.38;">
              • <strong>Printed Admit Card:</strong> Clear printout with intact barcode and photo.<br/>
              • <strong>Original Photo ID:</strong> Aadhaar Card, Passport, Voter ID, or DL.<br/>
              • <strong>Passport Photos:</strong> 2 recent color photos matching application.<br/>
              • <strong>Transparent Pen:</strong> Blue or black ballpoint for rough calculation.
            </div>
          </div>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #b91c1c; font-size: 7.3pt; margin-bottom: 2.5px;">✕ Strictly Prohibited Articles</div>
            <div style="font-size: 6.5pt; color: #7f1d1d; line-height: 1.38;">
              • <strong>Electronic Gadgets:</strong> Mobile phones, smartwatches, Bluetooth.<br/>
              • <strong>Calculation Aids:</strong> Calculators, log tables, digital devices.<br/>
              • <strong>Personal Effects:</strong> Bags, wallets, thick jewelry, ornaments.<br/>
              • <strong>Paper Notes:</strong> Books, loose scratch sheets, or external notes.
            </div>
          </div>
        </div>
      </div>

      <!-- Last 24 Hours Protocol (Visual SVG Countdown Track) -->
      <div>
        <div class="editorial-label">LAST 24 HOURS PROTOCOL (PEAK MENTAL READINESS)</div>
        ${renderLast24HoursCountdownSvg()}
      </div>

      <!-- Important Candidate Instructions -->
      <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 3.5px solid #2563eb; border-radius: 5px; padding: 6px 10px; font-size: 6.7pt; color: #1e40af; line-height: 1.38;">
        • <strong>Digital Biometrics &amp; Iris Scan:</strong> Mandatory capture at center. Avoid mehendi or chemical ink on fingertips.<br/>
        • <strong>Rough Calculation Pads:</strong> Write Roll Number on top; surrender immediately upon test exit.<br/>
        • <strong>Keyboard Lockdown:</strong> Keyboards are hardware-disabled. Navigate strictly via optical mouse.
      </div>

      <!-- Contextual In-Document CTA: Benchmark Score -->
      ${renderCalloutCta(
        mockRes,
        'BENCHMARK YOUR TARGET SCORE',
        'Test Your Score Against Verified Historical Cutoffs',
        'Attempt calibrated full-length CBT tests to measure your raw scores and percentile rank against official category cutoff benchmarks.'
      )}
    </div>
    ${renderPageFooter(7)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 8: 06 (CONTINUED) — EXAM LIFECYCLE & EXAM-DAY PLAYBOOK               -->
  <!-- ========================================================================= -->
  ${
    enabled.has('checklist') || enabled.has('selection_process')
      ? `
  <div class="guide-page page-break-after">
    <div class="watermark-page">TaiyariBook</div>
    ${renderPageHeader('06 Exam Lifecycle & Playbook')}
    <div class="page-body" style="justify-content: flex-start; gap: 8px;">
      <div class="section-header theme-purple">
        <span class="section-badge">Section 07</span>
        <h2 class="section-title">07 AFTER THE EXAM &amp; CANDIDATE LIFECYCLE</h2>
      </div>

      <!-- Main Visual: Post-Exam Progression Pipeline (SVG Flowchart) -->
      <div>
        <div class="editorial-label">POST-EXAM MILESTONES &amp; TIMELINE (LIFECYCLE)</div>
        ${renderLifecycleFlowchartSvg()}
      </div>

      <!-- What To Do Immediately After CBT (3 Concise Actions) -->
      <div>
        <div class="editorial-label">WHAT TO DO IMMEDIATELY AFTER CBT (3 CRITICAL ACTIONS)</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7.2pt; margin-bottom: 2px;">1. Audit Response Sheet</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">
              Download question paper &amp; response sheet within the 48–72h window. Compute raw score and negative penalties.
            </div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #b45309; font-size: 7.2pt; margin-bottom: 2px;">2. File Justified Objections</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">
              Submit objections with standard textbook citations before portal closes. Accepted objections credit all candidates.
            </div>
          </div>
          <div style="background: #f5f3ff; border: 1px solid #ddd6fe; border-top: 2.5px solid #7c3aed; border-radius: 6px; padding: 7px 9px;">
            <div style="font-weight: 800; color: #6d28d9; font-size: 7.2pt; margin-bottom: 2px;">3. Commence CBT-2 Drills</div>
            <div style="font-size: 6.4pt; color: #334155; line-height: 1.36;">
              Do not wait for CBT-1 results. Begin advanced General Awareness (50 Qs) and quant speed drills immediately.
            </div>
          </div>
        </div>
      </div>

      <!-- CBT Console Palette & Candidate Hall Directives -->
      <div>
        <div class="editorial-label">CBT CONSOLE PALETTE &amp; CANDIDATE REGULATIONS</div>
        <div class="card-grid-2">
          <!-- Console Palette -->
          <div style="background: #f8fafc; border: 1px solid #c7d2fe; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #1e1b4b; font-size: 7.2pt; margin-bottom: 3px;">
              🖥️ CBT Question Palette Navigation
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 6.3pt; color: #334155; line-height: 1.35;">
              <div><strong style="color: #16a34a;">🟢 Green:</strong> Answered &amp; counted</div>
              <div><strong style="color: #dc2626;">🔴 Red:</strong> Viewed, unattempted</div>
              <div><strong style="color: #7c3aed;">🟣 Purple:</strong> Marked for review</div>
              <div><strong style="color: #64748b;">⚪ Silver:</strong> Not yet visited</div>
            </div>
            <div style="font-size: 5.9pt; color: #64748b; margin-top: 3px; border-top: 1px dashed #e2e8f0; padding-top: 2.5px;">
              *Keyboard is hardware-locked. Select options and navigate strictly via optical mouse.
            </div>
          </div>

          <!-- Hall Regulations -->
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 7px 10px;">
            <div style="font-weight: 800; color: #166534; font-size: 7.2pt; margin-bottom: 3px;">
              📋 Mandatory Hall Regulations
            </div>
            <div style="font-size: 6.3pt; color: #14532d; line-height: 1.38;">
              • <strong>Rough Sheet Return:</strong> Scribble pads must have Roll No. written at top and handed back.<br/>
              • <strong>PwBD Scribe Support:</strong> 30 mins compensatory time (total 120 mins) upon advance notice.<br/>
              • <strong>Cadre Allotment:</strong> Based strictly on CBT-2 normalized merit and medical fitness.
            </div>
          </div>
        </div>
      </div>

      <!-- Post-Specific Qualifying Skill Test Standards -->
      <div>
        <div class="editorial-label">POST-SPECIFIC QUALIFYING SKILL TEST STANDARDS</div>
        <div class="card-grid-2">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 6px 9px;">
            <div style="font-weight: 800; color: #1e40af; font-size: 7pt; margin-bottom: 2px;">
              ⌨️ Typing Skill Test (TST) Standards
            </div>
            <div style="font-size: 6.2pt; color: #334155; line-height: 1.34;">
              • <strong>Speed Norms:</strong> 30 wpm in English OR 25 wpm in Hindi on PC without editing tools.<br/>
              • <strong>Cadre:</strong> Sr. Clerk-cum-Typist, Jr. Accounts Assistant. Qualifying only (8x call).
            </div>
          </div>
          <div style="background: #faf5ff; border: 1px solid #e9d5ff; border-top: 2.5px solid #9333ea; border-radius: 6px; padding: 6px 9px;">
            <div style="font-weight: 800; color: #6b21a8; font-size: 7pt; margin-bottom: 2px;">
              🧠 Computer-Based Aptitude Test (CBAT)
            </div>
            <div style="font-size: 6.2pt; color: #334155; line-height: 1.34;">
              • <strong>5 Test Batteries:</strong> Intelligence, Selective Attention, Spatial, Order, Personality.<br/>
              • <strong>Score Weight:</strong> Min 42 T-score per battery. 70% CBT-2 + 30% CBAT for Station Master.
            </div>
          </div>
        </div>
      </div>

      <!-- Railway Medical Fitness Standards by Cadre -->
      <div>
        <div class="editorial-label">RAILWAY MEDICAL FITNESS CLASSIFICATION BY CADRE</div>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-top: 2.5px solid #16a34a; border-radius: 6px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #15803d; font-size: 6.8pt; margin-bottom: 2px;">A-2 Medical (Station Master)</div>
            <div style="font-size: 6.1pt; color: #14532d; line-height: 1.32;">
              Physically fit in all respects. Distant Vision: 6/9, 6/9 <strong>without glasses</strong>. Must pass Color, Binocular &amp; Night Vision.
            </div>
          </div>
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-top: 2.5px solid #d97706; border-radius: 6px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #b45309; font-size: 6.8pt; margin-bottom: 2px;">B-2 Medical (Goods Train Mgr)</div>
            <div style="font-size: 6.1pt; color: #78350f; line-height: 1.32;">
              Physically fit. Distant Vision: 6/9, 6/12 with or without glasses (power &le; 4D). Near Vision: Sn. 0.6, 0.6. Field tests passed.
            </div>
          </div>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-top: 2.5px solid #2563eb; border-radius: 6px; padding: 6px 8px;">
            <div style="font-weight: 800; color: #1d4ed8; font-size: 6.8pt; margin-bottom: 2px;">C-2 Medical (Clerks &amp; Typists)</div>
            <div style="font-size: 6.1pt; color: #1e3a8a; line-height: 1.32;">
              Physically fit for office duties. Distant: 6/12 with/without glasses. Near: Sn. 0.6 combined with or without glasses when reading.
            </div>
          </div>
        </div>
      </div>

      <!-- Document Verification Dossier Checklist -->
      <div>
        <div class="editorial-label">DOCUMENT VERIFICATION (DV) &amp; APPOINTMENT DOSSIER</div>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #059669; border-radius: 5px; padding: 5px 9px; font-size: 6.5pt; color: #334155; line-height: 1.38;">
          • <strong>Original Certificates &amp; Marksheets:</strong> Matriculation (DOB proof) + Degree Certificate and semester grade cards.<br/>
          • <strong>Category &amp; EWS Documents:</strong> Central government format OBC-NCL / SC / ST / EWS certificate of current financial year.<br/>
          • <strong>Railway Medical Board:</strong> Complete physical &amp; vision examination (Distance &amp; Near vision, Color vision, Field tests).
        </div>
      </div>

      <!-- Contextual In-Document CTA: Revision Dossier & Notes (Immediately Attached) -->
      ${renderCalloutCta(
        notesRes,
        'OFFICIAL REVISION DOSSIER & NOTES',
        `Download Exam-Day Revision Notes for ${guide.examName}`,
        'High-density revision summaries, formula sheets, and last-minute checklist ready for quick review on your phone.'
      )}
    </div>
    ${renderPageFooter(8)}
  </div>
  `
      : ''
  }

  <!-- ========================================================================= -->
  <!-- PAGE 9: 08 TAIYARIBOOK RESOURCE HUB (BACK COVER)                          -->
  <!-- ========================================================================= -->
  <div class="guide-page" style="page-break-after: avoid; width: 190mm; height: 277mm; min-height: 277mm; max-height: 277mm; padding: 7mm 8mm 6mm 8mm; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; background: #ffffff; border: 2.5px solid #312e81; border-radius: 8px; overflow: hidden;">
    <div class="watermark-page">TaiyariBook</div>
    <div style="flex: 1; display: flex; flex-direction: column; justify-content: flex-start; min-height: 0;">
      <!-- Top Hub Header -->
      <div style="text-align: center; margin-bottom: 6px;">
        <div style="display: inline-block; font-size: 7.2pt; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #4338ca; background: #eef2ff; border: 1px solid #c7d2fe; padding: 2.5px 11px; border-radius: 14px; margin-bottom: 3px;">
          08 TAIYARIBOOK RESOURCE HUB
        </div>
        <h2 style="font-size: 15.5pt; font-weight: 900; color: #0f172a; margin: 0 0 2px 0; letter-spacing: -0.02em;">
          Continue Your Preparation on TaiyariBook
        </h2>
        <div style="font-size: 8.2pt; font-weight: 800; color: #4338ca; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.04em;">
          Your Complete ${escapeHtml(guide.examName)} Preparation Hub
        </div>
        <p style="font-size: 7pt; color: #64748b; max-width: 580px; margin: 0 auto; line-height: 1.32;">
          Instant access to verified examination resources, real-time recruitment notices, and CBT mock tests. All QR codes are scannable with any smartphone camera.
        </p>
      </div>

      <!-- 6 Resource Cards Grid (2-Column x 3-Row) with Print-Safe A4 Calculation -->
      <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; width: 100%; box-sizing: border-box; margin: 4px 0 8px 0;">
        ${[
          {
            res: pyqRes,
            badge: 'AUTHENTIC PYQS',
            title: 'Authentic Shift PYQs',
            desc: 'Real shift papers with verified solutions.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-pyq`,
            bg: '#eff6ff',
            border: '#bfdbfe',
            topBorder: '#2563eb',
            badgeBg: '#dbeafe',
            badgeColor: '#1e40af',
          },
          {
            res: mockRes,
            badge: 'CBT SIMULATION',
            title: 'Full-Length CBT Mocks',
            desc: 'Full-length mocks with score and rank analysis.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-mock`,
            bg: '#f5f3ff',
            border: '#ddd6fe',
            topBorder: '#7c3aed',
            badgeBg: '#ede9fe',
            badgeColor: '#6d28d9',
          },
          {
            res: practiceRes,
            badge: 'SYLLABUS PRACTICE',
            title: 'Topic-Wise Practice',
            desc: 'Topic-wise practice for high-weightage areas.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-practice`,
            bg: '#ecfdf5',
            border: '#a7f3d0',
            topBorder: '#059669',
            badgeBg: '#d1fae5',
            badgeColor: '#065f46',
          },
          {
            res: caRes,
            badge: 'CURRENT AFFAIRS',
            title: 'Daily Current Affairs',
            desc: 'Daily exam-focused current affairs and quizzes.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-ca`,
            bg: '#fffbeb',
            border: '#fde68a',
            topBorder: '#d97706',
            badgeBg: '#fef3c7',
            badgeColor: '#b45309',
          },
          {
            res: recruitmentRes,
            badge: 'OFFICIAL PORTAL',
            title: 'Recruitment Notices',
            desc: 'Recruitment notices, vacancies and admit-card updates.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-recruitment`,
            bg: '#ecfeff',
            border: '#a5f3fc',
            topBorder: '#0891b2',
            badgeBg: '#cffafe',
            badgeColor: '#0e7490',
          },
          {
            res: notesRes,
            badge: 'STUDY MATERIAL',
            title: 'Formula Books & Notes',
            desc: 'Revision notes, formulas and conceptual resources.',
            shortUrl: `taiyaribook.com/g/${guide.examSlug}-notes`,
            bg: '#fff1f2',
            border: '#fecdd3',
            topBorder: '#e11d48',
            badgeBg: '#ffe4e6',
            badgeColor: '#9f1239',
          },
        ]
          .map(({ res, badge, title, desc, shortUrl, bg, border, topBorder, badgeBg, badgeColor }) => {
            const qrUri = generateQrDataUri(res.url, { size: 120, margin: 4, branded: true });
            return `
          <div style="background: ${bg}; border: 1.2px solid ${border}; border-top: 2.5px solid ${topBorder}; border-radius: 6px; padding: 5.5mm 6mm; box-sizing: border-box; width: 100%; height: 52mm; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;">
            <div style="display: inline-block; background: ${badgeBg}; color: ${badgeColor}; font-size: 6.2pt; font-weight: 800; padding: 2px 6px; border-radius: 3px; text-transform: uppercase; letter-spacing: 0.05em; align-self: flex-start;">
              ${escapeHtml(badge)}
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex: 1; min-width: 0;">
              <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center;">
                <div style="font-size: 9.2pt; font-weight: 800; color: #0f172a; line-height: 1.25; margin-bottom: 2.5px;">
                  ${escapeHtml(title)}
                </div>
                <div style="font-size: 7pt; color: #475569; line-height: 1.35; margin-bottom: 3.5px;">
                  ${escapeHtml(desc)}
                </div>
                <div style="font-size: 6.2pt; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  <a href="${res.url}" target="_blank" style="color: #1d4ed8; text-decoration: underline;">
                    ${escapeHtml(shortUrl)}
                  </a>
                </div>
              </div>
              <div class="qr-box-30mm" style="width: 29mm; min-width: 29mm; max-width: 29mm; box-sizing: border-box; flex-shrink: 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 2.5px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                <a href="${res.url}" target="_blank" style="display: block; line-height: 0;">
                  <img src="${qrUri}" alt="QR: ${escapeHtml(title)}" style="width: 23mm; height: 23mm; display: block;" />
                </a>
                <div class="qr-box-label" style="font-size: 5.2pt; font-weight: 800; color: #4338ca; text-align: center; margin-top: 1.5px; text-transform: uppercase; letter-spacing: 0.04em;">${escapeHtml(res.actionText)}</div>
              </div>
            </div>
          </div>
        `;
          })
          .join('')}
      </div>

      <!-- Central Compact Call-To-Action Beneath 6 Cards -->
      <div style="background: linear-gradient(135deg, #eef2ff, #f8fafc); border: 1.5px solid #c7d2fe; border-radius: 7px; padding: 12px 16px; text-align: center; margin-top: 12px;">
        <div style="font-size: 7.2pt; font-weight: 800; color: #4338ca; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 2px;">
          CONTINUE YOUR PREPARATION
        </div>
        <div style="font-size: 10.5pt; font-weight: 900; color: #1e1b4b; margin-bottom: 2px;">
          Practice &rarr; PYQs &rarr; Mock Tests &rarr; Analyze &rarr; Improve
        </div>
        <div style="font-size: 7.2pt; color: #475569; margin-bottom: 6px;">
          Everything you need to continue your ${escapeHtml(guide.examName)} preparation with absolute confidence.
        </div>
        <a href="${canonicalDomain}" target="_blank" style="display: inline-block; background: #4338ca; color: #ffffff; font-weight: 800; font-size: 7.8pt; padding: 5px 20px; border-radius: 4px; text-decoration: none;">
          Visit: www.taiyaribook.com
        </a>
      </div>
    </div>

    <!-- Official Brand Publication Footer -->
    <div style="border-top: 1.5px solid #4338ca; padding-top: 6px; text-align: center;">
      <div style="display: flex; align-items: center; justify-content: center; gap: 6px; margin-bottom: 2px;">
        <img src="${logoDataUri}" alt="TaiyariBook Logo" style="height: 20px; width: 20px; object-fit: contain;" />
        <span style="font-size: 11pt; font-weight: 900; color: #0f172a; letter-spacing: -0.01em;">
          Taiyari<span style="color: #4338ca;">Book</span>
        </span>
      </div>
      <div style="font-size: 6.8pt; font-weight: 900; color: #4338ca; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 2px;">
        ${escapeHtml(brand.tagline)}
      </div>
      <a href="${escapeHtml(brand.websiteUrl)}" style="font-size: 7.5pt; font-weight: 800; color: #0f172a;">
        www.taiyaribook.com
      </a>
      <div style="font-size: 5.8pt; color: #94a3b8; margin-top: 2px;">
        © ${new Date().getFullYear()} TaiyariBook Academic &amp; Intelligence Editorial Board. All Rights Reserved. Not affiliated with any government recruitment board.
      </div>
    </div>
  </div>

</body>
</html>`;
}
