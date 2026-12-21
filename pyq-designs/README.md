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
