---
checked: 0.2.0
---

## What it's for

xml reads XML 1.0 documents, such as the answers of cloud APIs: EC2 responses, S3 bucket listings, Azure Blob results. It's a pull parser plus a flat, read-only tree you query by path, like `reservationSet/item/instancesSet/item`. It has no dependencies and no FFI.

## Install

```sh
pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app
pixi add "mojo-compiler==1.3.0" "https://forge.mojolang.org::xml"
```

It is prebuilt for macOS (Apple silicon) and Linux (x86-64), and needs exactly Mojo 1.3.0.

## Quick start

Page through an S3 `ListObjectsV2` answer:

```mojo
from xml import NO_NODE, Document


def main() raises:
    var body = String(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">'
        "<Name>lake</Name><IsTruncated>true</IsTruncated>"
        "<Contents><Key>data/a.parquet</Key><Size>1024</Size></Contents>"
        "<Contents><Key>data/b&amp;c.parquet</Key><Size>2048</Size></Contents>"
        "<NextContinuationToken>tok-2</NextContinuationToken>"
        "</ListBucketResult>"
    )
    var doc = Document.parse(body)
    var root = doc.root()
    for c in doc.find_all(root, "Contents"):
        print(doc.child_text(c, "Key"), Int(doc.child_text(c, "Size")))
    if doc.child_text(root, "IsTruncated") == "true":
        print("next:", doc.child_text(root, "NextContinuationToken"))
    print(doc.find(root, "Contents/Owner") == NO_NODE)   # True
```

## API

Everything is exported from `xml`.

**`Document`**: the whole document as a tree. A node is an element, named by an `Int` id; `NO_NODE` (`-1`) means none.

- `Document.parse(doc: String) raises -> Document`: parses the whole document, raising on malformed XML or a missing root. `Document.parse(data=bytes)` takes a `Span[UInt8]` and works out the encoding: UTF-8, UTF-16, ISO-8859-1 or US-ASCII.
- `root(self) -> Int`, `parent(self, node: Int) -> Int` and `children(self, node: Int) -> List[Int]`; `len(doc)` is the number of elements.
- `name(self, node: Int) -> String`: the element's name as written, prefix included.
- `text(self, node: Int) -> String`: the element's own text, with references replaced and without the indentation between its child elements. Text that is only spaces is kept in an element without children.
- `attr(self, node: Int, name: String, default: String = "") -> String`: an attribute's value, matched by its full name. `has_attr` tells a missing attribute from an empty one.
- `child(self, node: Int, name: String) -> Int` and `child_text(self, node: Int, name: String, default: String = "") -> String`: the first child with that local name, or its text.
- `find_all(self, node: Int, path: String) -> List[Int]`: every element reached by the `/`-separated path, in document order. `find(self, node: Int, path: String) -> Int` and `find_text(self, node: Int, path: String, default: String = "") -> String` take the first.

**`XmlReader(doc: String)`** or **`XmlReader(data=bytes)`**: the pull parser. Creating one can raise.

- `next(mut self) raises -> XmlEvent`: the next event. Call it until `kind` is `EVENT_EOF`.
- `depth(self) -> Int`: how many elements are open.
- **`XmlEvent`** has `kind`, `name`, `text` and `attrs: List[Attr]`; an **`Attr`** has `name` and `value`. The kinds are `EVENT_START`, `EVENT_END`, `EVENT_TEXT`, `EVENT_PI` (a processing instruction), `EVENT_SKIPPED` (an entity that wasn't read) and `EVENT_EOF`. A self-closing tag gives a start and an end.

Also exported: `local_name(name: String) -> String`, which strips a namespace prefix, and `is_blank(s: String) -> Bool`.

## Errors and limits

- It is a non-validating processor of XML 1.0, fifth edition. A document that isn't well-formed raises an error with the line and column.
- The DTD inside the document is parsed: its entities are expanded, its attribute defaults filled in and attribute values normalised. Elements aren't checked against it.
- External entities and DTDs are never fetched. The reader reports such an entity as `EVENT_SKIPPED`; `Document` raises an error.
- Entity bombs are refused: beyond 8 MiB, entities may expand to at most 100 times the size of the document.
- Path segments match local names (`ec2:item` matches `item`) and `*` matches any element. There are no predicates, attribute steps or `//`. `attr` matches the full name, prefix included.
- Namespaces are left as written, XML 1.1 documents are read as 1.0, and comments and notations are checked but not reported. The whole document is held in memory.
- Node ids aren't checked: compare with `NO_NODE` before you pass one to `name`, `text` or `children`.

## Changed in 0.2.0

- Malformed documents that used to parse now raise an error.
- `XmlReader(...)` can raise, and `next()` can return `EVENT_PI` and `EVENT_SKIPPED`.
- `decode_entities` is gone.

## Speed

MB/s on an Apple M4, one thread, against the C and C++ libraries from conda-forge:

| | S3 listing | EC2, indented | OpenStreetMap | English prose | Chinese prose |
|---|---:|---:|---:|---:|---:|
| `XmlReader` | 377 | 402 | 280 | 3142 | 1833 |
| expat 2.11.0 | 349 | 322 | 228 | 663 | 1120 |
| `Document` | 705 | 660 | 480 | 6056 | 2705 |
| libxml2 2.15.4 tree | 364 | 280 | 157 | 1828 | 633 |
| pugixml 1.15 tree | 2760 | 2552 | 2153 | 5066 | 4928 |

pugixml skips many of the checks above.

## Tests

`pixi run test` runs the unit tests, and `pixi run conformance` the [W3C suite](https://www.w3.org/XML/Test/), whose results are compared with expat's. CI runs both.
