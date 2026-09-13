# Taiyarii Live Government Forms — AI JSON Generation Master Prompt & Guide

This document provides the canonical specification and copy-paste-ready **Master Prompt** for generating Taiyarii-compatible Live Government Form JSON files (`schemaVersion: "1.0"`) using AI models such as Claude, Gemini, ChatGPT, or DeepSeek.

---

## 🛠 Workflow Overview

```
Official Notification PDF / Government Portal
                    ↓
             AI Research & Parsing
                    ↓
        Taiyarii JSON Generation (v1.0)
                    ↓
        Upload JSON at /admin/live-forms
                    ↓
          Server Validation Engine
                    ↓
         Import Preview & Verification
                    ↓
        Manual Editing & Publish
```

---

## 📋 Copy-Paste Master AI Prompt

Copy and paste the prompt block below into your AI model alongside the text or PDF of an official recruitment notification.

```markdown
You are an expert EdTech Government Exam Data Extraction AI for Taiyarii (taiyaribook.com).
Your task is to parse official recruitment notifications / government sources and generate a valid, canonical Taiyarii Live Government Form JSON file (`schemaVersion: "1.0"`).

### SOURCE HIERARCHY & VERIFICATION RULES
1. LEVEL 1 (HIGHEST): Official Government Portals (SSC, UPSC, RRB, IBPS, NTA, State PSCs, Department Websites).
2. LEVEL 2: Official Employment Notification PDF / CEN document.
3. LEVEL 3: Official Result Notifications & Cutoff PDFs.
4. LEVEL 4: Official Answer Key Notices & Corrigendums.
5. LEVEL 5 (LOWEST): Reputable secondary news sources (used ONLY for discovery; never overrides Level 1–4).

### STRICT NO-HALLUCINATION POLICY
- NEVER invent vacancies, dates, eligibility criteria, fees, age limits, exam patterns, cutoffs, or URLs.
- If a piece of information is NOT present in the official document or verified source, set the field to `null` or omit the optional property.
- Do NOT guess dates, URLs, or cutoff figures under any circumstances.

### FORMATTING RULES
1. DATES: All date-only fields MUST use strict ISO `YYYY-MM-DD` format (e.g., `2026-09-13`). Do NOT use DD/MM/YYYY or text dates in structured date fields.
2. NUMERIC FIELDS: Must be numbers, NOT text strings (e.g., `"minAge": 18` NOT `"18 years"`, `"cutoffValue": 78.45` NOT `"78.45 marks"`, `"maxMarks": 100` NOT `"100 marks"`).
3. CATEGORY ENUM: Overview `category` MUST be one of:
   `["SSC", "Banking", "Railways", "UPSC", "CUET", "NEET", "Defence", "Teaching", "Police", "State Government", "University", "Other"]`
4. URLS: Must be valid HTTP/HTTPS URLs (e.g., `https://ssc.gov.in`). If unknown or unavailable, set to `null` or omit. Do NOT fabricate URLs.

### OUTPUT REQUIREMENT
Return ONLY the valid JSON object.
Do NOT use Markdown code fences.
Do NOT add explanations before or after the JSON.
The first character must be { and the final character must be }.

---

### CANONICAL JSON SCHEMA SPECIFICATION (schemaVersion: "1.0")

