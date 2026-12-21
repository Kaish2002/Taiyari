"""Usage: python3 scripts/shrink-scan-pdf.py <file.pdf> [...]   (needs pypdf, pillow, numpy)

Chrome stores each scanned question as full colour, which makes the PDF slow to open and preview.
This rewrites those images as black and white (CCITT Group 4), in place. Links and text are kept.
"""
import io
import os
import sys

import numpy as np
from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, BooleanObject, DictionaryObject, NameObject, NumberObject, StreamObject


def group4(gray):
    # Fold the bitmap into one strip so the TIFF holds a single raw G4 stream.
    h = gray.shape[0]
    buf = io.BytesIO()
    Image.fromarray(gray).point(lambda v: 255 if v >= 128 else 0).convert("1").save(
        buf, "TIFF", compression="group4", tiffinfo={278: h}
    )
    tiff = Image.open(buf)
    offsets, sizes = tiff.tag_v2[273], tiff.tag_v2[279]
    assert len(offsets) == 1
    return buf.getvalue()[offsets[0] : offsets[0] + sizes[0]], tiff.tag_v2[262] == 1


for path in sys.argv[1:]:
    before = os.path.getsize(path)
    writer = PdfWriter(clone_from=PdfReader(io.BytesIO(open(path, "rb").read())))
    done = 0
    for page in writer.pages:
        objects = page["/Resources"].get("/XObject", {})
        for ref in list(objects.values()):
            img = ref.get_object()
            if img.get("/Subtype") != "/Image" or img.get("/Filter") != "/FlateDecode":
                continue
            w, h = int(img["/Width"]), int(img["/Height"])
            data = np.frombuffer(img.get_data(), "uint8")
            gray = data.reshape(h, w, -1)[:, :, 0]
            raw, black_is_1 = group4(gray)
            new = StreamObject()
            new._data = raw
            new.update({
                NameObject("/Type"): NameObject("/XObject"), NameObject("/Subtype"): NameObject("/Image"),
                NameObject("/Width"): NumberObject(w), NameObject("/Height"): NumberObject(h),
                NameObject("/ColorSpace"): NameObject("/DeviceGray"), NameObject("/BitsPerComponent"): NumberObject(1),
                NameObject("/Filter"): NameObject("/CCITTFaxDecode"),
                NameObject("/DecodeParms"): DictionaryObject({
                    NameObject("/K"): NumberObject(-1), NameObject("/Columns"): NumberObject(w),
                    NameObject("/Rows"): NumberObject(h), NameObject("/BlackIs1"): BooleanObject(black_is_1),
                }),
            })
            new.indirect_reference = ref.indirect_reference
            writer._objects[ref.idnum - 1] = new
            done += 1
    writer.compress_identical_objects(remove_unreferenced=True)
    writer.pdf_header = "%PDF-1.4"
    writer.write(path)
    print(f"{path}: {done} images, {before / 1048576:.1f} MB -> {os.path.getsize(path) / 1048576:.1f} MB")
