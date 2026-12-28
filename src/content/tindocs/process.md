---
checked: 0.1.0
---

## What it's for

process runs other programs from Mojo. The standard library's `std.subprocess.run` goes through a shell and returns only stdout; this gives you the exit status, stderr, the environment, the working directory, timeouts and resource limits.

## Install

```sh
pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app
pixi add "mojo-compiler==1.3.0" "https://forge.mojolang.org::process"
```

It is prebuilt for macOS (Apple silicon) and Linux (x86-64 and arm64), and needs exactly Mojo 1.3.0. It brings [libc](/s/libc).

## Quick start

```mojo
from process import Command


def main() raises:
    var out = Command("ls").args(["-l", "/"]).timeout_seconds(10).run()
    if out.status.success():
        print(out.stdout_text())
    else:
        print(out.status, out.stderr_text())
```

## API

**`Command(program)`** is built up by chaining, then started with `run()`, which returns an `Output`.

- `arg`, `args`, `cwd`, `env`, `env_remove`, `env_clear`: what to run, and where.
- `stdin`, `stdout`, `stderr` take a **`Stdio`**: `inherit()`, `null()`, `capture()` or `file(path)`.
- `timeout_seconds` and `timeout_ms`: when time is up, the whole process group gets SIGTERM, then SIGKILL after `kill_grace_ms`.
- `limits` takes a **`Limits`**, for example with `cpu_seconds` set.
- `capture_limit(n_bytes)`: how much of each stream to keep, 64 MiB by default. Beyond it, the first and last halves are kept and `stdout_truncated` is set.

**`Output`** has `status`, `stdout_text()` and `stderr_text()`. **`ExitStatus`** has `success()`, `exited()`, `code()`, `signal()` and `timed_out()`.

## Behaviour

- There is no shell. The program is looked up in the child's `PATH`.
- A program that can't be started raises an error that names the step and the cause, such as `exec /usr/bin/pixy: No such file or directory (errno 2)`.
- The child gets stdin, stdout and stderr and no other open file.
- There is no sandboxing yet.
