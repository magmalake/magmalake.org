---
checked: 0.2.0
---

## What it's for

docxtotext gets the text out of a Word `.docx` document, in pure Mojo. A `.docx` is a ZIP file with XML in it: this reads both itself, and decompresses with [deflate](/s/deflate). It only reads text. It doesn't write or edit documents.

## Install

In a new project:

```install
docxtotext
```

## Quick start

Print the text of a document:

```mojo
from docxtotext import extract_text, read_file

def main() raises:
    print(extract_text(read_file("report.docx")))
```

## API

- `read_file(path: String) raises -> List[UInt8]`: the file's bytes.
- `extract_text(data: List[UInt8]) raises -> String`: the document's text, then that of its headers and footers. It raises an error when the file isn't a Word document.

To look inside the ZIP file:

- `parse_central_directory(data: List[UInt8]) raises -> List[ZipEntry]`: what it holds.
- `extract_entry(data: List[UInt8], e: ZipEntry) raises -> List[UInt8]` and `read_zip_member(data: List[UInt8], name: String) raises -> List[UInt8]`: one member's bytes.
- `extract_text_from_xml(xml: List[UInt8]) raises -> String`: the text of one WordprocessingML part.

## Limits

- Footnotes, endnotes, comments and text boxes are left out.
- List numbers and bullets are left out; the text of the items is kept.
- A table's cells come out one paragraph per line, without its columns.
- Fields such as page numbers give the text Word last saved for them.
- The older binary `.doc` format and ZIP64 archives aren't read.

## Tests

`pixi run test` makes `.docx` files with Python's `zipfile`, compressed and stored, and checks their text. CI runs it on Linux.