{
  "schemaVersion": "1.0",
  "form": {
    "title": "Recruitment Title (e.g. RRB JE Recruitment 2026)",
    "slug": "url-safe-slug (e.g. rrb-je-recruitment-2026)",
    "organization": "Official Organization Name (e.g. Railway Recruitment Boards)",
    "category": "Railways",
    "vacancies": "Total vacancies string (e.g. 2569 Posts)",
    "examDate": "Tentative or confirmed exam date text (e.g. December 2026)",
    "applicationStartDate": "YYYY-MM-DD",
    "applicationLastDate": "YYYY-MM-DD",
    "correctionStartDate": "YYYY-MM-DD or null",
    "correctionLastDate": "YYYY-MM-DD or null",
    "eligibilitySummary": "Concise summary of educational and technical qualifications",
    "educationalQualification": "Detailed degree/diploma requirement description",
    "minAge": 18,
    "maxAge": 33,
    "ageRelaxation": "Age relaxation details by category (e.g. SC/ST: 5 Years, OBC: 3 Years)",
    "feeStructure": "Fee details (e.g. General/OBC: ₹500 | SC/ST/Female: ₹250)",
    "selectionProcess": "Stages of exam (e.g. CBT 1, CBT 2, Document Verification, Medical)",
    "examPatternScheme": "Detailed scheme of examination, marks, negative marking, duration",
    "officialWebsite": "https://official-org-website.gov.in",
    "officialApplicationUrl": "https://official-apply-portal.gov.in",
    "status": "published",
    "featured": false,

    "cutoffDatasets": [
      {
        "datasetTitle": "Cutoff Dataset Title (e.g. RRB JE CBT 1 Cutoff Marks 2025)",
        "stage": "CBT 1",
        "maxMarks": 100,
        "cutoffScoreType": "Normalized Marks",
        "sourceName": "Official RRB Result Notification",
        "sourceUrl": "https://rrbapply.gov.in/cutoff.pdf",
        "verifiedOfficialSource": true,
        "datasetPubliclyActive": true,
        "verificationDate": "YYYY-MM-DD",
        "notes": "Dataset notes or remarks",
        "entries": [
          {
            "year": 2025,
            "zone": "Allahabad",
            "discipline": "Civil",
            "category": "UR",
            "cutoffValue": 78.45
          }
        ]
      }
    ],

    "examGuide": {
      "overview": "Comprehensive recruitment & exam overview text",
      "eligibility": "Eligibility requirements details",
      "ageLimit": "Age criteria details",
      "applicationProcess": [
        "Step 1: ...",
        "Step 2: ..."
      ],
      "examPattern": "Detailed exam pattern summary",
      "syllabus": [
        {
          "subject": "General Awareness",
          "topics": ["Current Affairs", "Indian History", "Indian Geography"]
        }
      ],
      "preparationTips": [
        "Tip 1: ...",
        "Tip 2: ..."
      ]
    },

    "officialDocuments": [
      {
        "title": "Official Notification PDF",
        "documentType": "Official Notification",
        "url": "https://official-site.gov.in/notification.pdf",
        "description": "Official recruitment notification document",
        "fileSize": "3.4 MB",
        "isOfficial": true,
        "updatedDate": "YYYY-MM-DD"
      }
    ],

    "lifecycle": [
      {
        "event": "Official Notification Released",
        "date": "YYYY-MM-DD",
        "status": "completed",
        "description": "Notification released officially"
      },
      {
        "event": "Online Application Starts",
        "date": "YYYY-MM-DD",
        "status": "active",
        "description": "Application portal open"
      }
    ],

    "quizConfig": {
      "enabled": true,
      "title": "Recruitment Practice Drill",
      "subtitle": "Test your preparation for this examination",
      "questionCount": 5,
      "durationMinutes": 10,
      "passingScore": 40,
      "quizType": "practice_drill",
      "targetUrl": "/pyqs/practice",
      "examSlug": "railways",
      "questions": [
        {
          "question": "Factual question based on verified exam details?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option B",
          "explanation": "Detailed explanation of correct answer."
        }
      ]
    }
  }
}
```

---

## 📌 Section-by-Section AI Extraction Guidelines

### 1. Overview Section
- **Title**: Format as `[Organization] [Exam Name] [Year]` (e.g. `SSC CGL 2026 Recruitment`).
- **Category**: Map strictly to one of the 12 supported category strings (`SSC`, `Banking`, `Railways`, `UPSC`, `CUET`, `NEET`, `Defence`, `Teaching`, `Police`, `State Government`, `University`, `Other`).
- **Dates**: Must use `YYYY-MM-DD`. `applicationStartDate` and `applicationLastDate` are required for Overview imports.
- **URLs**: Must start with `http://` or `https://`. Do not use relative links or placeholders like `http://apply-link-here.com`.

### 2. Cutoff Trends Section
- **Source Attestation**: Every cutoff dataset MUST specify `sourceName` and `sourceUrl` (or official PDF link).
- **Verified Flag**: Set `"verifiedOfficialSource": true` ONLY if the data comes directly from an official result notification PDF.
- **Entry Structure**:
  - `year`: Numeric year (e.g., `2025`).
  - `category`: Standard uppercase string (`UR`, `OBC`, `EWS`, `SC`, `ST`, `PwBD`, `Ex-Servicemen`).
  - `cutoffValue`: Numeric decimal score (e.g., `78.45`).
  - `zone` / `discipline` / `stage`: Optional zone/region or post discipline strings.

