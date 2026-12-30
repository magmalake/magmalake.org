---
checked: 0.2.0
---

## What it's for

pdftotext gets the text out of a PDF, in pure Mojo: it parses the file itself and decompresses its streams with [deflate](/s/deflate). It only reads text. It doesn't write PDFs, or read images, forms or metadata.

**It can miss text.** From PDF 1.5 on, a file can keep its objects in compressed object streams, which this only partly works around. Check it on your own files first.

## Install

In a new project:

```install
pdftotext
```

Keep the channel in the name, as above: conda-forge's `pdftotext` is a Python library, and an environment can hold only one of the two.

## Quick start

Print the text of a file:

```mojo
from pdftotext import extract_text, read_file

def main() raises:
    print(extract_text(read_file("report.pdf")))
```

## API

- `read_file(path: String) raises -> List[UInt8]`: the file's bytes.
- `extract_text(data: List[UInt8]) raises -> String`: the text of every page, in the order the file draws it.
- `extract_text_layout(data: List[UInt8]) raises -> String`: the same text put back into rows by its place on the page, so the columns of a bank statement stay on one line.

The other names in the [API reference](/s/pdftotext/api) are the steps these are made of.

## What it reads

- Pages found through the page tree, or by scanning for objects when the file's index is broken or missing.
- Streams that are uncompressed or use FlateDecode.
- Text through each font's `/ToUnicode` map, and as Latin-1 without one.

## Limits

- Objects in compressed object streams (`/ObjStm`), as above.
- Fonts and resources that a page names indirectly, and `/Differences` encodings: that text can come out wrong or be missing.
- LZW, ASCII85 and ASCIIHex streams.
- Encrypted PDFs, and scanned pages, which need OCR.

## Tests

`pixi run test` checks the text of small PDFs with compressed streams, a page tree and a `/ToUnicode` map. CI runs it on Linux.
