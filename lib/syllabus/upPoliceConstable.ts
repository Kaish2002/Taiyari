import type { SyllabusGuide } from './types.ts';

export const upPoliceConstable: SyllabusGuide = {
  slug: 'up-police-constable',
  formSlug: 'up-police-constable-2026',
  exam: ['UP Police Constable 2026', 'यूपी पुलिस कांस्टेबल 2026'],
  heading: ['UP Police Constable syllabus 2026', 'यूपी पुलिस कांस्टेबल सिलेबस 2026'],
  seoTitle: ['UP Police Constable Syllabus 2026, Pattern and Cut-off', 'यूपी पुलिस कांस्टेबल सिलेबस 2026 और परीक्षा पैटर्न'],
  description: [
    'All topics of the four subjects from the official UPPRPB notice, exam pattern, pass marks, 2024 and 2026 cut-offs, and the physical test for men and women.',
    'UPPRPB की विज्ञप्ति से चारों विषयों के सभी टॉपिक, परीक्षा पैटर्न, न्यूनतम अंक, 2024 और 2026 की कट ऑफ, और शारीरिक परीक्षा की पूरी जानकारी।',
  ],
  lead: [
    'Every topic in the official notice, the exam pattern and how the cut-off has moved, for the 2,954 posts open now.',
    'विज्ञप्ति में दिए सभी टॉपिक, परीक्षा पैटर्न और कट ऑफ का रुझान। अभी 2,954 पदों पर भर्ती चल रही है।',
  ],
  lastDate: '2027-01-10',
  updated: '2026-12-26',
  stats: [
    { value: '150', label: ['questions', 'प्रश्न'] },
    { value: '300', label: ['marks', 'अंक'] },
    { value: ['2 hours', '2 घंटे'], label: ['on an OMR sheet', 'OMR शीट पर'] },
  ],
  map: [
    [
      { name: ['General Knowledge', 'सामान्य ज्ञान'], note: ['25 topics', '25 टॉपिक'], weight: 1 },
      { name: ['General Hindi', 'सामान्य हिंदी'], note: ['Grammar and literature', 'व्याकरण और साहित्य'], weight: 1 },
    ],
    [
      { name: ['Numerical and Mental Ability', 'संख्यात्मक एवं मानसिक योग्यता'], note: ['Maths and logic', 'गणित और तर्क'], weight: 1 },
      { name: ['Mental Aptitude, IQ and Reasoning', 'मानसिक अभिरुचि, बुद्धिलब्धि एवं तार्किक क्षमता'], note: ['Reasoning', 'रीजनिंग'], weight: 1 },
    ],
  ],
  sections: [
    {
      id: 'pattern', kind: 'table', title: ['Exam pattern', 'परीक्षा पैटर्न'],
      rows: [
        [['Paper', 'प्रश्न पत्र'], ['One written paper, objective, on an OMR sheet', 'एक लिखित परीक्षा, वस्तुनिष्ठ, OMR शीट पर']],
        [['Questions and marks', 'प्रश्न और अंक'], ['150 questions, 300 marks', '150 प्रश्न, 300 अंक']],
        [['Right answer', 'सही उत्तर'], ['2 marks', '2 अंक']],
        [['Negative marking', 'नेगेटिव मार्किंग'], ['The notice does not mention any', 'विज्ञप्ति में इसका ज़िक्र नहीं है']],
        [['More than one shift', 'एक से ज़्यादा पाली'], ['Marks are normalised', 'अंकों का प्रसामान्यीकरण (नॉर्मलाइज़ेशन) होगा']],
      ],
      note: [
        'Some websites give separate marks for each subject. The notice gives only the total, 150 questions and 300 marks for all four subjects together.',
        'कुछ वेबसाइट हर विषय के अलग अंक बताती हैं। विज्ञप्ति में सिर्फ़ कुल संख्या दी है: चारों विषय मिलाकर 150 प्रश्न और 300 अंक।',
      ],
    },
    {
      id: 'topics', kind: 'topics', title: ['Topics in each subject', 'विषयवार सिलेबस'],
      groups: [
        { name: ['General Knowledge', 'सामान्य ज्ञान'], topics: [
          ['General science', 'सामान्य विज्ञान'], ['History of India', 'भारत का इतिहास'], ['Indian Constitution', 'भारतीय संविधान'], ['Indian economy and culture', 'भारतीय अर्थव्यवस्था एवं संस्कृति'],
          ['Indian agriculture', 'भारतीय कृषि'], ['Commerce and trade', 'वाणिज्य एवं व्यापार'], ['Population', 'जनसंख्या'], ['Environment and urbanisation', 'पर्यावरण एवं नगरीकरण'],
          ['Geography of India and the world', 'भारत और विश्व का भूगोल'], ['Natural resources', 'प्राकृतिक संसाधन'], ['Education, culture and social customs of UP', 'उ.प्र. की शिक्षा, संस्कृति और सामाजिक प्रथाएं'], ['Revenue, police and administration in UP', 'उ.प्र. में राजस्व, पुलिस व सामान्य प्रशासन'],
          ['Human rights', 'मानवाधिकार'], ['Internal security and terrorism', 'आंतरिक सुरक्षा तथा आतंकवाद'], ['India and its neighbours', 'भारत और पड़ोसी देशों के संबंध'], ['National and international current affairs', 'राष्ट्रीय तथा अंतर्राष्ट्रीय समसामयिक विषय'],
          ['National and international organisations', 'राष्ट्रीय तथा अंतर्राष्ट्रीय संगठन'], ['Demonetisation and its effect', 'विमुद्रीकरण और उसका प्रभाव'], ['Cyber crime', 'साइबर क्राइम'], ['Goods and Services Tax (GST)', 'वस्तु एवं सेवाकर (GST)'],
          ['Awards and honours', 'पुरस्कार और सम्मान'], ['Countries, capitals and currencies', 'देश, राजधानी और मुद्राएं'], ['Important days', 'महत्वपूर्ण दिवस'], ['Research and discoveries, books and authors', 'अनुसंधान एवं खोज, पुस्तकें और लेखक'], ['Social media communication', 'सोशल मीडिया कम्युनिकेशन'],
        ] },
        { name: ['General Hindi', 'सामान्य हिंदी'], topics: [
          ['Hindi and other Indian languages', 'हिंदी और अन्य भारतीय भाषाएं'], ['Alphabet (वर्णमाला)', 'हिंदी वर्णमाला'], ['Tatsam and tadbhav (तत्सम, तद्भव)', 'तत्सम और तद्भव'], ['Synonyms (पर्यायवाची)', 'पर्यायवाची'], ['Antonyms (विलोम)', 'विलोम'], ['Words with many meanings (अनेकार्थक)', 'अनेकार्थक शब्द'],
          ['One word for a phrase', 'वाक्यांशों के स्थान पर एक शब्द'], ['Similar-sounding words', 'समरूपी भिन्नार्थक शब्द'], ['Correcting sentences', 'अशुद्ध वाक्यों को शुद्ध करना'], ['Gender, number and case', 'लिंग, वचन, कारक'], ['Pronoun, adjective and verb', 'सर्वनाम, विशेषण, क्रिया'], ['Tense, voice and avyay', 'काल, वाच्य, अव्यय'],
          ['Prefixes and suffixes', 'उपसर्ग और प्रत्यय'], ['Sandhi and samas', 'संधि और समास'], ['Punctuation', 'विराम चिह्न'], ['Idioms and proverbs', 'मुहावरे एवं लोकोक्तियां'], ['Ras, chhand and alankar', 'रस, छंद, अलंकार'], ['Reading passage', 'अपठित बोध'], ['Famous poets, writers and their works', 'प्रसिद्ध कवि, लेखक और उनकी रचनाएं'], ['Awards in Hindi', 'हिंदी भाषा में पुरस्कार'],
        ] },
        { name: ['Numerical and Mental Ability', 'संख्यात्मक एवं मानसिक योग्यता'], topics: [
          ['Number system', 'संख्या पद्धति'], ['Simplification', 'सरलीकरण'], ['Decimals and fractions', 'दशमलव और भिन्न'], ['HCF and LCM', 'महत्तम और लघुत्तम समापवर्त्य'], ['Ratio and proportion', 'अनुपात और समानुपात'], ['Percentage', 'प्रतिशतता'], ['Profit and loss', 'लाभ और हानि'], ['Discount', 'छूट'],
          ['Simple and compound interest', 'साधारण और चक्रवृद्धि ब्याज'], ['Partnership', 'भागीदारी'], ['Average', 'औसत'], ['Time and work', 'समय और कार्य'], ['Time and distance', 'समय और दूरी'], ['Tables and graphs', 'सारणी और ग्राफ'], ['Mensuration', 'मेन्सुरेशन (क्षेत्रमिति)'], ['Logical diagrams', 'तार्किक आरेख'],
          ['Symbol and relationship', 'संकेत-संबंध विश्लेषण'], ['Perception test', 'प्रत्यक्ष ज्ञान बोध'], ['Word formation', 'शब्द रचना परीक्षण'], ['Letter and number series', 'अक्षर और संख्या श्रृंखला'], ['Word and alphabet analogy', 'शब्द और वर्णमाला में आंशिक समरूपता'], ['Common sense test', 'व्यावहारिक ज्ञान परीक्षण'], ['Direction sense', 'दिशा ज्ञान परीक्षण'], ['Reading data logically', 'आंकड़ों का तार्किक विश्लेषण'], ['Strength of an argument', 'प्रभावी तर्क'], ['Implied meanings', 'अंतर्निहित भाव'],
        ] },
        { name: ['Mental Aptitude, IQ and Reasoning', 'मानसिक अभिरुचि, बुद्धिलब्धि एवं तार्किक क्षमता'], topics: [
          ['Relationship and analogy', 'संबंध व आंशिक समानता'], ['Odd one out', 'असमान को चिह्नित करना'], ['Completing a series', 'श्रृंखला पूरी करना'], ['Coding and decoding', 'कोडिंग और डिकोडिंग'], ['Direction sense', 'दिशा ज्ञान'], ['Blood relations', 'रक्त संबंध'], ['Alphabet problems', 'वर्णमाला पर आधारित प्रश्न'], ['Time sequence', 'समय-क्रम परीक्षण'],
          ['Venn diagrams and charts', 'वेन आरेख और चार्ट'], ['Mathematical ability', 'गणितीय योग्यता'], ['Arranging in order', 'क्रम में व्यवस्थित करना'], ['Similarities and differences', 'समानता और भिन्नता'], ['Space visualisation', 'स्पेस विज़ुअलाइज़ेशन'], ['Problem solving and analysis', 'समस्या सुलझाना और विश्लेषण'], ['Decision making', 'निर्णायक क्षमता'], ['Visual memory and observation', 'दृश्य स्मृति और पर्यवेक्षण'], ['Arithmetical reasoning and number series', 'अंकगणितीय तर्क और संख्या श्रृंखला'], ['Verbal and figure classification', 'शब्द और आकृति वर्गीकरण'],
        ] },
      ],
    },
    {
      id: 'cut-off', kind: 'cutoff', title: ['Cut-off trend', 'कट ऑफ का रुझान'],
      intro: ['Marks out of 300 needed in the written exam to be called for document check and physical standards.', 'दस्तावेज़ जांच और शारीरिक मानक परीक्षा में बुलाए जाने के लिए लिखित परीक्षा में ज़रूरी अंक (300 में से)।'],
      from: ['2024 exam (60,244 posts)', '2024 परीक्षा (60,244 पद)'], to: ['2026 exam (32,679 posts)', '2026 परीक्षा (32,679 पद)'],
      min: 120, max: 280, ticks: [120, 160, 200, 240, 280],
      sets: [
        { name: ['General', 'सामान्य सूची'], rows: [{ category: 'UR', from: 214.0, to: 258.0 }, { category: 'EWS', from: 187.3, to: 247.9 }, { category: 'OBC', from: 199.0, to: 251.6 }, { category: 'SC', from: 178.0, to: 239.3 }, { category: 'ST', from: 146.7, to: 220.1 }] },
        { name: ['Women', 'महिला'], rows: [{ category: 'UR', from: 203.9, to: 255.8 }, { category: 'EWS', from: 180.2, to: 247.4 }, { category: 'OBC', from: 189.4, to: 249.3 }, { category: 'SC', from: 169.1, to: 236.3 }, { category: 'ST', from: 136.0, to: 211.5 }] },
      ],
      note: [
        'The cut-off rose in every category. The two exams had different papers and different numbers of posts, and this time there are only 2,954 posts. These are written exam cut-offs, not final selection marks, as reported by Adda247, Testbook and PW.',
        'हर वर्ग में कट ऑफ बढ़ी है। दोनों परीक्षाओं के प्रश्न पत्र और पदों की संख्या अलग थी, और इस बार सिर्फ़ 2,954 पद हैं। ये लिखित परीक्षा की कट ऑफ है, अंतिम चयन के अंक नहीं। आंकड़े Adda247, Testbook और PW के अनुसार हैं।',
      ],
    },
    {
      id: 'pass-marks', kind: 'bars', title: ['Marks you need to pass', 'पास होने के न्यूनतम अंक'],
      intro: ['This is only the minimum. The cut-off is usually much higher.', 'यह सिर्फ़ न्यूनतम सीमा है। कट ऑफ आमतौर पर इससे काफ़ी ऊपर जाती है।'],
      rows: [
        { name: ['General', 'सामान्य'], percent: 30, value: ['90 of 300', '300 में 90'] },
        { name: ['EWS, OBC', 'EWS, OBC'], percent: 25, value: ['75 of 300', '300 में 75'] },
        { name: ['SC, ST', 'SC, ST'], percent: 20, value: ['60 of 300', '300 में 60'] },
      ],
    },
    {
      id: 'physical', kind: 'table', title: ['Physical test', 'शारीरिक परीक्षा'], head: ['', ['Men', 'पुरुष'], ['Women', 'महिला']],
      rows: [
        [['Run', 'दौड़'], ['4.8 km in 25 minutes', '25 मिनट में 4.8 किमी'], ['2.4 km in 14 minutes', '14 मिनट में 2.4 किमी']],
        [['Height', 'ऊंचाई'], ['168 cm (ST 160 cm)', '168 सेमी (ST 160 सेमी)'], ['152 cm (ST 147 cm)', '152 सेमी (ST 147 सेमी)']],
        [['Chest', 'सीना'], ['79 cm, 84 cm expanded (ST 77 and 82 cm)', '79 सेमी, फुलाने पर 84 सेमी (ST 77 और 82 सेमी)'], ['No standard given', 'कोई मानक नहीं दिया']],
        [['Weight', 'वज़न'], ['No standard given', 'कोई मानक नहीं दिया'], ['At least 40 kg', 'कम से कम 40 किलो']],
      ],
    },
    {
      id: 'posts', kind: 'table', title: ['Posts in each category', 'वर्गवार पद'], head: ['', ['Civil Police', 'नागरिक पुलिस'], ['Special Security Force (men)', 'विशेष सुरक्षा बल (पुरुष)']],
      rows: [['UR', '825', '360'], ['OBC', '556', '241'], ['SC', '432', '187'], ['EWS', '206', '89'], ['ST', '41', '17'], [['Total', 'कुल'], '2,060', '894']],
    },
    {
      id: 'selection', kind: 'steps', title: ['Selection steps', 'चयन प्रक्रिया'],
      items: [['Written exam', 'लिखित परीक्षा'], ['Documents and physical standards', 'दस्तावेज़ और शारीरिक मानक'], ['Running test', 'दौड़'], ['Medical exam', 'चिकित्सा परीक्षण'], ['Character check', 'चरित्र सत्यापन']],
    },
    {
      id: 'prepare', kind: 'tips', title: ['How to prepare', 'तैयारी कैसे करें'],
      items: [
        ['Start running now. The run comes after the written exam, but stamina takes time to build.', 'दौड़ अभी से शुरू करें। दौड़ लिखित परीक्षा के बाद होती है, पर स्टैमिना बनने में समय लगता है।'],
        ['Practise full papers of 150 questions in 2 hours. That gives you 48 seconds for each question.', '2 घंटे में 150 प्रश्नों का पूरा पेपर हल करें। हर प्रश्न के लिए आपके पास 48 सेकंड हैं।'],
        ['Many reasoning topics appear in both the third and fourth subjects, such as series, analogy and direction. Study them once and use them twice.', 'श्रृंखला, समरूपता और दिशा जैसे टॉपिक तीसरे और चौथे, दोनों विषयों में हैं। एक बार पढ़ें, दो जगह काम आएंगे।'],
        ['Do not skip UP topics. The notice names UP education, culture, revenue and police administration.', 'उत्तर प्रदेश से जुड़े टॉपिक न छोड़ें। विज्ञप्ति में उ.प्र. की शिक्षा, संस्कृति, राजस्व और पुलिस व्यवस्था का नाम दिया है।'],
      ],
    },
  ],
  faqs: [
    { q: ['What is the UP Police Constable syllabus for 2026?', 'यूपी पुलिस 2026 का सिलेबस क्या है?'], a: ['There are four subjects: General Knowledge, General Hindi, Numerical and Mental Ability, and Mental Aptitude, IQ and Reasoning.', 'चार विषय हैं: सामान्य ज्ञान, सामान्य हिंदी, संख्यात्मक एवं मानसिक योग्यता, और मानसिक अभिरुचि, बुद्धिलब्धि एवं तार्किक क्षमता।'] },
    { q: ['Is there negative marking in UP Police Constable 2026?', 'क्या यूपी पुलिस कांस्टेबल में नेगेटिव मार्किंग है?'], a: ['The official notice of 10 December 2026 does not mention negative marking. Check the instructions on your question paper too.', '10 दिसंबर 2026 की विज्ञप्ति में नेगेटिव मार्किंग का ज़िक्र नहीं है। परीक्षा के दिन प्रश्न पत्र के निर्देश भी पढ़ें।'] },
    { q: ['How many marks do I need to pass?', 'पास होने के लिए कितने अंक चाहिए?'], a: ['General candidates need 30% (90 marks), EWS and OBC 25% (75 marks), and SC and ST 20% (60 marks). The cut-off for selection is higher.', 'सामान्य वर्ग को 30% (90 अंक), EWS और OBC को 25% (75 अंक), तथा SC और ST को 20% (60 अंक) चाहिए। चयन की कट ऑफ इससे ऊपर जाती है।'] },
    { q: ['What is the salary of a UP Police constable?', 'यूपी पुलिस कांस्टेबल की सैलरी कितनी होती है?'], a: ['The pay is level 3, from ₹21,700 to ₹69,100 a month. Allowances are extra.', 'वेतन लेवल 3 है, यानी ₹21,700 से ₹69,100 प्रति माह। भत्ते अलग से मिलते हैं।'] },
  ],
  sources: [
    { name: ['UPPRPB notice, 10 December 2026 (syllabus on pages 27 and 28)', 'UPPRPB विज्ञप्ति, 10 दिसंबर 2026 (सिलेबस पेज 27 और 28 पर)'], url: 'https://uppbpb.gov.in/FilesUploaded/Notice/Notice_Constable_2026eb1b9005-fc79-4111-bc25-4b935dc60727.pdf' },
  ],
};
