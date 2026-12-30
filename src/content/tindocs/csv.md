---
checked: 0.2.0
---

## What it's for

csv reads CSV text (RFC 4180) into rows of strings. It handles what splitting on commas gets wrong: quoted fields that hold commas, newlines or quotes. It has no dependencies and no FFI.

## Install

In a new project:

```install
csv
```

## Quick start

A payee and an amount with commas in them:

```mojo
from csv import parse

def main() raises:
    var rows = parse('date,payee,amount\n2026-12-01,"AMAZON.COM, INC.","1,234.56"\n')
    for row in rows:
        print(row[0], "|", row[1], "|", row[2])
```

It prints:

```
date | payee | amount
2026-12-01 | AMAZON.COM, INC. | 1,234.56
```

## API

- `parse(text: String) raises -> List[List[String]]`: the rows of CSV text, header included.
- `read(path: String) raises -> List[List[String]]`: the same, for a file.

## Behaviour and limits

- Unquoted fields are trimmed; quoted fields are kept as they are, so `" a "` keeps its spaces.
- Rows with nothing but empty fields are dropped, and so are blank lines.
- Rows can differ in length: nothing is padded or checked against the header.
- Malformed input isn't reported. A quote that is never closed takes in the rest of the text.
- The comma is the only delimiter, every value is a `String`, and the whole text is held in memory. It doesn't write CSV.

## Tests

`pixi run test` runs the RFC 4180 cases. CI runs them on Linux.
