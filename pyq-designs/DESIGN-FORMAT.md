# TaiyariBook PYQ design format

Give this file to Codex (or any coding agent) to turn a question paper into the two TaiyariBook PDFs.

The design already exists as code in this repo. The agent's job is to write **one JSON file per paper**, not to redraw the pages. This keeps every paper identical.

## Prompt to paste into Codex

Open this repo in Codex on a branch that contains `lib/pdf/branded/`, attach the source PDF, fill in the brackets and paste:

```text
Read pyq-designs/DESIGN-FORMAT.md and follow it exactly.
Convert the attached paper into scripts/samples/[ssc-cgl-2026-10-29-shift-1].json.
Exam key: [ssc-cgl | upsc | neet].
Copy every question and option word for word. Leave out all branding, adverts, links,
QR codes and watermarks of the source publisher, and write the explanations in your own words.
Solve each question yourself before you look at the source key. List every question where
your answer differs from the key, or where the question looks wrong. Do not guess.
Then run the generator, open every page of both PDFs, go through the checklist, and report
what you checked and what you could not check.
Do not change lib/pdf/branded/ unless I ask.
```

## Steps

1. Render the source PDF to images and read the pages. Text extraction alone loses fractions, roots, underlines and figures.
2. Crop each figure from the source as a PNG (at least 300 dpi, white background, no publisher watermark). Save it in `scripts/samples/figures/`.
3. Write the JSON file described below.
4. Build both PDFs:

```bash
npm ci --ignore-scripts
```

```bash
npx tsx scripts/generate-branded-pyq.ts scripts/samples/<paper>.json
```

Output: `pyq-designs/taiyaribook-<paper>-hall.pdf` and `-solved.pdf`. Add `hall` or `solved` after an output folder to build only one. If Chrome is not found, set `PUPPETEER_EXECUTABLE_PATH` to its location.

## JSON format

`scripts/samples/ssc-cgl-2026-10-28-shift-3.json` is a complete 100-question example.

```json
{
  "exam": "ssc-cgl",
  "sectionLabel": "All four sections",
  "meta": {
    "examName": "SSC CGL", "tier": "Tier 1", "year": 2026,
    "examDate": "28 Oct 2026", "shift": "Shift 3, 5:00 PM",
    "totalQuestions": 100, "durationMinutes": 60, "totalMarks": 200,
    "marksPerQuestion": 2, "negativeMarks": 0.5
  },
  "questions": [
    {
      "questionNumber": 1,
      "sectionName": "Part A: General Intelligence and Reasoning",
      "topic": "Coding-decoding",
      "difficulty": "easy",
      "questionText": "In a certain code language, \"PEACE\" is written as \"MBXZB.\" How will \"SMILE\" be written?",
      "options": [
        { "key": "A", "text": "PJFIB" }, { "key": "B", "text": "PIFJB" },
        { "key": "C", "text": "PIJFB" }, { "key": "D", "text": "PJIBF" }
      ],
      "correctOption": "A",
      "explanation": "Each letter moves 3 places back: S to P, M to J, I to F, L to I, E to B."
    }
  ]
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `exam` | yes | `ssc-cgl`, `upsc` or `neet`. Sets colours, links and the copyright line |
| `sectionName` | yes | Same text for every question in a section. A new value prints a section heading |
| `topic` | yes | Short and reused: "Trigonometry", not "Trigonometry identity question". Feeds the diagnosis |
| `difficulty` | yes | `easy`, `medium` or `hard`, using the scale below. Feeds the diagnosis |
| `questionText`, `options`, `correctOption` | yes | Word for word from the paper. Four options, A to D |
| `explanation` | yes | One to three short sentences in your own words: the method, then the result |
| `imageUrl` | no | Figure path relative to the JSON file. Also allowed on an option, with `"text": ""` |
| `imageHeightMm` | no | Printed height of the figure, 18 if omitted |
| `optionColumns` | no | `1`, `2` or `4`. Set only if the automatic grid looks wrong |
| `table` | no | Array of rows; the first row is the header |
| `passageTitle`, `passage` | no | Shared text. Put it on the first question of the group only |
| `questionTextHi`, `explanationHi`, `sectionNameHi` | no | Hindi version. Prints under the English. Leave out for English-only questions |
| `options[].textHi` | no | Hindi option. Leave out when it is the same as `text`, such as a number |
| `hindiByUs` | no | `true` if any of the Hindi in the question is our own translation. Prints a small note |

Text markup, in questions, options and explanations:

| Write (in JSON) | Prints |
| --- | --- |
| `**text**` | bold |
| `[u]text[/u]` | underline |
| `\\frac{a}{b}` | stacked fraction; can be nested |
| `\\sqrt{x}` | square root |
| `\n` | new line |

Type superscripts and symbols directly: x², ³, °, θ, π, ×, ÷, −, ₹.

### Two languages and no answer key

- For a bilingual paper, set `sectionLabel` to `English + हिन्दी` and fill in the Hindi fields. See `scripts/samples/ssc-cgl-2026-09-30-shift-3.json`.
- To leave the answer key out of the `hall` PDF, set `"answerKey": false` at the top level, next to `exam`. The QR panel stays.
- Keep the topic list short (about 50 or fewer), or the topic map will not fit on the last page.

### Difficulty scale

This is TaiyariBook's estimate, and the PDF says so. Never present it as exam-body data.

- **easy**: one step or one well-known fact, about 30 seconds
- **medium**: two or three steps, or a fact that needs regular revision
- **hard**: four or more steps, a hidden pattern, or a fact few candidates would know

## Design rules

The generator applies these. Use them if you rebuild the design in another tool.

| Token | SSC CGL | UPSC | NEET |
| --- | --- | --- | --- |
| Accent: numbers, rules, buttons | `#0B6FA4` | `#962A30` | `#0B7A5B` |
| Dark: header panels, QR codes | `#0A2A43` | `#3A0D11` | `#07382C` |
| Tint: pale panels | `#EAF6FC` | `#FDF3F3` | `#EAF8F3` |

