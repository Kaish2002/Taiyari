import type { SyllabusGuide } from './types.ts';

export const upPcsJ: SyllabusGuide = {
  slug: 'up-pcs-j',
  formSlug: 'up-pcs-j-civil-judge-2026',
  exam: ['UP PCS J 2026', 'यूपी पीसीएस जे 2026'],
  heading: ['UP PCS J syllabus 2026', 'यूपी पीसीएस जे सिलेबस 2026'],
  seoTitle: ['UP PCS J Syllabus 2026: Prelims, Mains and Pattern', 'यूपी पीसीएस जे सिलेबस 2026: प्रारंभिक और मुख्य परीक्षा'],
  description: [
    'UP Judicial Service Civil Judge (Junior Division) syllabus: prelims GK and Law, all six mains papers with marks, the new criminal laws and UP local laws.',
    'यूपी न्यायिक सेवा सिविल जज (जूनियर डिवीज़न) का सिलेबस: प्रारंभिक के दो पेपर, मुख्य परीक्षा के छह पेपर, नए आपराधिक कानून और यूपी के स्थानीय कानून।',
  ],
  lead: [
    'What to study for each paper of the Civil Judge (Junior Division) exam, for 365 posts.',
    'सिविल जज (जूनियर डिवीज़न) परीक्षा के हर पेपर में क्या पढ़ना है। कुल 365 पद।',
  ],
  lastDate: '2027-01-02',
  updated: '2026-12-26',
  stats: [
    { value: '450', label: ['prelims marks', 'प्रारंभिक अंक'] },
    { value: '1,000', label: ['mains marks', 'मुख्य परीक्षा अंक'] },
    { value: '100', label: ['interview marks', 'इंटरव्यू अंक'] },
  ],
  map: [
    [{ name: ['Prelims: GK', 'प्रारंभिक: सामान्य ज्ञान'], note: ['150 marks', '150 अंक'], weight: 2 }, { name: ['Prelims: Law', 'प्रारंभिक: विधि'], note: ['300 marks', '300 अंक'], weight: 4 }],
    [{ name: ['Mains: GK', 'मुख्य: सामान्य ज्ञान'], note: ['200 marks', '200 अंक'], weight: 1 }, { name: ['English and Hindi', 'अंग्रेज़ी और हिंदी'], note: ['100 + 100 marks', '100 + 100 अंक'], weight: 1 }],
    [{ name: ['Mains: Law I, II and III', 'मुख्य: विधि I, II और III'], note: ['3 papers of 200 marks, 600 in all', '200 अंक के 3 पेपर, कुल 600'], weight: 1 }],
  ],
  sections: [
    {
      id: 'pattern', kind: 'table', title: ['Exam pattern', 'परीक्षा पैटर्न'], head: [['Paper', 'पेपर'], ['Marks', 'अंक'], ['Time', 'समय']],
      rows: [
        [['Prelims 1: General Knowledge', 'प्रारंभिक 1: सामान्य ज्ञान'], '150', ['2 hours', '2 घंटे']],
        [['Prelims 2: Law', 'प्रारंभिक 2: विधि'], '300', ['2 hours', '2 घंटे']],
        [['Mains 1: General Knowledge', 'मुख्य 1: सामान्य ज्ञान'], '200', ['3 hours', '3 घंटे']],
        [['Mains 2: English', 'मुख्य 2: अंग्रेज़ी'], '100', ['3 hours', '3 घंटे']],
        [['Mains 3: Hindi', 'मुख्य 3: हिंदी'], '100', ['3 hours', '3 घंटे']],
        [['Mains 4: Law I', 'मुख्य 4: विधि I'], '200', ['3 hours', '3 घंटे']],
        [['Mains 5: Law II', 'मुख्य 5: विधि II'], '200', ['3 hours', '3 घंटे']],
        [['Mains 6: Law III', 'मुख्य 6: विधि III'], '200', ['3 hours', '3 घंटे']],
        [['Interview', 'इंटरव्यू'], '100', ''],
      ],
      note: ['Prelims is objective, and a wrong answer loses one third of its marks. Mains is written.', 'प्रारंभिक परीक्षा वस्तुनिष्ठ है और गलत उत्तर पर उस प्रश्न के एक तिहाई अंक कटते हैं। मुख्य परीक्षा लिखित है।'],
    },
    {
      id: 'prelims', kind: 'topics', title: ['Prelims syllabus', 'प्रारंभिक परीक्षा का सिलेबस'],
      groups: [
        { name: ['General Knowledge', 'सामान्य ज्ञान'], meta: ['150 marks', '150 अंक'], topics: [
          ['History of India and Indian culture', 'भारत का इतिहास और भारतीय संस्कृति'], ['Geography of India', 'भारत का भूगोल'], ['Indian polity', 'भारतीय राजव्यवस्था'], ['Current national issues', 'राष्ट्रीय समसामयिक विषय'], ['India and the world', 'भारत और विश्व'], ['International affairs and institutions', 'अंतर्राष्ट्रीय मामले और संस्थाएं'], ['Indian economy', 'भारतीय अर्थव्यवस्था'], ['Science, technology, communications and space', 'विज्ञान, प्रौद्योगिकी, संचार और अंतरिक्ष'], ['Rights of disabled people, senior citizens, women and children', 'दिव्यांगों, वरिष्ठ नागरिकों, महिलाओं और बच्चों के अधिकार'], ['Social laws such as the POCSO and Domestic Violence Acts', 'पॉक्सो और घरेलू हिंसा अधिनियम जैसे सामाजिक कानून'],
        ] },
        { name: ['Law', 'विधि'], meta: ['300 marks', '300 अंक'], topics: [
          ['Jurisprudence', 'विधिशास्त्र'], ['International organisations and current affairs', 'अंतर्राष्ट्रीय संगठन और समसामयिक मामले'], ['Constitution of India', 'भारत का संविधान'], ['Transfer of Property Act', 'संपत्ति अंतरण अधिनियम'], ['Evidence: Evidence Act 1872 and BSA 2023', 'साक्ष्य: साक्ष्य अधिनियम 1872 और BSA 2023'], ['Penal law: IPC 1860 and BNS 2023', 'दंड विधि: IPC 1860 और BNS 2023'], ['Criminal procedure: CrPC 1973 and BNSS 2023', 'दंड प्रक्रिया: CrPC 1973 और BNSS 2023'], ['Code of Civil Procedure', 'सिविल प्रक्रिया संहिता'], ['Law of contract', 'संविदा विधि'],
        ] },
      ],
    },
    {
      id: 'mains', kind: 'topics', title: ['Mains syllabus', 'मुख्य परीक्षा का सिलेबस'],
      groups: [
        { name: ['General Knowledge', 'सामान्य ज्ञान'], meta: ['200 marks', '200 अंक'], topics: [['Same areas as prelims, in written answers', 'प्रारंभिक वाले ही विषय, लिखित उत्तर में']] },
        { name: ['English', 'अंग्रेज़ी'], meta: ['100 marks', '100 अंक'], topics: [['Essay: 50 marks', 'निबंध: 50 अंक'], ['Precis: 30 marks', 'सार लेखन: 30 अंक'], ['Hindi to English translation: 20 marks', 'हिंदी से अंग्रेज़ी अनुवाद: 20 अंक']] },
        { name: ['Hindi', 'हिंदी'], meta: ['100 marks', '100 अंक'], topics: [['Essay: 50 marks', 'निबंध: 50 अंक'], ['Precis: 30 marks', 'सार लेखन: 30 अंक'], ['English to Hindi translation: 20 marks', 'अंग्रेज़ी से हिंदी अनुवाद: 20 अंक']] },
        { name: ['Law I: Substantive law', 'विधि I: मूल विधि'], meta: ['200 marks', '200 अंक'], topics: [['Contracts and partnership', 'संविदा और भागीदारी'], ['Easements and torts', 'सुखाचार और अपकृत्य'], ['Transfer of property and equity', 'संपत्ति अंतरण और साम्या'], ['Trusts and specific relief', 'न्यास और विनिर्दिष्ट अनुतोष'], ['Hindu law and Mohammedan law', 'हिंदू विधि और मुस्लिम विधि'], ['Constitutional law: 50 marks', 'संवैधानिक विधि: 50 अंक']] },
        { name: ['Law II: Procedure and evidence', 'विधि II: प्रक्रिया और साक्ष्य'], meta: ['200 marks', '200 अंक'], topics: [['Law of evidence, old and new', 'साक्ष्य विधि, पुरानी और नई'], ['Criminal procedure, old and new', 'दंड प्रक्रिया, पुरानी और नई'], ['Civil procedure and pleading', 'सिविल प्रक्रिया और अभिवचन'], ['Framing charges and issues', 'आरोप और वाद-बिंदु तय करना'], ['Dealing with witness evidence', 'गवाहों के साक्ष्य पर विचार'], ['Writing judgments', 'निर्णय लेखन']] },
        { name: ['Law III: Penal, revenue and local laws', 'विधि III: दंड, राजस्व और स्थानीय कानून'], meta: ['200 marks', '200 अंक'], topics: [['Penal law, IPC and BNS: 50 marks', 'दंड विधि, IPC और BNS: 50 अंक'], ['Revenue and local laws, compulsory: 150 marks', 'राजस्व और स्थानीय कानून, अनिवार्य: 150 अंक'], ['UP Revenue Code, 2006', 'उ.प्र. राजस्व संहिता, 2006'], ['UP rent and tenancy Acts, 1972 and 2021', 'उ.प्र. किराया और किरायेदारी अधिनियम, 1972 और 2021'], ['UP Municipalities Act', 'उ.प्र. नगरपालिका अधिनियम'], ['UP Panchayat Raj Act', 'उ.प्र. पंचायत राज अधिनियम'], ['UP Consolidation of Holdings Act', 'उ.प्र. जोत चकबंदी अधिनियम'], ['UP Urban Planning and Development Act, 1973', 'उ.प्र. नगर योजना और विकास अधिनियम, 1973']] },
      ],
    },
    {
      id: 'pass-marks', kind: 'bars', title: ['Minimum marks', 'न्यूनतम अंक'],
      rows: [{ name: ['General, EWS, OBC', 'सामान्य, EWS, OBC'], percent: 40, value: '40%' }, { name: ['SC, ST, PwBD', 'SC, ST, दिव्यांग'], percent: 35, value: '35%' }],
    },
    {
      id: 'cut-off', kind: 'text', title: ['Cut-off', 'कट ऑफ'],
      intro: ['We have not found an official category-wise cut-off list for earlier UP PCS J exams, so we do not show a trend here. Many websites show cut-offs of the UPPSC PCS exam instead, which is a different exam with different marks. We will add the numbers when we can check them against a UPPSC result notice.', 'यूपी पीसीएस जे की पिछली परीक्षाओं की आधिकारिक वर्गवार कट ऑफ सूची हमें नहीं मिली, इसलिए यहां रुझान नहीं दिया है। कई वेबसाइट इसकी जगह UPPSC PCS की कट ऑफ दिखाती हैं, जो अलग परीक्षा है और जिसके अंक भी अलग हैं। UPPSC की सूचना से मिलान होने पर आंकड़े यहां जोड़े जाएंगे।'],
    },
    { id: 'selection', kind: 'steps', title: ['Selection steps', 'चयन प्रक्रिया'], items: [['Prelims, for screening', 'प्रारंभिक परीक्षा, छंटनी के लिए'], ['Mains, 1,000 marks', 'मुख्य परीक्षा, 1,000 अंक'], ['Interview, 100 marks', 'इंटरव्यू, 100 अंक'], ['Final list from mains and interview', 'मुख्य परीक्षा और इंटरव्यू से अंतिम सूची']] },
    {
      id: 'prepare', kind: 'tips', title: ['How to prepare', 'तैयारी कैसे करें'],
      items: [
        ['Read the old and new criminal laws side by side. The syllabus lists IPC with BNS, CrPC with BNSS, and the Evidence Act with BSA.', 'पुराने और नए आपराधिक कानून साथ-साथ पढ़ें। सिलेबस में IPC के साथ BNS, CrPC के साथ BNSS और साक्ष्य अधिनियम के साथ BSA दिया है।'],
        ['Do not leave UP local laws for the end. They carry 150 of the 200 marks in Law III and are compulsory.', 'यूपी के स्थानीय कानून आखिर के लिए न छोड़ें। विधि III के 200 में से 150 अंक इन्हीं के हैं और ये अनिवार्य हैं।'],
        ['Write one judgment or one set of issues every week. Law II tests practical court work, not only sections.', 'हर हफ़्ते एक निर्णय लिखें या वाद-बिंदु बनाएं। विधि II में सिर्फ़ धाराएं नहीं, अदालत का व्यावहारिक काम पूछा जाता है।'],
      ],
    },
  ],
  faqs: [
    { q: ['What is the UP PCS J prelims syllabus?', 'यूपी पीसीएस जे प्रारंभिक परीक्षा का सिलेबस क्या है?'], a: ['There are two papers: General Knowledge for 150 marks and Law for 300 marks. Each is 2 hours long.', 'दो पेपर हैं: सामान्य ज्ञान 150 अंक और विधि 300 अंक। हर पेपर 2 घंटे का है।'] },
    { q: ['Are BNS, BNSS and BSA in the syllabus?', 'क्या BNS, BNSS और BSA सिलेबस में हैं?'], a: ['Yes, along with the older IPC, CrPC and Evidence Act.', 'हां, पुराने IPC, CrPC और साक्ष्य अधिनियम के साथ।'] },
    { q: ['Do prelims marks count in the final list?', 'क्या प्रारंभिक परीक्षा के अंक अंतिम सूची में जुड़ते हैं?'], a: ['No. The final list is made from mains and interview marks, 1,100 in all.', 'नहीं। अंतिम सूची मुख्य परीक्षा और इंटरव्यू के अंकों से बनती है, कुल 1,100 अंक।'] },
    { q: ['Is legal practice needed to apply?', 'क्या आवेदन के लिए वकालत का अनुभव ज़रूरी है?'], a: ['Yes, at least one year on 20 November 2026. See the form page for the full rule and its exception.', 'हां, 20 नवंबर 2026 को कम से कम एक साल। पूरा नियम और उसकी छूट फ़ॉर्म वाले पेज पर देखें।'] },
  ],
  sources: [
    { name: ['UPPSC, Advt. No. A-6/E-1/2026 (dates and official notice)', 'UPPSC, विज्ञापन संख्या A-6/E-1/2026 (तारीखें और आधिकारिक सूचना)'], url: 'https://uppsc.up.nic.in/CandidatePages/Notifications.aspx' },
    { name: ['Topic list as published by PW and Testbook from the notice', 'सूचना से PW और Testbook द्वारा प्रकाशित टॉपिक सूची'], url: 'https://www.pw.live/judiciary/exams/up-pcs-judiciary-syllabus' },
  ],
};
