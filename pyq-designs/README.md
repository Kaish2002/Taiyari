# Branded PYQ PDFs

| Design | Use it for |
| --- | --- |
| `hall` | Attempting the paper: two columns, answers only in a key at the end |
| `solved` | Revision: answer marked, short solution, QR rail on every page |

```bash
npx tsx scripts/generate-branded-pyq.ts scripts/samples/ssc-cgl-2026-10-28-shift-3.json
```

Optional arguments after the file: output folder, `hall` or `solved`, and a question limit.

- **New paper:** copy the sample JSON and replace the questions. Set `exam` to `ssc-cgl`, `upsc` or `neet`.
- **New exam:** add one entry to `EXAM_BRANDS` in `lib/pdf/branded/brand.ts` (colours, links, exam body).
- **WhatsApp link:** comes from `lib/config/socialChannels.ts`.
- On Linux, set `PUPPETEER_EXECUTABLE_PATH` if Chrome is not found.
