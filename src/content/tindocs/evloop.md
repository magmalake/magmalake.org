---
checked: 0.3.0
---

## What it's for

evloop waits on many sockets at once from ordinary Mojo code. It has poll-based futures and an executor that runs them on one thread, over epoll on Linux and kqueue on macOS, with timers, TCP, DNS, TLS and an HTTP/1.1 client on top. [objectstore](/s/objectstore) uses it to send many range reads at once.

Most of the code is [flare](https://github.com/ehsanmok/flare)'s, by Ehsan M. Kermani and contributors: its reactor, timer wheel, DNS resolver and TCP code, taken out of its HTTP server. If you want an HTTP server, use flare.

## Install

```sh
pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app
pixi add "mojo-compiler==1.3.0" "https://forge.mojolang.org::evloop"
```

It is prebuilt for macOS (Apple silicon) and Linux (x86-64), and needs exactly Mojo 1.3.0. It brings [libc](/s/libc) and [tls](/s/tls), which loads OpenSSL 3 from conda-forge at the first TLS connection.

## Quick start

Fetch three pages at once, on one thread:

```mojo
from evloop import join_all
from evloop.http import HttpCall, HttpPool, HttpRequest


def main() raises:
    var urls: List[String] = [
        "https://example.com/", "https://example.org/", "https://example.net/"
    ]
    var pool = HttpPool()  # keeps connections open for later calls
    var calls = List[HttpCall]()
    for url in urls:
        calls.append(HttpCall(pool, HttpRequest.get(url)))
    var responses = join_all(calls^)
    for i in range(len(responses)):
        print(urls[i], responses[i].status, len(responses[i].body), "bytes")
```

## The model

Mojo has no `async` and `await`. An operation that waits is a struct:

```mojo
trait Future(Deinitable, Movable):
    comptime Output: Deinitable & Movable
    def poll(mut self, mut cx: Context) raises -> Poll
    def take(mut self) raises -> Self.Output
```

`poll` does what it can without blocking. It returns `Poll.ready()`, or what to wait for: `Poll.readable(fd)`, `Poll.writable(fd)`, `Poll.at(deadline)` or `Poll.woken()`. The executor polls it again when that happens, and calls `take` once it is done.

| Piece | What it is |
|---|---|
| `block_on`, `join_all`, `JoinAll` | Run futures from synchronous code, or join a list from inside a task |
| `Executor`, `JoinHandle`, `spawn` | Runs tasks on one thread; a handle dropped before its task finishes aborts it |
| `Sleep`, `Timeout[F]` | Timers |
| `Offload[J: Job]` | A blocking call on a thread of its own, awaited like the rest |
| `evloop.net` | `Connect`, `ConnectHost`, `TcpStream`, `WriteAll`, `ReadToEnd`, `TcpListener`, `Accept`, `Resolve` |
| `evloop.tls` | `TlsConnector`, `TlsAcceptor`, `TlsStream`, `TlsConnect`, `TlsAccept`; TLS 1.2 or newer, through [tls](/s/tls) |
| `evloop.http` | `HttpCall`, `HttpPool`, `HttpRequest`, `HttpResponse` |

[AGENTS.md](https://github.com/magmalake/evloop.mojo/blob/main/AGENTS.md) in the repository is the guide to writing futures of your own.

## TLS

`https` URLs need no setup: the certificate and host name are checked by default. For ALPN, a client certificate or TLS 1.3 only, make the settings with the [tls](/s/tls) package and pass them to evloop's connector:

```mojo
import tls
from evloop.tls import TlsConnector

var connector = TlsConnector(tls.TlsConnector(alpn=["http/1.1"], min_version=tls.TLS_1_3))
```

Add `allow_truncation=True` there for HTTP servers that close without TLS's closing message; evloop's own settings already accept that. `TlsStream.session()` tells what was agreed. Before 0.3.0 evloop had its own OpenSSL binding; code that makes a `TlsStream` itself now passes it a `TlsConnector` or `TlsAcceptor`, and a build with `-I evloop.mojo/src` needs `-I tls.mojo/src` too.

## Limits

- After a fork, the child opens its own `HttpPool` connections, but a request that was in progress still shares its socket with the parent: finish it in only one of the two. Before 0.2.1 the child used the parent's pooled connections too.
- The HTTP client has no redirects, decompression, pipelining or HTTP/2.
- A program that declares `send`, `recv`, `connect`, `poll` or other C functions evloop calls has to use [libc](/s/libc) for them.
- If the task `block_on` waits for can never be woken, it raises instead of hanging.
