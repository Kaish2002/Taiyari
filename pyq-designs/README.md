# Branded PYQ PDFs

| Design | Use it for |
| --- | --- |
| `hall` | Attempting the paper: two columns, answers only in a key at the end |
| `solved` | Revision: answer marked, short solution, then a paper diagnosis with the QR codes on the last page |

To convert a new paper with Codex, use [DESIGN-FORMAT.md](DESIGN-FORMAT.md).

```bash
npx tsx scripts/generate-branded-pyq.ts scripts/samples/ssc-cgl-2026-10-28-shift-3.json
```

Optional arguments after the file: output folder, `hall` or `solved`, and a question limit.

- **New paper:** copy the sample JSON and replace the questions. Set `exam` to `ssc-cgl`, `upsc` or `neet`.
- **New exam:** add one entry to `EXAM_BRANDS` in `lib/pdf/branded/brand.ts` (colours, links, exam body).
- **WhatsApp link:** comes from `lib/config/socialChannels.ts`.
- On Linux, set `PUPPETEER_EXECUTABLE_PATH` if Chrome is not found.
- **Question text:** supports `**bold**`, `[u]underline[/u]`, `\frac{a}{b}` and `\sqrt{x}`. In JSON, write each backslash twice.
- **Diagnosis:** built from `sectionName`, `topic` and `difficulty` on each question.
- **Hindi and English together, or no answer key:** see [DESIGN-FORMAT.md](DESIGN-FORMAT.md#two-languages-and-no-answer-key).
- **Optional question fields:** `passage`, `table`, `imageUrl`, `imageHeightMm`, `optionColumns`.
- The generator stops with an error if a question would be cut off.

## Scanned papers (UPSC)

For a paper that exists only as a scan, `scripts/generate-scan-pyq.ts` prints cleaned crops of each question, English left and Hindi right. It shows only the web name (no logo or watermark), has no answers, and ends with the subject-wise analysis and then the QR codes.

```bash
npx tsx scripts/generate-scan-pyq.ts pyq-designs/data/upsc-csp-2026-gs-paper-1.json <folder of crops>
```

- Then run `python3 scripts/shrink-scan-pdf.py <file.pdf>`. It cuts the PDF to about a quarter of its size, so it opens and previews quickly.
- The JSON holds the paper details and each question's subject, topic and level.
- Crops are 300 dpi PNGs named `aen-1.png` and `ahi-1.png` (`a` is the JSON `prefix`). A passage printed before question 6 is `ben-D6.png` and `bhi-D6.png`. The crops are not stored in the repository.

## Original paper plus analysis

Keeps the official PDF exactly as it is and adds three pages at the end: overview, topics by subject, then advice, a score sheet and the QR codes.

```bash
npx tsx scripts/generate-paper-analysis.ts pyq-designs/data/upsc-csp-2026-gs-paper-1.json
python3 scripts/append-pages.py <original.pdf> pyq-designs/analysis/upsc-csp-2026-gs-paper-1-analysis.pdf <output.pdf>
```

- `pageMm` in the JSON is the page size of the original. `analysis` holds the headline, findings and advice, which are written by hand for each paper.
- The combined PDFs are about 30 MB each, so only the analysis pages are stored here.
- `answerKey` adds a picture of the answer key, as it is, before the analysis. Questions listed in `dropped` are ringed on the map and left out of the score sheet. `showLogo` puts the logo on the added pages.
- `append-pages.py --watermark` lays a faint logo over every page and prints the web address at the foot. `STRENGTH` in the script sets how faint. `--back-cover-first` moves the English cover to the front.

## NEET (UG) 2025: Physics, Chemistry, Biology

`taiyaribook-neet-ug-2025-{physics,chemistry,biology}-solved.pdf`, made from `data/neet-ug-2025-*.json`:

```bash
npx tsx scripts/generate-branded-pyq.ts pyq-designs/data/neet-ug-2025-physics.json pyq-designs solved
```

- Questions: NTA test booklet, code 45. Figures were redrawn as SVG in `data/neet-2025-figures/`.
- Answers: NTA final answer key, code 45. Q40 and Q63 have two accepted answers (`"correctOption": "1,2"`).
- Solutions, difficulty and topic tags are TaiyariBook's own.
- Q157: the key says option 2, though NCERT supports option 4. The solution says so.
- JSON text can hold LaTeX in `$...$` (with `\ce{}` for chemistry). `unit` groups the diagnosis page.
- `-hall.pdf` files are the question papers without solutions: pass `hall` instead of `solved`. The key is on the last page; set `"answerKey": false` to drop it.
- `data/neet-ug-2025-full.json` joins the three subjects (Q1 to Q180) into one question paper with one key, and one solved paper with an overall diagnosis, one per subject, and topic maps. Fix a question in both its subject file and this one.

## NEET (UG) re-exam, 21 June 2026

`taiyaribook-neet-ug-2026-reexam-full-{hall,solved}.pdf`, both made from `data/neet-ug-2026-reexam-full.json`. Figures are in `data/neet-2026-reexam-figures/`.

- Questions: booklet code 50. Q160 option 4 and Q163 were misprinted in the source copy and are corrected from codes 60, 70 and 80.
- Answers: NTA final answer key, code 50, checked against code 70 question by question.
- Q26 was dropped by NTA: use `"correctOption": "Drop"`. Q38 has two accepted answers (`"2,3"`). A line under the answer key explains both.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 3 May 2026 (cancelled exam)

`taiyaribook-neet-ug-2026-full-{hall,solved}.pdf`, both made from `data/neet-ug-2026-full.json`. Figures are in `data/neet-2026-figures/`.

- Questions: booklet code 11.
- Answers: NTA provisional key, code 11. The exam was cancelled, so there is no final key.
- Q14: the key says option 2 (7.6), but rounding only at the end gives option 4 (7.7). The solution says so, and `keyNote` prints a line under the answer key.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 5 May 2024

`taiyaribook-neet-ug-2024-full-{hall,solved}.pdf`, both made from `data/neet-ug-2024-full.json`. Figures are in `data/neet-2024-figures/`.

- Questions: booklet code T3 (200 questions, attempt 180). `attempt` in the JSON prints this in the header and the diagnosis.
- Answers: NTA final revised key of 26 July 2024, code T3.
- Q25: NTA first accepted options 1 and 3; the revised key accepts only option 1.
- Q146: the key says option 1 (10x), but the usual 10% rule gives option 4 (x). The solution says so, and `keyNote` prints both notes under the answer key.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 13 September 2020

`taiyaribook-neet-ug-2020-full-{hall,solved}.pdf`, both made from `data/neet-ug-2020-full.json`. Figures are in `data/neet-2020-figures/`.

- Questions: NTA's own booklet, code E1 (180 questions, all to be attempted, 180 minutes). Biology 1-90, Chemistry 91-135, Physics 136-180.
- Answers: NTA final key of 16 October 2020, code E1. No question was dropped. Answers were also matched by option text against the F1, G1 and H1 keys where the text could be compared, with no real conflicts.
- Q22 follows the key (option 4), but by the NCERT text that statement is also correct. The solution and `keyNote` say so.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 12 September 2021

`taiyaribook-neet-ug-2021-full-{hall,solved}.pdf`, both made from `data/neet-ug-2021-full.json`. Figures are in `data/neet-2021-figures/`.

- Questions: NTA's own booklet, code M4 (200 questions, attempt 180, 180 minutes).
- Answers: NTA final key of 1 November 2021, code M4. No question was dropped. Answers were also matched by option text against the O4 and P4 keys where the text could be compared (not for figure and match-the-list options), with no real conflicts.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 17 July 2022

`taiyaribook-neet-ug-2022-full-{hall,solved}.pdf`, both made from `data/neet-ug-2022-full.json`. Figures are in `data/neet-2022-figures/`.

- Questions: booklet code Q1 (200 questions, attempt 180).
- Answers: NTA final key of September 2022, code Q1. Answers were also matched by option text against the R1, S1 and T1 keys where the text could be compared (questions with figure or formula options could not be), with no real conflicts.
- Q93: dropped by NTA (`correctOption: "Drop"`).
- Q17, Q128 and Q180 follow the key, but the paper itself has a flaw in each. The solution and `keyNote` say what it is.
- Solutions, difficulty and topic tags are TaiyariBook's own.

## NEET (UG), 7 May 2023

`taiyaribook-neet-ug-2023-full-{hall,solved}.pdf`, both made from `data/neet-ug-2023-full.json`. Figures are in `data/neet-2023-figures/`.

- Questions: booklet code E1 (200 questions, attempt 180).
- Answers: NTA final key of 15 June 2023, code E1. Answers were also matched by text against the F1, G1 and H1 keys, with no conflicts.
- Q2: dropped by NTA (`correctOption: "Drop"`). Q150: NTA accepts options 1 and 3 (`"1,3"`).
- Q56: the key says option 4, but option 2 can be argued because some radical reactions have almost zero activation energy. The solution and `keyNote` say so.
- In the whole-paper list of most asked topics, Botany and Zoology are counted together as Biology.
- Solutions, difficulty and topic tags are TaiyariBook's own.
