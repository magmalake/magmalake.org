---
checked: 0.2.0
---

## What it's for

jinja2 renders the chat templates that language models ship with, the ones that turn a list of messages into a prompt, without Python. It is the part of Jinja2 those templates use, not all of it. It has no dependencies and no FFI.

## Install

In a new project:

```install
jinja2
```

Keep the channel in the name, as above: conda-forge's `jinja2` is the Python library. An environment can hold only one of the two, so a project that also needs the Python one, directly or through another package, needs a separate pixi environment for it.

## Quick start

Two messages and the start of the answer:

```mojo
from jinja2 import Template, parse_json

def main() raises:
    var chat = Template.compile(
        "{% for m in messages %}<|{{ m.role }}|>{{ m.content | trim }}\n{% endfor %}"
        "{% if add_generation_prompt %}<|assistant|>{% endif %}"
    )
    var ctx = parse_json(
        '{"messages": [{"role": "system", "content": "Be brief."},'
        ' {"role": "user", "content": " What is Mojo? "}],'
        ' "add_generation_prompt": true}'
    )
    print(chat.render(ctx, now_epoch=0))
```

It prints:

```
<|system|>Be brief.
<|user|>What is Mojo?
<|assistant|>
```

## API

Everything here is exported from `jinja2`.

**`Template`**

- `Template.compile(source: String, name: String = "") raises -> Template`: parses a template, to render as often as you like.
- `render(self, ctx: Value, now_epoch: Int) raises -> String`: the text. `now_epoch` is the time `strftime_now` formats, in seconds since 1970, in UTC.
- `render_result(self, ctx: Value, now_epoch: Int) -> RenderResult`: the same without raising. It has `ok`, `text` (the error message when `ok` is false) and `user_error`, which is true when the template itself called `raise_exception`.

**`Value`** is what a template works with. `parse_json(s: String) raises -> Value` is the easy way to make one. Or build it from `Value.mapping()`, `Value.list_of(items)`, `Value.string(s)`, `Value.int(n)`, `Value.float(x)`, `Value.bool(b)` and `Value.none()`, with `map_set(key, value)` to fill a mapping. `to_json(v: Value, indent: Int) raises -> String` writes one out.

## What templates can use

- Statements: `if`, `elif`, `else`, `for` (with `loop.index`, `loop.first` and the like), `set`, and whitespace control with `{%-` and `-%}`.
- Filters: `tojson`, `trim`, `length`, `list`, `string`, `selectattr`, `first` and `last`.
- Tests: `defined`, `none`, `mapping`, `iterable`, `string`, `number`, `true` and `false`.
- Functions: `namespace`, `raise_exception` and `strftime_now`, and `.items()` on a mapping.

## Limits

- No macros, includes, imports or template inheritance, and no other filters, tests or methods: an unknown one raises an error.
- Undefined values are false in a condition, but printing one raises an error.
- `tojson` keeps the order of the keys, as Hugging Face transformers does and Jinja2 by default doesn't.
- There is no autoescaping: don't use it to make HTML from text you don't trust.

## Tests

`pixi run test` runs the unit tests. `pixi run conformance` renders 95 template and context pairs with this package and with Python's Jinja2, set up as transformers does, and compares the bytes. The chat templates of Llama 3.2, Qwen 2.5, Gemma 2, Phi-3 and Mistral 7B are among them. CI runs both on Linux.
