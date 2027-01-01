---
checked: 0.1.5
---

## What it's for

**In a Mojo program, each C function can be declared only one way.** Every `external_call` of the same function, in your code and in all the libraries you use, has to give it the same signature. These two are fine apart, and don't build together:

```mojo
external_call["getpid", c_int]()    # in one library
external_call["getpid", Int]()      # in another
```

```
error: existing function with conflicting signature
```

Mojo's compiler team treats this as [correct](https://github.com/modular/modular/issues/7506), so libraries have to agree. libc is one place for them to do it: each C function is declared once, and [threads](/s/threads), [evloop](/s/evloop), [memory-region](/s/memory-region), [postgres](/s/postgres), [tls](/s/tls), [objectstore](/s/objectstore) and [iceberg](/s/iceberg) call it instead of declaring their own.

## Install

```sh
pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app
pixi add "mojo-compiler==1.3.0" "https://forge.mojolang.org::libc"
```

The package is Mojo source, so it works with any Mojo from 1.3.0 up, on Linux (x86-64 and arm64) and macOS (Apple silicon). It is tested with Mojo 1.3.0.

The `modular-community` channel has an unrelated, older package that is also called `libc`. If your project uses that channel, list `https://forge.mojolang.org` before it, or pixi won't find this one.

## Quick start

```mojo
import libc


def main() raises:
    var message = String("hello\n")
    _ = libc.write(1, message.as_bytes().unsafe_ptr(), 6)
```

The functions take the C arguments and return the C result. There is no error handling, and there are no struct definitions: pass a pointer to any buffer of the right size.

## What's in it

About 225 functions, in modules named mostly after their C headers. A few are defined elsewhere, such as `strerror` in `libc.process`, because a released function stays in its module; `from libc.string import strerror` works too. They are all importable from `libc` itself, as `libc.getenv` or `libc.stat`. Version 0.1.4 added about 70, so that it has the C library functions that packages on [Mojo Forge](https://forge.mojolang.org) call: `malloc` and `free`, `memcpy`, random bytes, `stat`, directories, `pread`, semaphores, thread keys, terminal settings and others.

Mojo's standard library has its own versions of some of these, and they are often easier to use: `std.os.mkdir` raises an error where `libc.mkdir` returns -1. Use `libc` when you need the plain C call.

## How a declaration is chosen

1. **The standard library's**, if it has one. A test builds a program with both, on Linux and macOS.
2. **Otherwise the C header's.** An address is a pointer, never an `Int`. One that callers pass as NULL is an `Optional`. A variadic function such as `ioctl` says so with `num_fixed_args`.

A released declaration never changes, and stays in the module it was released in; new ones are only added. Compiled packages depend on that: 0.1.4 moved 12 functions, and the compiler crashed on packages built with 0.1.3. If you have 0.1.4, update to 0.1.5 with `pixi update libc`.

## Matching it without depending on it

A library can also copy these declarations. With Mojo 1.3.0, this is what makes two of them clash, and what doesn't:

| Differs in | Result |
|---|---|
| A pointer and an `Int` address | clash |
| A pointer and an `Optional` pointer | clash |
| Variadic or not, or the number of fixed arguments | clash |
| Returning nothing and returning an integer | clash |
| Attributes, which the standard library gives `free` | clash |
| What a pointer points to, or its origin | fine |
| `Int32` and `UInt32` | fine |
| `Int`, `UInt` and `Int64` | fine on 64-bit platforms |
| Returning `NoneType` and `Never` | fine |

## Limits

- It helps only the libraries that use it or match it.
- It covers what the Mojo libraries on Mojo Forge call, not all of libc.
- The bare `external_call["free", NoneType](p)` clashes with `libc.free`, and with the standard library's `input` and `std.subprocess`.
- `waitpid`'s status, and the attributes of `pthread_mutex_init` and `pthread_cond_init`, can't be NULL, because the standard library declares them as plain pointers.
