/**
 * Taiyarii Live Government Forms JSON Template Generator
 * Produces canonical example JSON object for admin template downloads.
 */

export function generateLiveFormTemplateJson(): object {
  return {
    schemaVersion: '1.0',
    form: {
      title: 'RRB Junior Engineer (JE) Recruitment 2026',
      slug: 'rrb-je-recruitment-2026',
      organization: 'Railway Recruitment Boards',
      category: 'Railways',
      vacancies: '2569 Posts',
      examDate: 'December 2026',
      applicationStartDate: '2026-09-13',
      applicationLastDate: '2026-10-25',
      correctionStartDate: '2026-10-05',
      correctionLastDate: '2026-10-12',
      eligibilitySummary: 'Diploma/Degree in Civil, Electrical, Mechanical, or Electronics Engineering from a recognized Institute.',
      educationalQualification: '3 years Diploma in Engineering or B.Tech/B.E. in relevant engineering discipline from a recognized University.',
      minAge: 18,
      maxAge: 33,
      ageRelaxation: 'SC/ST: 5 Years, OBC: 3 Years, PwBD: 10 Years',
      feeStructure: 'General/OBC: ₹500 (₹400 refundable after CBT-1) | SC/ST/Female: ₹250 (Full refund)',
      selectionProcess: 'CBT 1 (Screening), CBT 2 (Technical & General Knowledge), Document Verification, Medical Examination',
      examPatternScheme: 'CBT 1: 100 Questions (100 Marks) in 90 Mins. Math (30Q), General Intelligence (25Q), General Awareness (15Q), General Science (30Q). Negative marking: 1/3rd.',
      officialWebsite: 'https://indianrailways.gov.in',
      officialApplicationUrl: 'https://rrbapply.gov.in',
      status: 'published',
      featured: true,

      cutoffDatasets: [
        {
          datasetTitle: 'RRB JE CBT 1 Cutoff Marks (2025)',
          stage: 'CBT 1',
          maxMarks: 100,
          cutoffScoreType: 'Normalized Marks',
          sourceName: 'Official RRB Result Notification',
          sourceUrl: 'https://rrbapply.gov.in/notifications/je-2025-cutoff.pdf',
          verifiedOfficialSource: true,
          datasetPubliclyActive: true,
          verificationDate: '2026-09-13',
          notes: 'Normalized cutoff marks out of 100 for CBT 1 shortlisting to CBT 2.',
          entries: [
            {
              year: 2025,
              zone: 'Allahabad',
              discipline: 'Civil',
              category: 'UR',
              cutoffValue: 78.45,
            },
            {
              year: 2025,
              zone: 'Allahabad',
              discipline: 'Civil',
              category: 'OBC',
              cutoffValue: 74.2,
            },
            {
              year: 2025,
              zone: 'Allahabad',
              discipline: 'Civil',
              category: 'EWS',
              cutoffValue: 72.1,
            },
            {
              year: 2025,
              zone: 'Allahabad',
              discipline: 'Civil',
              category: 'SC',
              cutoffValue: 66.8,
            },
            {
              year: 2025,
              zone: 'Allahabad',
              discipline: 'Civil',
              category: 'ST',
              cutoffValue: 62.5,
            },
            {
              year: 2025,
              zone: 'Mumbai',
              discipline: 'Mechanical',
              category: 'UR',
              cutoffValue: 81.3,
            },
            {
              year: 2025,
              zone: 'Mumbai',
              discipline: 'Mechanical',
              category: 'OBC',
              cutoffValue: 77.9,
            },
            {
              year: 2025,
              zone: 'Mumbai',
              discipline: 'Mechanical',
              category: 'SC',
              cutoffValue: 69.4,
            },
          ],
        },
      ],

      examGuide: {
        overview: 'Complete guide for RRB JE Recruitment examination including CBT 1, CBT 2 syllabus and preparation strategy.',
        eligibility: 'Diploma or Bachelor Degree in Engineering discipline.',
        ageLimit: '18 to 33 years as on 01/01/2026.',
        applicationProcess: [
          'Visit the official RRB application portal at https://rrbapply.gov.in',
          'Register with valid Mobile Number and Email ID',
          'Fill in personal details, educational qualifications, and select zone preference',
          'Upload scanned photo, signature, and caste certificate (if applicable)',
          'Pay application fee via online payment gateway and print application confirmation',
        ],
        examPattern: 'CBT 1 (100 Marks, 90 Mins) followed by CBT 2 (150 Marks, 120 Mins).',
        syllabus: [
          {
            subject: 'General Awareness',
            topics: ['Current Affairs', 'Indian History & Culture', 'Indian Geography', 'Indian Polity & Constitution', 'Indian Economy', 'Environmental Issues'],
          },
          {
            subject: 'Mathematics',
            topics: ['Number System', 'BODMAS', 'Decimals & Fractions', 'LCM & HCF', 'Ratio & Proportion', 'Percentages', 'Time & Work', 'Simple & Compound Interest', 'Algebra', 'Geometry'],
          },
        ],
        preparationTips: [
          'Solve previous 5 years RRB JE CBT 1 & CBT 2 official papers',
          'Focus heavily on technical subjects for CBT 2',
          'Practice 90-minute timed mock tests weekly',
        ],
      },

      officialDocuments: [
        {
          title: 'Official RRB JE 2026 Recruitment Notification PDF',
          documentType: 'Official Notification',
          url: 'https://rrbapply.gov.in/docs/rrb-je-2026-notification.pdf',
          description: 'Detailed Centralized Employment Notice (CEN) with post-wise vacancies and rules.',
          fileSize: '3.4 MB',
          isOfficial: true,
          updatedDate: '2026-09-13',
        },
        {
          title: 'Apply Online Portal — RRB Apply',
          documentType: 'Other',
          url: 'https://rrbapply.gov.in',
          description: 'Official candidate portal for online form registration and fee payment.',
          isOfficial: true,
          updatedDate: '2026-09-13',
        },
      ],

      lifecycle: [
        {
          event: 'Official Notification Released',
          date: '2026-09-13',
          status: 'completed',
          description: 'CEN Notification published across all RRB regional portals.',
        },
        {
          event: 'Online Application Starts',
          date: '2026-09-13',
          status: 'active',
          description: 'Online submission of application forms begins on rrbapply.gov.in.',
        },
        {
          event: 'Application Last Date',
          date: '2026-10-03',
          status: 'upcoming',
          description: 'Last date to complete registration and pay application fee.',
        },
        {
          event: 'Application Correction Window',
          date: '2026-10-05',
          status: 'upcoming',
          description: 'Correction window opens for editing application details.',
        },
        {
          event: 'CBT 1 Exam Date',
          date: '2026-12-15',
          status: 'upcoming',
          description: 'Computer Based Test 1 scheduled nationwide.',
        },
      ],

      quizConfig: {
        enabled: true,
        title: 'RRB JE Exam Preparation Drill',
        subtitle: 'Test your readiness for RRB JE 2026 CBT 1 General Science & Awareness',
        questionCount: 5,
        durationMinutes: 10,
        passingScore: 40,
        quizType: 'practice_drill',
        targetUrl: '/pyqs/practice?exam=railways',
        examSlug: 'railways',
        questions: [
          {
            question: 'Which body conducts the RRB JE examination in India?',
            options: ['Staff Selection Commission', 'Railway Recruitment Boards', 'Union Public Service Commission', 'Institute of Banking Personnel Selection'],
            correctAnswer: 'Railway Recruitment Boards',
            explanation: 'The examination is conducted by Railway Recruitment Boards (RRB) under the Ministry of Railways.',
          },
        ],
      },
    },
  };
}
