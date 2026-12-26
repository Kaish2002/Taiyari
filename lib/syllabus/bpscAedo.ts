import type { SyllabusGuide, Text } from './types.ts';

const generalStudies: Text[] = [
  ['General science', 'सामान्य विज्ञान'], ['National and international current events', 'राष्ट्रीय तथा अंतर्राष्ट्रीय समसामयिक घटनाएं'], ['History of India', 'भारत का इतिहास'], ['Main features of the history of Bihar', 'बिहार के इतिहास की प्रमुख विशेषताएं'],
  ['General geography', 'सामान्य भूगोल'], ['Geographical divisions and rivers of Bihar', 'बिहार के प्रमुख भौगोलिक प्रभाग और नदियां'], ['Indian polity', 'भारत की राज्य व्यवस्था'], ['Indian economy', 'भारत की आर्थिक व्यवस्था'],
  ['Changes in the economy of Bihar after independence', 'आज़ादी के बाद बिहार की अर्थव्यवस्था में प्रमुख परिवर्तन'], ['Indian national movement and the part played by Bihar', 'भारत का राष्ट्रीय आंदोलन और उसमें बिहार का योगदान'],
];

export const bpscAedo: SyllabusGuide = {
  slug: 'bpsc-aedo',
  formSlug: 'bpsc-aedo-2026',
  exam: ['BPSC AEDO 2026', 'BPSC AEDO 2026'],
  heading: ['BPSC AEDO syllabus 2026', 'BPSC AEDO सिलेबस 2026'],
  seoTitle: ['BPSC AEDO Syllabus 2026 and Exam Pattern', 'BPSC AEDO सिलेबस 2026 और परीक्षा पैटर्न'],
  description: [
    'Prelims and mains syllabus of BPSC AEDO from the official notice, marks of each paper, the option E rule, minimum marks and posts in each category.',
    'BPSC AEDO की प्रारंभिक और मुख्य परीक्षा का सिलेबस, हर पेपर के अंक, विकल्प E का नियम, न्यूनतम अंक और वर्गवार पद, विज्ञापन के अनुसार।',
  ],
  lead: [
    'Prelims and mains topics from Advt. No. 16/2026, for 935 posts of Assistant Education Development Officer.',
    'विज्ञापन संख्या 16/2026 के अनुसार प्रारंभिक और मुख्य परीक्षा के टॉपिक। सहायक शिक्षा विकास पदाधिकारी के 935 पद।',
  ],
  lastDate: '2026-12-31',
  feeLastDate: '2026-12-30',
  updated: '2026-12-26',
  stats: [
    { value: '935', label: ['posts', 'पद'] },
    { value: '150', label: ['prelims marks', 'प्रारंभिक अंक'] },
    { value: '200', label: ['mains marks in Papers 2 and 3', 'मुख्य पेपर 2 और 3 के अंक'] },
  ],
  map: [
    [{ name: ['Prelims: General Studies', 'प्रारंभिक: सामान्य अध्ययन'], note: ['150 marks, screening only', '150 अंक, सिर्फ़ छंटनी के लिए'], weight: 1 }],
    [
      { name: ['General Language', 'सामान्य भाषा'], note: ['100, pass only', '100, सिर्फ़ पास'], weight: 1 },
      { name: ['General Studies', 'सामान्य अध्ययन'], note: ['100 marks', '100 अंक'], weight: 1 },
      { name: ['General Aptitude', 'सामान्य योग्यता'], note: ['100 marks', '100 अंक'], weight: 1 },
    ],
  ],
  sections: [
    {
      id: 'pattern', kind: 'table', title: ['Exam pattern', 'परीक्षा पैटर्न'], head: [['Paper', 'पेपर'], ['Marks', 'अंक'], ['Time', 'समय']],
      rows: [
        [['Prelims: General Studies', 'प्रारंभिक: सामान्य अध्ययन'], '150', ['2 hours', '2 घंटे']],
        [['Mains 1: General Language (English 30, Hindi 70)', 'मुख्य 1: सामान्य भाषा (अंग्रेज़ी 30, हिंदी 70)'], ['100, pass only', '100, सिर्फ़ पास होना है'], ['2 hours', '2 घंटे']],
        [['Mains 2: General Studies', 'मुख्य 2: सामान्य अध्ययन'], '100', ['2 hours', '2 घंटे']],
        [['Mains 3: General Aptitude', 'मुख्य 3: सामान्य योग्यता'], '100', ['2 hours', '2 घंटे']],
      ],
      note: ['All papers are objective. Each mains paper has 100 questions. In General Language you need at least 30% in both languages.', 'सभी पेपर वस्तुनिष्ठ हैं। मुख्य परीक्षा के हर पेपर में 100 प्रश्न हैं। सामान्य भाषा में दोनों भाषाओं में कम से कम 30% अंक चाहिए।'],
    },
    {
      id: 'option-e', kind: 'table', title: ['Negative marking and option E', 'नेगेटिव मार्किंग और विकल्प E'],
      intro: ['Every question has five options. Option E means you are not answering.', 'हर प्रश्न में पांच विकल्प होंगे। विकल्प E का मतलब है कि आप उत्तर नहीं देना चाहते।'],
      rows: [
        [['Wrong answer', 'गलत उत्तर'], ['You lose one third', 'एक तिहाई की कटौती']],
        [['You choose option E', 'विकल्प E चुना'], ['Nothing is cut', 'कोई कटौती नहीं']],
        [['You leave all five blank', 'पांचों विकल्प खाली छोड़े'], ['You lose one third of a mark', 'एक तिहाई अंक की कटौती']],
      ],
    },
    {
      id: 'topics', kind: 'topics', title: ['Topics in each paper', 'पेपरवार सिलेबस'],
      groups: [
        { name: ['General Studies', 'सामान्य अध्ययन'], meta: ['Prelims and mains Paper 2', 'प्रारंभिक और मुख्य पेपर 2'], topics: [...generalStudies, ['General mental ability (prelims only)', 'सामान्य मानसिक योग्यता (सिर्फ़ प्रारंभिक में)']] },
        { name: ['General Language', 'सामान्य भाषा'], meta: ['Mains Paper 1', 'मुख्य पेपर 1'], topics: [['General English: use and understanding of the language', 'सामान्य अंग्रेज़ी: भाषा के प्रयोग की समझ'], ['General Hindi: use and understanding of the language', 'सामान्य हिंदी: भाषा के प्रयोग की समझ']] },
        { name: ['General Aptitude', 'सामान्य योग्यता'], meta: ['Mains Paper 3', 'मुख्य पेपर 3'], topics: [
          ['Number system and whole numbers', 'संख्या पद्धति और पूर्ण संख्याएं'], ['Decimals and fractions', 'दशमलव और भिन्न'], ['Relations between numbers', 'संख्याओं के बीच परस्पर संबंध'], ['Basic arithmetic operations', 'मूलभूत अंकगणितीय संक्रियाएं'], ['Percentage', 'प्रतिशत'], ['Ratio and proportion', 'अनुपात तथा समानुपात'], ['Average', 'औसत'], ['Interest, profit and loss', 'ब्याज, लाभ और हानि'],
          ['Analogy, similarities and differences', 'सादृश्य, समानता एवं भिन्नता'], ['Space visualisation and orientation', 'स्थान कल्पना और स्थान अभिविन्यास'], ['Problem solving and analysis', 'समस्या समाधान और विश्लेषण'], ['Visual memory and observation', 'दृश्य स्मृति और अवलोकन'], ['Relationship concepts', 'संबंध अवधारणा'], ['Arithmetical reasoning', 'अंकगणितीय तर्क शक्ति'], ['Verbal and figure classification', 'शाब्दिक एवं चित्रात्मक वर्गीकरण'], ['Number series and non-verbal series', 'संख्या श्रृंखला और गैर-शाब्दिक श्रृंखला'], ['Coding and decoding', 'कूट लेखन एवं कूट व्याख्या'],
        ] },
      ],
    },
    {
      id: 'pass-marks', kind: 'bars', title: ['Minimum marks', 'न्यूनतम अंक'],
      intro: ['You need this share in the prelims and in the mains.', 'प्रारंभिक और मुख्य, दोनों परीक्षाओं में इतने प्रतिशत अंक चाहिए।'],
      rows: [
        { name: ['General', 'सामान्य'], percent: 40, value: '40%' }, { name: 'BC', percent: 36.5, value: '36.5%' }, { name: 'EBC', percent: 34, value: '34%' }, { name: ['SC, ST, women, disabled', 'SC, ST, महिला, दिव्यांग'], percent: 32, value: '32%' },
      ],
      note: ['The 32% limit for women and disabled candidates is only for permanent residents of Bihar.', 'महिला और दिव्यांग उम्मीदवारों के लिए 32% की छूट सिर्फ़ बिहार के मूल निवासियों को मिलेगी।'],
    },
    {
      id: 'cut-off', kind: 'text', title: ['Cut-off', 'कट ऑफ'],
      intro: ['There is no past AEDO cut-off to compare with. The earlier notice for these posts, Advt. No. 87/2025, was cancelled. This time BPSC will call about ten times the number of posts to the mains, which is about 9,350 candidates. Everyone who has the same marks as the cut-off in a category will be called.', 'तुलना के लिए AEDO की कोई पुरानी कट ऑफ नहीं है। इन पदों का पिछला विज्ञापन (87/2025) रद्द हो गया था। इस बार मुख्य परीक्षा के लिए पदों के लगभग दस गुना, यानी करीब 9,350 उम्मीदवार चुने जाएंगे। अपने वर्ग की कट ऑफ के बराबर अंक पाने वाले सभी उम्मीदवार बुलाए जाएंगे।'],
    },
    {
      id: 'posts', kind: 'table', title: ['Posts in each category', 'वर्गवार पद'], head: ['', ['Posts', 'पद']],
      rows: [['UR', '374'], ['EBC', '168'], ['SC', '150'], ['BC', '112'], ['EWS', '93'], [['Women of BC', 'पिछड़े वर्ग की महिलाएं'], '28'], ['ST', '10'], [['Total', 'कुल'], '935']],
    },
    {
      id: 'selection', kind: 'steps', title: ['Selection steps', 'चयन प्रक्रिया'],
      items: [['Prelims, for screening', 'प्रारंभिक परीक्षा, छंटनी के लिए'], ['Mains', 'मुख्य परीक्षा'], ['Document check', 'दस्तावेज़ सत्यापन'], ['Merit list from mains marks', 'मुख्य परीक्षा के अंकों से मेधा सूची']],
    },
    {
      id: 'prepare', kind: 'tips', title: ['How to prepare', 'तैयारी कैसे करें'],
      items: [
        ['Put General Studies first. It is the whole prelims and one mains paper, and it also decides the order when mains marks are equal.', 'सामान्य अध्ययन को सबसे पहले रखें। पूरी प्रारंभिक परीक्षा और मुख्य का एक पेपर इसी से है। अंक बराबर होने पर भी इसी के अंक देखे जाते हैं।'],
        ['Learn Bihar separately: its history, rivers, economy and part in the freedom movement are all named in the syllabus.', 'बिहार को अलग से पढ़ें। इतिहास, नदियां, अर्थव्यवस्था और आज़ादी के आंदोलन में योगदान, सब सिलेबस में हैं।'],
        ['Practise with option E. In every mock test, mark E for a question you skip, so that it becomes a habit.', 'विकल्प E के साथ अभ्यास करें। हर मॉक टेस्ट में छोड़े हुए प्रश्न पर E भरें, ताकि आदत बन जाए।'],
      ],
    },
  ],
  faqs: [
    { q: ['What is the BPSC AEDO syllabus?', 'BPSC AEDO का सिलेबस क्या है?'], a: ['The prelims is General Studies for 150 marks. The mains has General Language, General Studies and General Aptitude, 100 marks each.', 'प्रारंभिक परीक्षा सामान्य अध्ययन की है, 150 अंक। मुख्य परीक्षा में सामान्य भाषा, सामान्य अध्ययन और सामान्य योग्यता हैं, हर एक 100 अंक का।'] },
    { q: ['What happens if I leave a question blank?', 'प्रश्न खाली छोड़ने पर क्या होगा?'], a: ['You lose one third of a mark. Choose option E if you do not want to answer.', 'एक तिहाई अंक कटेगा। उत्तर नहीं देना हो तो विकल्प E चुनें।'] },
    { q: ['Do prelims marks count in the final merit?', 'क्या प्रारंभिक परीक्षा के अंक मेधा सूची में जुड़ते हैं?'], a: ['No. The prelims only selects candidates for the mains. The merit list is made from mains marks.', 'नहीं। प्रारंभिक परीक्षा से सिर्फ़ मुख्य परीक्षा के लिए चयन होता है। मेधा सूची मुख्य परीक्षा के अंकों से बनती है।'] },
    { q: ['By when must I pay the fee?', 'फीस कब तक भरनी है?'], a: ['By 30 December 2026. The form itself closes one day later, on 31 December 2026.', '30 दिसंबर 2026 तक। फ़ॉर्म एक दिन बाद, 31 दिसंबर 2026 को बंद होगा।'] },
  ],
  sources: [
    { name: ['BPSC Advt. No. 16/2026 (syllabus on pages 2 and 3)', 'BPSC विज्ञापन संख्या 16/2026 (सिलेबस पेज 2 और 3 पर)'], url: 'https://bpsc.bihar.gov.in/wp-content/uploads/BPSC_content/Notices/AEDO-Advt-No.-16-2026_BPSC-20261126-d39c5b.pdf' },
  ],
};
