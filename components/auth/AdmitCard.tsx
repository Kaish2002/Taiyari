import type { ReactNode } from 'react';
import { User } from 'lucide-react';

/* The student's account drawn as an exam admit card. It is blank on the sign-in page and
   fills in as they type their name and answer the personalisation questions. */

const BARCODE = 'repeating-linear-gradient(90deg,#0f172a 0 2px,transparent 2px 4px,#0f172a 4px 5px,transparent 5px 9px,#0f172a 9px 12px,transparent 12px 14px,#0f172a 14px 15px,transparent 15px 19px)';

export function Barcode() {
  return <span aria-hidden className="h-[30px] w-[95px] shrink-0" style={{ backgroundImage: BARCODE }} />;
}

function Field({ label, value, isActive, isWide = false }: { label: string; value?: string; isActive: boolean; isWide?: boolean }) {
  const line = isActive ? 'border-brand-700' : 'border-slate-400';
  return (
    <div className={`border-b-2 pb-0.5 transition-colors ${line} ${value ? 'border-solid' : 'border-dotted'} ${isWide ? 'col-span-2' : ''}`}>
      <dt className="text-xs leading-4 text-slate-600">{label}</dt>
      <dd className={`h-[22px] truncate font-display text-base font-extrabold leading-[22px] ${isActive ? 'text-brand-700' : 'text-slate-900'}`}>
        {value || <span className="sr-only">Not filled in yet</span>}
      </dd>
    </div>
  );
}

interface AdmitCardProps {
  name?: string;
  photoUrl?: string | null;
  exam?: string;
  stage?: string;
  /** The line being filled in now. */
  active?: 'name' | 'exam' | 'stage';
  /** What the tear-off stub says. Without it the card has no stub. */
  stub?: ReactNode;
  /** Colour behind the card, seen through the round bites where the stub tears off. */
  biteClass?: string;
  isStamped?: boolean;
  stampText?: string;
  /** Half as high, with exam and stage side by side. */
  isCompact?: boolean;
}

export function AdmitCard({ name, photoUrl, exam, stage, active, stub, biteClass = 'bg-brand-950', isStamped = false, stampText = 'Ready', isCompact = false }: AdmitCardProps) {
  const initial = name?.trim().charAt(0).toUpperCase();
  return (
    <div className="relative overflow-hidden rounded-[18px] bg-white text-left text-slate-900">
      <div className="flex h-10 items-center justify-between bg-brand-600 px-4 text-white">
        <span className="font-display text-[15px] font-extrabold">Admit card</span>
        <span className="text-[13px] font-semibold">Free account</span>
      </div>

      <div className={`flex ${isCompact ? 'gap-3.5 p-3.5' : 'gap-4 p-4'}`}>
        <div className={`flex ${isCompact ? 'h-[86px] w-[66px]' : 'h-[126px] w-[88px]'} shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg ${photoUrl || initial ? 'bg-saffron-200' : 'border-2 border-dashed border-slate-400'}`}>
          {photoUrl ? (
            <img src={photoUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
          ) : initial ? (
            <span aria-hidden className={`font-display font-extrabold text-brand-700 ${isCompact ? 'text-4xl' : 'text-5xl'}`}>{initial}</span>
          ) : (
            <>
              <User aria-hidden strokeWidth={1.6} className="h-9 w-9 text-slate-400" />
              <span className="text-xs font-semibold text-slate-600">You</span>
            </>
          )}
        </div>
        <dl className={`min-w-0 flex-1 ${isCompact ? 'grid grid-cols-[minmax(0,1fr)_auto] content-between gap-x-3' : 'flex flex-col justify-between'}`}>
          <Field label="Candidate" value={name} isActive={active === 'name'} isWide={isCompact} />
          <Field label="Exam" value={exam} isActive={active === 'exam'} />
          <Field label="Stage" value={stage} isActive={active === 'stage'} />
        </dl>
      </div>

      {stub && (
        <>
          <div className="mx-[18px] border-t-2 border-dashed border-slate-300" />
          <div className="flex h-[60px] items-center justify-between gap-4 px-5 text-[13px] leading-[18px] text-slate-700">{stub}</div>
          <span aria-hidden className={`absolute -left-[11px] bottom-[50px] h-[22px] w-[22px] rounded-full ${biteClass}`} />
          <span aria-hidden className={`absolute -right-[11px] bottom-[50px] h-[22px] w-[22px] rounded-full ${biteClass}`} />
        </>
      )}

      {isStamped && (
        <span aria-hidden className={`tb-stamp absolute right-5 ${isCompact ? 'top-[52px]' : 'top-[130px]'} rounded-lg border-[3px] border-current bg-white/90 px-3 py-1.5 font-display text-lg font-extrabold leading-none text-emerald-700 outline outline-2 outline-offset-2 outline-current`}>
          {stampText}
        </span>
      )}
    </div>
  );
}

/** Logo on the dark background of the sign-in and personalisation screens. */
export function CardScreenLogo() {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/logo.png" alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
      <span className="font-display text-[17px] font-extrabold text-white">
        Taiyari <span className="text-brand-300">Book</span>
      </span>
    </span>
  );
}
