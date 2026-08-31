'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  Calendar, 
  ArrowRight, 
  Tag, 
  Globe, 
  TrendingUp, 
  Landmark, 
  Trees, 
  Cpu, 
  FileText,
  CheckCircle2
} from 'lucide-react';

export const UPSCCurrentAffairs: React.FC = () => {
  const [selectedTag, setSelectedTag] = useState<'all' | 'prelims' | 'mains' | 'both'>('all');

  const currentAffairsList = [
    {
      id: 'ca-1',
      title: 'Digital Personal Data Protection (DPDP) Act & Right to Privacy Jurisprudence',
      date: 'August 2026',
      tag: 'both',
      category: 'Polity & Governance',
      icon: Landmark,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      summary: 'Data Fiduciaries compliance, Data Protection Board of India mandate, Puttaswamy 3-fold proportionality test, and international cross-border transfers.',
      prelimsPoints: 'Key definitions (Significant Data Fiduciary, Consent Manager), exemptions under Sec 17, and monetary penalties up to ₹250 crore.',
      mainsPoints: 'Balance between state surveillance, citizen digital autonomy, impact on Right to Information (RTI Sec 8(1)(j) amendment).',
    },
    {
      id: 'ca-2',
      title: 'India-Middle East-Europe Economic Corridor (IMEC) & Red Sea Geopolitics',
      date: 'August 2026',
      tag: 'both',
      category: 'International Relations',
      icon: Globe,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      summary: 'Multimodal ship-to-rail transit network connecting India, UAE, Saudi Arabia, Jordan, Israel, and Europe as an alternative trade infrastructure.',
      prelimsPoints: 'Ports involved (Jawaharlal Nehru Port, Fujairah, Haifa, Piraeus), Bab-el-Mandeb strait geography, and participating G20 nations.',
      mainsPoints: 'Countering China’s BRI, de-risking global maritime chokepoints, clean energy hydrogen pipelines, and India’s strategic autonomy in West Asia.',
    },
    {
      id: 'ca-3',
      title: 'Monetary Policy Committee (MPC) Inflation Targeting & Food Price Volatility',
      date: 'August 2026',
      tag: 'prelims',
      category: 'Indian Economy',
      icon: TrendingUp,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
      summary: 'CPI headline vs core inflation dynamics, Repo rate policy stance, and liquidity management via Standing Deposit Facility (SDF).',
      prelimsPoints: 'Statutory basis of MPC under RBI Act Sec 45ZB (6 members, Governor casting vote), target 4% (+/-2%), and CPI weighting (Food: 45.86%).',
      mainsPoints: 'Supply-side bottlenecks vs interest rate transmission, agricultural cold chain infrastructure, and fiscal-monetary coordination.',
    },
    {
      id: 'ca-4',
      title: 'Kunming-Montreal Global Biodiversity Framework & India’s 30x30 Target',
      date: 'August 2026',
      tag: 'mains',
      category: 'Environment & Ecology',
      icon: Trees,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      summary: 'Target 3 of CBD COP15 mandating protection of 30% of degraded terrestrial and marine ecosystems by 2030 through Other Effective Area-based Conservation Measures (OECMs).',
      prelimsPoints: 'CBD protocols (Cartagena, Nagoya), National Biodiversity Authority (NBA), and Biodiversity Heritage Sites (BHS).',
      mainsPoints: 'Reconciling conservation with indigenous forest dwellers’ rights under FRA 2006, compensatory afforestation (CAMPA), and green finance gaps.',
    }
  ];

  const filteredAffairs = selectedTag === 'all'
    ? currentAffairsList
    : currentAffairsList.filter((item) => item.tag === selectedTag || item.tag === 'both');

  return (
    <section id="current-affairs-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              UPSC Current Affairs Hub
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Thematic Current Affairs Analysis
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exam-relevant editorial breakdowns tagged explicitly for Prelims MCQs and Mains analytical dimensions.
          </p>
        </div>

        {/* Tag Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setSelectedTag('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedTag === 'all' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Themes
          </button>
          <button
            onClick={() => setSelectedTag('prelims')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedTag === 'prelims' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Prelims Pointers
          </button>
          <button
            onClick={() => setSelectedTag('mains')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedTag === 'mains' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mains Analysis
          </button>
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredAffairs.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-purple-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${item.color}`}>
                      {item.category}
                    </span>
                    <span className="text-[11px] font-extrabold uppercase text-purple-700 bg-purple-100 px-2 py-0.5 rounded">
                      {item.tag === 'both' ? 'Prelims & Mains' : `${item.tag} Focus`}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">{item.date}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-purple-700 transition-colors">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.summary}
                </p>

                {/* Prelims & Mains Tagged Boxes */}
                <div className="space-y-2 pt-2 border-t border-slate-200/80 text-xs">
                  <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                    <span className="font-bold text-amber-900 text-[10.5px] uppercase tracking-wider block">
                      📌 Prelims High-Yield Facts:
                    </span>
                    <p className="text-slate-700 text-[11px] mt-0.5">{item.prelimsPoints}</p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-200/80">
                    <span className="font-bold text-indigo-900 text-[10.5px] uppercase tracking-wider block">
                      ✍️ Mains Analytical Angles:
                    </span>
                    <p className="text-slate-700 text-[11px] mt-0.5">{item.mainsPoints}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/current-affairs"
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-purple-50 text-purple-700 border border-purple-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Read Full Issue Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default UPSCCurrentAffairs;
