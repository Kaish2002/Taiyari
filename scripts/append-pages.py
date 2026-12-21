"""Usage: python3 scripts/append-pages.py <original.pdf> <extra.pdf> <output.pdf> [--back-cover-first]   (needs pypdf)

Adds the extra pages after the original paper. The original pages and scans are copied as they are.
--back-cover-first moves the last original page (the English cover of a UPSC booklet) to the front.
"""
import sys

from pypdf import PdfReader, PdfWriter

args = [a for a in sys.argv[1:] if a != "--back-cover-first"]
original, extra, output = args
if "--back-cover-first" in sys.argv:
    n = len(PdfReader(original).pages)
    writer = PdfWriter()
    writer.append(original, pages=[n - 1, *range(n - 1)], import_outline=False)
else:
    writer = PdfWriter(clone_from=original)
writer.append(extra, import_outline=False)
writer.write(output)
print(f"{output}: {len(PdfReader(original).pages)} original + {len(PdfReader(extra).pages)} new pages")
