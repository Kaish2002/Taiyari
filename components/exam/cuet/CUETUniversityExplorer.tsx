'use client';

import React, { useState } from 'react';
import { 
  Building, 
  Search, 
  ExternalLink, 
  MapPin, 
  CheckCircle2, 
  BookOpen, 
  Sparkles,
  Info,
  ChevronRight
} from 'lucide-react';
import { CUET_UNIVERSITIES, CUETUniversity } from './cuetData';

export const CUETUniversityExplorer: React.FC = () => {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedUniId, setSelectedUniId] = useState<string>('du');

  const filteredUnis = CUET_UNIVERSITIES.filter((u) => {
    const matchType = selectedType === 'all' || u.type === selectedType;
    const matchSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchSearch;
  });

  const activeUni = CUET_UNIVERSITIES.find((u) => u.id === selectedUniId) || CUET_UNIVERSITIES[0];

  return (
    <section id="university-explorer-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Building className="w-3.5 h-3.5 text-indigo-600" />
              Participating Higher Education Institutions
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Explore Universities & Programmes
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Check required CUET subject combinations, eligibility criteria, and official admission portals across Central, State, and Deemed universities.
          </p>
        </div>
      </div>

      {/* Dynamic List Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5 mb-6">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Dynamic Participating University Network:</strong> The list of participating universities and their programme requirements is dynamic and configured annually. Always verify the latest programme eligibility and seat matrices on each university&apos;s official portal.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 mb-6">
        {/* Type Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 scrollbar-none">
          {['all', 'Central', 'State', 'Deemed', 'Private'].map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedType === t
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t === 'all' ? 'All University Types' : `${t} Universities`}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search university or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
      </div>

      {/* Grid: University List + Active University Programme Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Scrollable University List (5 Cols) */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
          {filteredUnis.map((uni) => {
            const isSelected = selectedUniId === uni.id;
            return (
              <div
                key={uni.id}
                onClick={() => setSelectedUniId(uni.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-400/20'
                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200/80 hover:border-indigo-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-900 text-sm truncate">
                      {uni.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                      {uni.type} University
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <MapPin className="w-3 h-3 text-slate-400" /> {uni.location}
                    </span>
                  </div>
                </div>

                <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-indigo-600 translate-x-0.5' : 'text-slate-400'}`} />
              </div>
            );
          })}
        </div>

        {/* Right: Active University Detail & Programme Explorer (7 Cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/30 to-white p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                  {activeUni.type} University
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  {activeUni.name}
                </h3>
                <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {activeUni.location}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={activeUni.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <span>Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Admission Portal Link */}
            <div className="p-3 rounded-xl bg-white border border-indigo-200 text-xs text-slate-700 flex items-center justify-between">
              <span className="font-semibold text-slate-900">Official Admission Portal:</span>
              <span className="font-bold text-indigo-700">{activeUni.admissionPortal}</span>
            </div>

            {/* Popular Programmes & CUET Combination Requirements */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Popular Undergraduate Programmes & Required CUET Mapping:
              </span>
              
              <div className="space-y-2.5">
                {activeUni.popularProgrammes.map((prog, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                        {prog.name}
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {prog.degree}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <strong>CUET Subject Rule:</strong> {prog.cuetEligibility}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[10px] text-slate-400 font-bold">REQUIRED:</span>
                      {prog.requiredSubjects.map((rs, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.2 rounded bg-indigo-50 text-indigo-800 text-[10px] font-bold border border-indigo-200"
                        >
                          {rs}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-100/60 border border-indigo-200 text-[11px] text-indigo-900">
            <strong>Candidate Note:</strong> Merit for each programme is computed exclusively from the CUET subjects mandated in the university&apos;s prospectus.
          </div>
        </div>

      </div>
    </section>
  );
};

export default CUETUniversityExplorer;
