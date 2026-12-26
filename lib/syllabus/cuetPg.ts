import { CUET_PG_PAPERS } from './cuetPgPapers.ts';
import type { MapBlock, SyllabusGuide } from './types.ts';

const total = CUET_PG_PAPERS.reduce((n, g) => n + g.papers.length, 0);
const block = (index: number): MapBlock => {
  const { name, papers } = CUET_PG_PAPERS[index];
  return { name, note: papers.length === 1 ? ['1 paper', '1 पेपर'] : [`${papers.length} papers`, `${papers.length} पेपर`], weight: 1 };
};

export const cuetPg: SyllabusGuide = {
  slug: 'cuet-pg',
  formSlug: 'cuet-pg-2027',
  exam: ['CUET PG 2027', 'सीयूईटी पीजी 2027'],
  heading: ['CUET PG syllabus and paper codes 2027', 'सीयूईटी पीजी सिलेबस और पेपर कोड 2027'],
  seoTitle: ['CUET PG Syllabus 2027, Paper Codes and Exam Pattern', 'CUET PG सिलेबस 2027, पेपर कोड और परीक्षा पैटर्न'],
  description: [
    `Find your CUET PG 2027 paper code from all ${total} papers, see which 43 papers were dropped, the new LLB paper, the exam pattern and marking.`,
    `CUET PG 2027 के सभी ${total} पेपर में से अपना पेपर कोड खोजें। हटाए गए 43 पेपर, नया LLB पेपर, परीक्षा पैटर्न और अंक योजना देखें।`,
  ],
  lead: [
    `Search all ${total} papers on the NTA list to find your code. 43 papers were dropped this year, so check yours before you apply.`,
    `NTA की सूची के सभी ${total} पेपर में से अपना कोड खोजें। इस साल 43 पेपर हटाए गए हैं, इसलिए आवेदन से पहले अपना पेपर जांच लें।`,
  ],
  lastDate: '2027-01-11',
  updated: '2026-12-26',
  stats: [
    { value: '75', label: ['questions in a paper', 'हर पेपर में प्रश्न'] },
    { value: '300', label: ['marks', 'अंक'] },
    { value: ['90 min', '90 मिनट'], label: ['on a computer', 'कंप्यूटर पर'] },
  ],
  map: [[block(1), block(2)], [block(0), block(3)], [block(4), block(5)]],
  sections: [
    {
      id: 'papers', kind: 'papers', title: ['Find your paper code', 'अपना पेपर कोड खोजें'],
      intro: ['You can choose up to four papers. Universities can use different codes for similar courses, so check the code on the website of each university you want.', 'आप अधिकतम चार पेपर चुन सकते हैं। एक जैसे कोर्स के लिए अलग-अलग विश्वविद्यालय अलग कोड रख सकते हैं, इसलिए हर विश्वविद्यालय की वेबसाइट पर कोड जांचें।'],
      groups: CUET_PG_PAPERS,
    },
    {
      id: 'changes', kind: 'table', title: ['What changed for 2027', '2027 में क्या बदला'],
      rows: [
        [['New paper', 'नया पेपर'], ['COQP23, for the three-year LLB', 'COQP23, तीन साल के LLB के लिए']],
        [['Papers dropped', 'हटाए गए पेपर'], ['43, each with fewer than 500 candidates in 2026', '43, जिनमें 2026 में 500 से कम उम्मीदवार थे']],
        [['Acharya', 'आचार्य'], ['Only Shiksha Shastri B.Ed. (ACQP01) is left', 'सिर्फ़ शिक्षा शास्त्री B.Ed. (ACQP01) बचा है']],
        [['MTech', 'एमटेक'], ['Mechanical, chemical, textile, dairy, water and nano papers are gone', 'मैकेनिकल, केमिकल, टेक्सटाइल, डेयरी, वाटर और नैनो के पेपर हटे']],
        [['Humanities', 'मानविकी'], ['Dance, theatre, museology, pottery, textile design, percussion and Rabindra Sangit are gone', 'नृत्य, रंगमंच, संग्रहालय विज्ञान, पॉटरी, टेक्सटाइल डिज़ाइन, ताल वाद्य और रवींद्र संगीत हटे']],
        [['Science', 'विज्ञान'], ['Architecture and planning, material science, atmospheric science and poultry are gone', 'आर्किटेक्चर एवं प्लानिंग, मटेरियल साइंस, वायुमंडलीय विज्ञान और पोल्ट्री हटे']],
        [['Languages', 'भाषाएं'], ['All 41 are kept', 'सभी 41 बनी हुई हैं']],
      ],
      note: ['If your subject was dropped, NTA asks you to see the admission notice of the university itself.', 'अगर आपका विषय हट गया है, तो NTA के अनुसार सीधे उस विश्वविद्यालय की प्रवेश सूचना देखें।'],
    },
    {
      id: 'pattern', kind: 'table', title: ['Exam pattern', 'परीक्षा पैटर्न'],
      rows: [
        [['Each paper', 'हर पेपर'], ['75 questions, 300 marks, 90 minutes', '75 प्रश्न, 300 अंक, 90 मिनट']],
        [['Right answer', 'सही उत्तर'], ['+4 marks', '+4 अंक']],
        [['Wrong answer', 'गलत उत्तर'], ['−1 mark', '−1 अंक']],
        [['Not answered', 'उत्तर नहीं दिया'], '0'],
        [['Language of the paper', 'पेपर की भाषा'], ['English and Hindi for most papers. MTech and higher sciences only in English. Language papers in that language. Acharya in Sanskrit', 'ज़्यादातर पेपर अंग्रेज़ी और हिंदी में। एमटेक और उच्च विज्ञान सिर्फ़ अंग्रेज़ी में। भाषा के पेपर उसी भाषा में। आचार्य संस्कृत में']],
        [['Exam dates', 'परीक्षा तिथि'], ['From 2 March 2027', '2 मार्च 2027 से']],
      ],
    },
    {
      id: 'syllabus', kind: 'text', title: ['Where the topic list is', 'टॉपिक की सूची कहां है'],
      intro: ['Each paper has its own syllabus. NTA publishes them on its CUET PG page, linked under Sources below. Find your paper code above first, then open the syllabus with the same code.', 'हर पेपर का अपना सिलेबस है। NTA इन्हें अपने CUET PG पेज पर देता है, जिसका लिंक नीचे स्रोत में है। पहले ऊपर अपना पेपर कोड खोजें, फिर उसी कोड का सिलेबस खोलें।'],
    },
    {
      id: 'cut-off', kind: 'text', title: ['Cut-off', 'कट ऑफ'],
      intro: ['NTA does not set a cut-off or a pass mark for CUET PG. It gives you a score card. Each university then makes its own merit list, so the cut-off is different for every university, course and category. Look for the last round of admission lists on the website of the university you want.', 'NTA CUET PG की कोई कट ऑफ या पास अंक तय नहीं करता। वह आपको स्कोर कार्ड देता है। फिर हर विश्वविद्यालय अपनी मेरिट सूची बनाता है, इसलिए कट ऑफ हर विश्वविद्यालय, कोर्स और वर्ग में अलग होती है। जिस विश्वविद्यालय में जाना है, उसकी वेबसाइट पर पिछली प्रवेश सूचियां देखें।'],
    },
    { id: 'selection', kind: 'steps', title: ['From exam to admission', 'परीक्षा से प्रवेश तक'], items: [['Computer test', 'कंप्यूटर आधारित परीक्षा'], ['Answer key and result', 'उत्तर कुंजी और परिणाम'], ['Apply to each university', 'हर विश्वविद्यालय में आवेदन'], ['Counselling and admission', 'काउंसलिंग और प्रवेश']] },
    {
      id: 'prepare', kind: 'tips', title: ['How to prepare', 'तैयारी कैसे करें'],
      items: [
        ['Fix your paper codes before you study. Two courses with similar names can need different papers.', 'पढ़ाई शुरू करने से पहले पेपर कोड तय करें। मिलते-जुलते नाम वाले दो कोर्स के पेपर अलग हो सकते हैं।'],
        ['Practise at 72 seconds a question. That is the time you get for 75 questions in 90 minutes.', 'हर प्रश्न 72 सेकंड में करने का अभ्यास करें। 90 मिनट में 75 प्रश्न के लिए इतना ही समय मिलता है।'],
        ['Guess only when you can rule out some options. One wrong answer takes away a quarter of what a right one gives.', 'अंदाज़ा तभी लगाएं जब कुछ विकल्प हटा सकें। एक गलत उत्तर, सही उत्तर के अंकों का एक चौथाई काट लेता है।'],
      ],
    },
  ],
  faqs: [
    { q: ['How many papers can I choose in CUET PG 2027?', 'CUET PG 2027 में कितने पेपर चुन सकते हैं?'], a: ['Up to four. The basic fee covers two, and each extra paper costs more.', 'अधिकतम चार। मूल फीस में दो पेपर शामिल हैं, हर अतिरिक्त पेपर की फीस अलग है।'] },
    { q: ['Is there a CUET PG paper for LLB?', 'क्या LLB के लिए CUET PG पेपर है?'], a: ['Yes. COQP23 is a new paper in 2027 for the three-year LLB. LLM has its own code, COQP14.', 'हां। COQP23 तीन साल के LLB के लिए 2027 का नया पेपर है। LLM का अलग कोड है, COQP14।'] },
    { q: ['Is there an age limit for CUET PG?', 'क्या CUET PG में आयु सीमा है?'], a: ['No, not for the test. A university can have its own rule.', 'परीक्षा के लिए नहीं। विश्वविद्यालय का अपना नियम हो सकता है।'] },
    { q: ['What is the last date for CUET PG 2027?', 'CUET PG 2027 की अंतिम तिथि क्या है?'], a: ['11 January 2027. With an extra ₹500, you can apply from 12 to 15 January.', '11 जनवरी 2027। ₹500 अतिरिक्त देकर 12 से 15 जनवरी तक भी आवेदन कर सकते हैं।'] },
  ],
  sources: [
    { name: ['NTA information bulletin for CUET PG 2027', 'NTA सूचना बुलेटिन, CUET PG 2027'], url: 'https://nta.gov.in/uploads/Information_Bulletion_of_CUET_PG_2027_e9d18801d9.pdf' },
    { name: ['NTA CUET PG page, with the syllabus of each paper', 'NTA का CUET PG पेज, हर पेपर के सिलेबस के साथ'], url: 'https://nta.gov.in/exams/cuet-pg/' },
  ],
};
