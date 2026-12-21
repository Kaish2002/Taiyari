"""Usage: python3 scripts/append-pages.py <original.pdf> <extra.pdf> <output.pdf>   (needs pypdf)

Adds the extra pages after the original paper. The original pages and scans are copied as they are.
"""
import sys

from pypdf import PdfReader, PdfWriter

original, extra, output = sys.argv[1:]
writer = PdfWriter(clone_from=original)
writer.append(extra, import_outline=False)
writer.write(output)
print(f"{output}: {len(PdfReader(original).pages)} original + {len(PdfReader(extra).pages)} new pages")
