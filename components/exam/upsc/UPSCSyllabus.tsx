'use client';

import React, { useState } from 'react';
import { 
  BookOpen, 
  ChevronDown, 
  ChevronRight, 
  CheckCircle2, 
  FileText, 
  Sparkles,
  Layers,
  Award
} from 'lucide-react';

export const UPSCSyllabus: React.FC = () => {
  const [activeStage, setActiveStage] = useState<'prelims' | 'mains' | 'optional'>('prelims');
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({
    'p-gs1': true,
    'm-gs1': true
  });

  const toggleTopic = (id: string) => {
    setExpandedTopics((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const prelimsSyllabus = [
    {
      id: 'p-gs1',
      title: 'Paper I — General Studies (200 Marks / 2 Hours)',
      badge: 'Merit Determining',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      topics: [
        'Current events of national and international importance.',
        'History of India and Indian National Movement.',
        'Indian and World Geography - Physical, Social, Economic Geography of India and the World.',
        'Indian Polity and Governance - Constitution, Political System, Panchayati Raj, Public Policy, Rights Issues, etc.',
        'Economic and Social Development - Sustainable Development, Poverty, Inclusion, Demographics, Social Sector Initiatives, etc.',
        'General issues on Environmental Ecology, Bio-diversity and Climate Change - that do not require subject specialization.',
        'General Science.'
      ]
    },
    {
      id: 'p-csat',
      title: 'Paper II — General Studies II / CSAT (200 Marks / 2 Hours)',
      badge: 'Qualifying (33% Min)',
      badgeColor: 'bg-maroon-100 text-maroon-800 border-maroon-200',
      topics: [
        'Comprehension.',
        'Interpersonal skills including communication skills.',
        'Logical reasoning and analytical ability.',
        'Decision-making and problem-solving.',
        'General mental ability.',
        'Basic numeracy (numbers and their relations, orders of magnitude, etc.) (Class X level).',
        'Data interpretation (charts, graphs, tables, data sufficiency etc. — Class X level).'
      ]
    }
  ];

  const mainsSyllabus = [
    {
      id: 'm-qual',
      title: 'Qualifying Papers: Paper A (Indian Language) & Paper B (English)',
      badge: '300 Marks Each • 25% Qualifying',
      badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      topics: [
        'Comprehension of given passages.',
        'Precis Writing.',
        'Usage and Vocabulary.',
        'Short Essays.',
        'Translation from English to the Indian Language and vice-versa (for Paper A).'
      ]
    },
    {
      id: 'm-essay',
      title: 'Paper I — Essay (250 Marks)',
      badge: 'Counted for Merit',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      topics: [
        'Candidates may be required to write essays on multiple topics (Section A & Section B).',
        'Expected to keep closely to the subject of the essay, arrange their ideas in orderly fashion, and write concisely.',
        'Credit will be given for effective and coherent expression.'
      ]
    },
    {
      id: 'm-gs1',
      title: 'Paper II — General Studies I (Indian Heritage and Culture, History and Geography of the World and Society)',
      badge: '250 Marks',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      topics: [
        'Indian culture will cover the salient aspects of Art Forms, literature and Architecture from ancient to modern times.',
        'Modern Indian history from about the middle of the eighteenth century until the present- significant events, personalities, issues.',
        'The Freedom Struggle — its various stages and important contributors/contributions from different parts of the country.',
        'Post-independence consolidation and reorganization within the country.',
        'History of the world will include events from 18th century such as industrial revolution, world wars, redrawal of national boundaries, colonization, decolonization, political philosophies like communism, capitalism, socialism etc.— their forms and effect on the society.',
        'Salient features of Indian Society, Diversity of India.',
        'Role of women and women’s organization, population and associated issues, poverty and developmental issues, urbanization, their problems and their remedies.',
        'Effects of globalization on Indian society; Social empowerment, communalism, regionalism & secularism.',
        'Salient features of world’s physical geography; Distribution of key natural resources across the world; Factors responsible for location of primary, secondary, and tertiary sector industries.',
        'Important Geophysical phenomena such as earthquakes, Tsunami, Volcanic activity, cyclone etc., geographical features and their location-changes in critical geographical features and flora and fauna and the effects of such changes.'
      ]
    },
    {
      id: 'm-gs2',
      title: 'Paper III — General Studies II (Governance, Constitution, Polity, Social Justice and International Relations)',
      badge: '250 Marks',
      badgeColor: 'bg-maroon-100 text-maroon-800 border-maroon-200',
      topics: [
        'Indian Constitution—historical underpinnings, evolution, features, amendments, significant provisions and basic structure.',
        'Functions and responsibilities of the Union and the States, issues and challenges pertaining to the federal structure, devolution of powers and finances up to local levels and challenges therein.',
        'Separation of powers between various organs dispute redressal mechanisms and institutions.',
        'Comparison of the Indian constitutional scheme with that of other countries.',
        'Parliament and State legislatures—structure, functioning, conduct of business, powers & privileges and issues arising out of these.',
        'Structure, organization and functioning of the Executive and the Judiciary—Ministries and Departments of the Government; pressure groups and formal/informal associations and their role in the Polity.',
        'Salient features of the Representation of People’s Act.',
        'Appointment to various Constitutional posts, powers, functions and responsibilities of various Constitutional Bodies.',
        'Statutory, regulatory and various quasi-judicial bodies.',
        'Government policies and interventions for development in various sectors and issues arising out of their design and implementation.',
        'Development processes and the development industry — the role of NGOs, SHGs, various groups and associations, donors, charities, institutional and other stakeholders.',
        'Welfare schemes for vulnerable sections of the population by the Centre and States and the performance of these schemes; mechanisms, laws, institutions and Bodies constituted for the protection and betterment of these vulnerable sections.',
        'Issues relating to development and management of Social Sector/Services relating to Health, Education, Human Resources.',
        'Issues relating to poverty and hunger.',
        'Important aspects of governance, transparency and accountability, e-governance- applications, models, successes, limitations, and potential; citizens charters, transparency & accountability and institutional and other measures.',
        'Role of civil services in a democracy.',
        'India and its neighborhood- relations.',
        'Bilateral, regional and global groupings and agreements involving India and/or affecting India’s interests.',
        'Effect of policies and politics of developed and developing countries on India’s interests, Indian diaspora.',
        'Important International institutions, agencies and fora- their structure, mandate.'
      ]
    },
    {
      id: 'm-gs3',
      title: 'Paper IV — General Studies III (Technology, Economic Development, Bio-diversity, Environment, Security and Disaster Management)',
      badge: '250 Marks',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      topics: [
        'Indian Economy and issues relating to planning, mobilization, of resources, growth, development and employment.',
        'Inclusive growth and issues arising from it.',
        'Government Budgeting.',
        'Major crops-cropping patterns in various parts of the country, - different types of irrigation and irrigation systems storage, transport and marketing of agricultural produce and issues and related constraints; e-technology in the aid of farmers.',
        'Issues related to direct and indirect farm subsidies and minimum support prices; Public Distribution System- objectives, functioning, limitations, revamping; issues of buffer stocks and food security; Technology missions; economics of animal-rearing.',
        'Food processing and related industries in India- scope’ and significance, location, upstream and downstream requirements, supply chain management.',
        'Land reforms in India.',
        'Effects of liberalization on the economy, changes in industrial policy and their effects on industrial growth.',
        'Infrastructure: Energy, Ports, Roads, Airports, Railways etc.',
        'Investment models.',
        'Science and Technology- developments and their applications and effects in everyday life.',
        'Achievements of Indians in science & technology; indigenization of technology and developing new technology.',
        'Awareness in the fields of IT, Space, Computers, robotics, nano-technology, bio-technology and issues relating to intellectual property rights.',
        'Conservation, environmental pollution and degradation, environmental impact assessment.',
        'Disaster and disaster management.',
        'Linkages between development and spread of extremism.',
        'Role of external state and non-state actors in creating challenges to internal security.',
        'Challenges to internal security through communication networks, role of media and social networking sites in internal security challenges, basics of cyber security; money-laundering and its prevention.',
        'Security challenges and their management in border areas - linkages of organized crime with terrorism.',
        'Various Security forces and agencies and their mandate.'
      ]
    },
    {
      id: 'm-gs4',
      title: 'Paper V — General Studies IV (Ethics, Integrity and Aptitude)',
      badge: '250 Marks',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      topics: [
        'Ethics and Human Interface: Essence, determinants and consequences of Ethics in-human actions; dimensions of ethics; ethics - in private and public relationships. Human Values - lessons from the lives and teachings of great leaders, reformers and administrators; role of family society and educational institutions in inculcating values.',
        'Attitude: content, structure, function; its influence and relation with thought and behaviour; moral and political attitudes; social influence and persuasion.',
        'Aptitude and foundational values for Civil Service, integrity, impartiality and non-partisanship, objectivity, dedication to public service, empathy, tolerance and compassion towards the weaker-sections.',
        'Emotional intelligence-concepts, and their utilities and application in administration and governance.',
        'Contributions of moral thinkers and philosophers from India and world.',
        'Public/Civil service values and Ethics in Public administration: Status and problems; ethical concerns and dilemmas in government and private institutions; laws, rules, regulations and conscience as sources of ethical guidance; accountability and ethical governance; strengthening of ethical and moral values in governance; ethical issues in international relations and funding; corporate governance.',
        'Probity in Governance: Concept of public service; Philosophical basis of governance and probity; Information sharing and transparency in government, Right to Information, Codes of Ethics, Codes of Conduct, Citizen’s Charters, Work culture, Quality of service delivery, Utilization of public funds, challenges of corruption.',
        'Case Studies on above issues.'
      ]
    }
  ];

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-maroon-50 text-maroon-800 border border-maroon-200">
              <BookOpen className="w-3.5 h-3.5 text-maroon-600" />
              Official UPSC Curriculum
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Complete UPSC CSE Syllabus
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exhaustive, official notification syllabus lines for Prelims, Mains Papers, and Optional subjects.
          </p>
        </div>

        {/* Stage Selector */}
        <div className="flex max-w-full items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveStage('prelims')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'prelims' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PRELIMS
          </button>
          <button
            onClick={() => setActiveStage('mains')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'mains' ? 'bg-maroon-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            MAINS (GS I-IV & Essay)
          </button>
          <button
            onClick={() => setActiveStage('optional')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeStage === 'optional' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OPTIONALS
          </button>
        </div>
      </div>

      {/* Accordions */}
      <div className="space-y-3.5">
        {(activeStage === 'prelims' ? prelimsSyllabus : activeStage === 'mains' ? mainsSyllabus : []).map((paper) => {
          const isExpanded = expandedTopics[paper.id];

          return (
            <div
              key={paper.id}
              className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 transition-colors"
            >
              <button
                onClick={() => toggleTopic(paper.id)}
                className="w-full p-4.5 px-5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border shrink-0 ${paper.badgeColor}`}>
                    {paper.badge}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                    {paper.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
                    {paper.topics.length} Subtopics
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180 text-maroon-600' : ''}`} />
                </div>
              </button>

              {isExpanded && (
                <div className="p-5 pt-0 border-t border-slate-200/80 bg-white space-y-2.5 animate-in fade-in duration-150">
                  <ul className="space-y-2 text-xs text-slate-700 pt-3">
                    {paper.topics.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-maroon-600 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}

        {activeStage === 'optional' && (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <p className="text-sm font-bold text-slate-800">
              Browse syllabus details across 25+ official UPSC optional subjects:
            </p>
            <p className="text-xs text-slate-600 max-w-xl mx-auto">
              Select your specific optional subject in the &ldquo;Optional Subjects Explorer&rdquo; section above to view the complete official Paper I and Paper II syllabi.
            </p>
            <button
              onClick={() => {
                const el = document.getElementById('optional-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-xs transition-colors"
            >
              <span>Go to Optional Subjects Explorer</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default UPSCSyllabus;