| Shared token | Value |
| --- | --- |
| Text / secondary text / lines | `#15202B` / `#52616F` / `#CFD9E1` |
| Links | `#0B57D0`, underlined (white on dark panels) |
| Correct answer | text and badge `#0F7A43`, fill `#DDF4E6` |
| WhatsApp button | `#0F7A43` |
| Difficulty: easy / medium / hard | `#9CCBE6` / `#2A7CAC` / `#0A3450` |
| Fonts | Plus Jakarta Sans (headings, numbers), Inter 9.2 pt (text), Fraunces (`hall` title) |
| Page | A4 portrait, 11 mm side margins |

**On every page**

- Header: owl logo and "Taiyari Book", paper name, and links to the practice page and WhatsApp channel
- Background: "TaiyariBook" repeated diagonally at −32°, 19 pt, accent colour at 13% opacity, plus the owl at 7%
- Left edge: small vertical © line
- Footer: © line, website link, page number
- A question never splits across columns or pages

**`hall`, the question paper:** two columns with a divider. No answers beside the questions. The last block is the answer key (unless `answerKey` is `false`), then a 14 mm gap, then the QR panel.

**`solved`, the solution paper:** one full-width column. Topic above each question, correct option in green, solution below. No side rail and no QR beside questions. It ends with:

1. **Paper diagnosis:** totals and marks, difficulty by subject, easy and hard question numbers, most asked topics, advice, practice button
2. **Topic map (last page):** every topic with its question numbers coloured by difficulty, then the QR panel

**QR panel:** the only place QR codes appear, once per PDF. Practice page QR and button, then WhatsApp button and QR. Each QR is 25 mm, dark on white.

## Links

Set in `lib/pdf/branded/brand.ts`. Do not type links into the JSON.

| Link | SSC CGL address |
| --- | --- |
| Practice | `https://www.taiyaribook.in/pyqs/practice?exam=ssc` |
| More papers | `https://www.taiyaribook.in/exams/ssc/pyq` |
| Practice sets | `https://www.taiyaribook.in/practice-sets` |
| WhatsApp channel | `https://whatsapp.com/channel/0029VbDREGRFnSzH6VoobR1W` |

Site links get `utm_source=pyq_pdf` and `utm_medium=link` or `qr` added automatically. To add an exam, add one entry to `EXAM_BRANDS` in that file, and open each new link to check it works.

## Checklist before publishing

- [ ] Question count and numbering match the source
- [ ] Every answer was solved independently, and every mismatch was reported
- [ ] Current-affairs answers were checked against a dated source
- [ ] No other publisher's name, logo, link or watermark remains, including inside figures
- [ ] Every page was opened: no cut-off text, no missing figure, fractions readable
- [ ] Both QR codes were scanned from the final PDF
- [ ] Practice, website and WhatsApp links open from the PDF
- [ ] Topic names are consistent, so the diagnosis does not list one topic twice
