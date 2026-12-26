import type { SyllabusGuide } from './types.ts';

export const uttarakhandPoliceSi: SyllabusGuide = {
  slug: 'uttarakhand-police-si',
  formSlug: 'uttarakhand-police-sub-inspector-2026',
  exam: ['Uttarakhand Police SI 2026', 'उत्तराखंड पुलिस SI 2026'],
  heading: ['Uttarakhand Police SI exam pattern and syllabus 2026', 'उत्तराखंड पुलिस SI परीक्षा पैटर्न और सिलेबस 2026'],
  seoTitle: ['Uttarakhand Police SI Syllabus 2026 and Physical Test', 'उत्तराखंड पुलिस SI सिलेबस 2026 और शारीरिक परीक्षा'],
  description: [
    'UKSSSC has not released the written syllabus yet. See the physical test, height and chest standards, written exam pattern, minimum marks and posts.',
    'UKSSSC ने लिखित परीक्षा का सिलेबस अभी जारी नहीं किया है। शारीरिक परीक्षा, ऊंचाई और सीने के मानक, परीक्षा पैटर्न, न्यूनतम अंक और पद देखें।',
  ],
  lead: [
    'The physical test comes first, so start there. UKSSSC says the written syllabus will be announced separately.',
    'शारीरिक परीक्षा पहले होगी, इसलिए तैयारी वहीं से शुरू करें। UKSSSC के अनुसार लिखित परीक्षा का सिलेबस अलग से जारी होगा।',
  ],
  lastDate: '2026-12-31',
  updated: '2026-12-26',
  stats: [
    { value: '200', label: ['posts', 'पद'] },
    { value: '200', label: ['written marks', 'लिखित परीक्षा के अंक'] },
    { value: ['18 April', '18 अप्रैल'], label: ['2027, tentative', '2027, संभावित'] },
  ],
  map: [
    [{ name: ['1. Physical test', '1. शारीरिक परीक्षा'], note: ['Pass every event', 'हर इवेंट में पास होना है'], weight: 1 }, { name: ['2. Written exam', '2. लिखित परीक्षा'], note: ['200 marks, decides merit', '200 अंक, इसी से मेरिट'], weight: 1 }],
    [{ name: ['3. Medical exam', '3. चिकित्सा परीक्षण'], note: ['Eyesight and fitness', 'नज़र और फिटनेस'], weight: 1 }, { name: ['4. Document check', '4. दस्तावेज़ जांच'], note: ['Then the merit list', 'फिर मेरिट सूची'], weight: 1 }],
  ],
  sections: [
    {
      id: 'syllabus', kind: 'text', title: ['Written syllabus: not released yet', 'लिखित परीक्षा का सिलेबस: अभी जारी नहीं'],
      intro: ['The notice for Advt. No. 85/2026 says that the exam syllabus will be given separately. Until UKSSSC publishes it, topic lists on other websites are guesses or come from older exams. We will add the topics here when the official list comes out.', 'विज्ञापन संख्या 85/2026 में लिखा है कि परीक्षा के पाठ्यक्रम की सूचना अलग से दी जाएगी। UKSSSC के जारी करने तक दूसरी वेबसाइटों की टॉपिक सूची या तो अनुमान है या पुरानी परीक्षाओं की है। आधिकारिक सूची आने पर टॉपिक यहां जोड़े जाएंगे।'],
    },
    {
      id: 'physical', kind: 'table', title: ['Physical test', 'शारीरिक दक्षता परीक्षा'], intro: ['You must pass every event.', 'हर इवेंट में पास होना ज़रूरी है।'], head: ['', ['Men', 'पुरुष'], ['Women', 'महिला']],
      rows: [
        [['Run', 'दौड़'], ['5 km in 32 minutes', '32 मिनट में 5 किमी'], ['2 km in 15 minutes', '15 मिनट में 2 किमी']],
        [['Ball throw', 'गेंद फेंक'], ['50 metres', '50 मीटर'], ['20 metres', '20 मीटर']],
        [['Long jump', 'लंबी कूद'], ['13 feet', '13 फीट'], ['8 feet', '8 फीट']],
        [['Chin-ups', 'चिनिंग अप'], '5', ['Not needed', 'नहीं']],
        [['Shuttle race', 'शटल रेस'], ['Not needed', 'नहीं'], ['30 seconds', '30 सेकंड']],
      ],
      note: ['For Fire Second Officer, the run is 90 metres in 1 minute with a weight: 65 kg for men and 45 kg for women.', 'अग्निशमन द्वितीय अधिकारी के लिए दौड़ 1 मिनट में 90 मीटर है, वज़न के साथ: पुरुष 65 किलो और महिला 45 किलो।'],
    },
    {
      id: 'standards', kind: 'table', title: ['Height, chest and weight', 'ऊंचाई, सीना और वज़न'], head: ['', ['Men', 'पुरुष'], ['Women', 'महिला']],
      rows: [
        [['Height', 'ऊंचाई'], ['167.7 cm', '167.7 सेमी'], ['152 cm', '152 सेमी']],
        [['Height, hill areas', 'ऊंचाई, पर्वतीय क्षेत्र'], ['162.6 cm', '162.6 सेमी'], ['147 cm', '147 सेमी']],
        [['Height, ST', 'ऊंचाई, ST'], ['160 cm', '160 सेमी'], ['147 cm', '147 सेमी']],
        [['Chest', 'सीना'], ['78.8 cm, 83.8 cm expanded', '78.8 सेमी, फुलाने पर 83.8 सेमी'], ['No standard given', 'कोई मानक नहीं दिया']],
        [['Chest, hill areas and ST', 'सीना, पर्वतीय क्षेत्र और ST'], ['76.5 cm, 81.5 cm expanded', '76.5 सेमी, फुलाने पर 81.5 सेमी'], ['No standard given', 'कोई मानक नहीं दिया']],
        [['Weight', 'वज़न'], ['No standard given', 'कोई मानक नहीं दिया'], ['At least 45 kg', 'कम से कम 45 किलो']],
      ],
    },
    {
      id: 'pattern', kind: 'table', title: ['Written exam pattern', 'लिखित परीक्षा का पैटर्न'],
      rows: [
        [['Type', 'प्रकार'], ['Objective, offline, on an OMR sheet', 'वस्तुनिष्ठ, ऑफ़लाइन, OMR शीट पर']],
        [['Total marks', 'कुल अंक'], '200'],
        [['Wrong answer', 'गलत उत्तर'], ['One fourth of the marks is cut', 'एक चौथाई अंक की कटौती']],
        [['Exam date', 'परीक्षा तिथि'], ['18 April 2027 (tentative)', '18 अप्रैल 2027 (संभावित)']],
      ],
    },
    {
      id: 'pass-marks', kind: 'bars', title: ['Minimum marks', 'न्यूनतम अंक'],
      rows: [{ name: ['General, EWS, OBC', 'सामान्य, EWS, OBC'], percent: 45, value: ['90 of 200', '200 में 90'] }, { name: ['SC, ST', 'SC, ST'], percent: 35, value: ['70 of 200', '200 में 70'] }],
    },
    {
      id: 'cut-off', kind: 'text', title: ['Cut-off', 'कट ऑफ'],
      intro: ['We have not found an official cut-off list for an earlier Uttarakhand SI exam. Cut-offs of UP Police SI are often shown in its place, but that is a different state and a different exam.', 'उत्तराखंड SI की पिछली परीक्षा की आधिकारिक कट ऑफ सूची हमें नहीं मिली। इसकी जगह अक्सर यूपी पुलिस SI की कट ऑफ दिखाई जाती है, जो दूसरे राज्य की अलग परीक्षा है।'],
    },
    {
      id: 'posts', kind: 'table', title: ['Posts', 'पद'], head: ['', ['Posts', 'पद']],
      rows: [
        [['Sub Inspector, Civil Police', 'उप निरीक्षक, नागरिक पुलिस'], '93'], [['Sub Inspector, Intelligence', 'उप निरीक्षक, अभिसूचना'], '19'], [['Platoon Commander, PAC, IRB and SDRF (men)', 'प्लाटून कमांडर, पीएसी, आईआरबी और एसडीआरएफ (पुरुष)'], '81'], [['Fire Second Officer', 'अग्निशमन द्वितीय अधिकारी'], '5'], [['Sub Excise Inspector', 'उप आबकारी निरीक्षक'], '2'], [['Total', 'कुल'], '200'],
      ],
    },
    {
      id: 'prepare', kind: 'tips', title: ['How to prepare', 'तैयारी कैसे करें'],
      items: [
        ['Train for all the events, not only the run. Failing one event ends your chance.', 'सिर्फ़ दौड़ नहीं, सभी इवेंट की तैयारी करें। एक भी इवेंट में असफल होने पर आप बाहर हो जाएंगे।'],
        ['Measure your height and chest now, and get the hill area certificate if you will claim the lower standard.', 'अपनी ऊंचाई और सीना अभी नाप लें। पर्वतीय क्षेत्र की छूट लेनी हो तो प्रमाण पत्र बनवा लें।'],
        ['Check the UKSSSC website often for the syllabus. Do not buy a book that claims to follow the 2026 syllabus before it is released.', 'सिलेबस के लिए UKSSSC की वेबसाइट देखते रहें। सिलेबस आने से पहले 2026 सिलेबस का दावा करने वाली किताब न खरीदें।'],
      ],
    },
  ],
  faqs: [
    { q: ['Has the Uttarakhand Police SI syllabus 2026 been released?', 'क्या उत्तराखंड पुलिस SI 2026 का सिलेबस जारी हो गया है?'], a: ['Not as of 26 December 2026. The notice says it will be announced separately.', '26 दिसंबर 2026 तक नहीं। विज्ञापन के अनुसार इसकी सूचना अलग से दी जाएगी।'] },
    { q: ['Which comes first, the physical test or the written exam?', 'पहले शारीरिक परीक्षा होगी या लिखित?'], a: ['The physical test comes first. Only those who pass it can sit the written exam.', 'पहले शारीरिक परीक्षा होगी। उसमें पास होने वाले ही लिखित परीक्षा दे सकेंगे।'] },
    { q: ['Is there negative marking?', 'क्या नेगेटिव मार्किंग है?'], a: ['Yes. One fourth of the marks is cut for each wrong answer.', 'हां। हर गलत उत्तर पर एक चौथाई अंक कटेंगे।'] },
    { q: ['Which marks decide the merit list?', 'मेरिट सूची किन अंकों से बनेगी?'], a: ['Written exam marks. The physical test is only for qualifying.', 'लिखित परीक्षा के अंकों से। शारीरिक परीक्षा में सिर्फ़ पास होना है।'] },
  ],
  sources: [
    { name: ['UKSSSC Advt. No. 85/2026, 25 November 2026', 'UKSSSC विज्ञापन संख्या 85/2026, 25 नवंबर 2026'], url: 'https://cdnbbsr.s3waas.gov.in/s34ffd0e19d2069412274bd3025b0e176c/uploads/2026/11/202611251036354999.pdf' },
  ],
};
