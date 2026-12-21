"""Usage: python3 scripts/append-pages.py <original.pdf> <extra.pdf> <output.pdf> [--back-cover-first] [--watermark]   (needs pypdf, Pillow)

Adds the extra pages after the original paper. The original pages and scans are copied as they are.
--back-cover-first moves the last original page (the English cover of a UPSC booklet) to the front.
--watermark lays a faint logo over every page and prints the web address, with a link, at the foot of the original pages.
"""
import sys

from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link
from pypdf.generic import ArrayObject, DecodedStreamObject, DictionaryObject, NameObject, NumberObject

SITE = "www.taiyaribook.in"
URL = "https://www.taiyaribook.in/?utm_source=pyq_pdf&utm_medium=link"
STRENGTH = 0.09  # how strongly the logo shows, from 0 to 1
STRENGTH_EXTRA = 0.045  # on the added pages, so it does not tint the charts


def stream(writer, data, **entries):
    s = DecodedStreamObject()
    s.set_data(data)
    s = s.flate_encode()
    for key, value in entries.items():
        s[NameObject("/" + key)] = value
    return writer._add_object(s)


def watermark(writer, originals):
    art = Image.open("lib/pdf/branded/assets/owl-line.png").convert("RGBA")
    art = Image.alpha_composite(Image.new("RGBA", art.size, "white"), art).convert("RGB")
    name = NameObject

    def faint(strength):
        pixels = Image.blend(Image.new("RGB", art.size, "white"), art, strength).tobytes()
        return stream(writer, pixels, Type=name("/XObject"), Subtype=name("/Image"), Width=NumberObject(art.width),
                      Height=NumberObject(art.height), ColorSpace=name("/DeviceRGB"), BitsPerComponent=NumberObject(8))

    logos = [faint(STRENGTH), faint(STRENGTH_EXTRA)]
    # Multiply darkens what is below and never covers it, so the printed text stays as sharp as before.
    multiply = writer._add_object(DictionaryObject({name("/Type"): name("/ExtGState"), name("/BM"): name("/Multiply")}))
    font = writer._add_object(DictionaryObject({name("/Type"): name("/Font"), name("/Subtype"): name("/Type1"), name("/BaseFont"): name("/Helvetica-Bold")}))
    before = stream(writer, b"q\n")
    for i, page in enumerate(writer.pages):
        x, y, w, h = (float(v) for v in (*page.mediabox.lower_left, page.mediabox.width, page.mediabox.height))
        size = w * 0.62
        ops = f"\nQ q /TBm gs {size:.2f} 0 0 {size * art.height / art.width:.2f} {x + (w - size) / 2:.2f} {y + (h - size) / 2:.2f} cm /TBlogo Do Q\n"
        if i < originals:
            width = 92  # SITE in 9.5 pt Helvetica Bold
            left = x + (w - width) / 2
            ops += f"q 0.04 0.32 0.5 rg BT /TBf 9.5 Tf {left:.2f} {y + 17:.2f} Td ({SITE}) Tj ET Q\n"
        contents = page.raw_get("/Contents")
        existing = contents.get_object()
        parts = list(existing) if isinstance(existing, ArrayObject) else [contents]
        page[name("/Contents")] = ArrayObject([before, *parts, stream(writer, ops.encode())])
        resources = DictionaryObject(page["/Resources"].get_object())
        for group, key, ref in (("/XObject", "/TBlogo", logos[i >= originals]), ("/ExtGState", "/TBm", multiply), ("/Font", "/TBf", font)):
            entries = DictionaryObject(resources[group].get_object()) if group in resources else DictionaryObject()
            entries[name(key)] = ref
            resources[name(group)] = entries
        page[name("/Resources")] = resources
        if i < originals:
            writer.add_annotation(i, Link(rect=(left - 4, y + 11, left + width + 4, y + 30), url=URL, border=[0, 0, 0]))


flags = {a for a in sys.argv[1:] if a.startswith("--")}
original, extra, output = [a for a in sys.argv[1:] if not a.startswith("--")]
count = len(PdfReader(original).pages)
if "--back-cover-first" in flags:
    writer = PdfWriter()
    writer.append(original, pages=[count - 1, *range(count - 1)], import_outline=False)
else:
    writer = PdfWriter(clone_from=original)
writer.append(extra, import_outline=False)
if "--watermark" in flags:
    watermark(writer, count)
writer.write(output)
print(f"{output}: {count} original + {len(PdfReader(extra).pages)} new pages")