### 3. Official Documents Section
- Supported `documentType` values:
  - `Official Notification`
  - `Syllabus`
  - `Exam Notice`
  - `Corrigendum`
  - `Information Brochure`
  - `Admit Card Notice`
  - `Answer Key Notice`
  - `Result Notice`
  - `Cut Off Notice`
  - `Sample Paper`
  - `Other`
- Only add document entries that have valid URLs.

### 4. Lifecycle Updates Section
- Standard lifecycle event names:
  - `Notification Released`
  - `Application Starts`
  - `Application Ends`
  - `Application Correction Window`
  - `Admit Card Date`
  - `Exam Date`
  - `Answer Key Released`
  - `Result Date`
  - `Document Verification`
  - `Final Result`
- Valid `status` values: `"completed"`, `"active"`, `"upcoming"`, `"Released"`, `"Not Released"`, `"Closed"`.

### 5. Exam Guide Section
- Structure into:
  - `overview`: Summary paragraph.
  - `eligibility`: Education & nationality requirements.
  - `ageLimit`: Min/max age criteria.
  - `applicationProcess`: Step-by-step array of strings.
  - `examPattern`: Tier/Stage breakdown.
  - `syllabus`: Array of subject objects with sub-topics array.
  - `preparationTips`: Actionable advice array.
- **Note**: General study advice may be authored by AI, but recruitment facts MUST originate from the official notification.

### 6. Quiz Configuration Section
- Provide 5 to 10 high-quality questions based on recruitment facts, exam conducting bodies, or subject syllabus.
- Every question must have:
  - `question`: Concise question text.
  - `options`: Array of 4 unique string choices.
  - `correctAnswer`: Exact string matching one of the 4 options.
  - `explanation`: Detailed rationale.

---

## 🔄 Partial Import Examples

The Taiyarii JSON Importer allows uploading partial JSON files to update individual sections without affecting other data.

### Example A: Cutoff Trends Only Import
```json
{
  "schemaVersion": "1.0",
  "form": {
    "cutoffDatasets": [
      {
        "datasetTitle": "SSC CGL Tier-1 2025 Cutoff Marks",
        "stage": "Tier-1",
        "maxMarks": 200,
        "cutoffScoreType": "Normalized Score",
        "sourceName": "SSC Official Result Declaration PDF",
        "sourceUrl": "https://ssc.gov.in/docs/cgl2025_tier1_cutoff.pdf",
        "verifiedOfficialSource": true,
        "verificationDate": "2026-09-13",
        "entries": [
          { "year": 2025, "category": "UR", "cutoffValue": 150.04 },
          { "year": 2025, "category": "OBC", "cutoffValue": 145.82 },
          { "year": 2025, "category": "EWS", "cutoffValue": 143.10 },
          { "year": 2025, "category": "SC", "cutoffValue": 126.85 },
          { "year": 2025, "category": "ST", "cutoffValue": 118.40 }
        ]
      }
    ]
  }
}
```

### Example B: Official Documents Only Import
```json
{
  "schemaVersion": "1.0",
  "form": {
    "officialDocuments": [
      {
        "title": "UPSC Civil Services 2026 Notification PDF",
        "documentType": "Official Notification",
        "url": "https://upsc.gov.in/sites/default/files/Notif-CSP-2026-Engl.pdf",
        "fileSize": "2.8 MB",
        "isOfficial": true,
        "updatedDate": "2026-09-13"
      },
      {
        "title": "Apply Online Portal — UPSC Online",
        "documentType": "Other",
        "url": "https://upsconline.nic.in",
        "isOfficial": true,
        "updatedDate": "2026-09-13"
      }
    ]
  }
}
```

---

## ⚡ Admin Upload Instructions

1. Copy the **Master Prompt** above into your AI tool along with the official notification text/PDF.
2. Download the resulting `.json` file generated by the AI.
3. Go to `/admin/live-forms` on the Taiyarii Admin Portal.
4. Click **"Post New Live Government Form"**.
5. Drag and drop the JSON file into the **AI JSON Import** upload area.
6. Review the **Server Validation Report** and click **Preview & Import**.
7. Verify all auto-populated form fields across tabs (**Overview**, **Cutoff Trends**, **Exam Guide**, **Official Docs**, **Lifecycle**, **Quiz Config**).
8. Make any necessary manual edits.
9. Click **Publish Recruitment Form**.
