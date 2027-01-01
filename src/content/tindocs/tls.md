---
checked: 0.2.3
---

## What it's for

tls encrypts a connection with TLS 1.2 or 1.3, as a client or a server. It calls the OpenSSL library directly from Mojo: there is no C or C++ layer to build, and no async runtime to adopt. A session works on a socket you already have, or on bytes in memory, so it fits an event loop, a thread or a plain blocking program.

It doesn't open sockets or speak HTTP. For futures, TCP and an HTTP/1.1 client with TLS built in, use [evloop](/s/evloop), which is built on tls.

**Before you rely on it:** this is a first version, and it has had no independent security review. It comes with no warranty, and its contributors accept no liability: see [Legal](https://github.com/magmalake/tls.mojo#legal). Report a vulnerability as [SECURITY.md](https://github.com/magmalake/tls.mojo/blob/main/SECURITY.md) says, not in a public issue.

## Install

In a new project:

```install
tls
```

It is prebuilt for macOS (Apple silicon) and Linux (x86-64), and needs exactly Mojo 1.3.0. It brings [libc](/s/libc), and OpenSSL 3.5 or later (below 4) and its CA certificates from conda-forge.

## Quick start

Mojo's standard library has no sockets, so the example program opens one through [libc](/s/libc). Fetch it and run it in your project:

```sh
curl -fsSLO https://raw.githubusercontent.com/magmalake/tls.mojo/v0.2.3/examples/https_get.mojo
pixi run mojo run https_get.mojo example.com
```

It prints what was agreed, the reply's first line and its size, such as:

```
TLSv1.3 TLS_AES_256_GCM_SHA384 alpn: http/1.1
HTTP/1.1 200 OK
928 bytes
```

The TLS part, for a connected blocking socket `fd`:

```mojo
from tls import TlsConnector, TlsSession

def fetch(fd: Int, host: String) raises:
    var connector = TlsConnector(alpn=["http/1.1"])  # make one, reuse it
    var tls = TlsSession(connector, host, fd=fd)
    _ = tls.handshake()                              # raises if the certificate is bad

    var request = "GET / HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n"
    var sent = 0
    while sent < request.byte_length():
        sent += tls.write(request.as_bytes()[sent:])

    var buf = List[UInt8](length=16384, fill=0)
    var total = 0
    while True:
        var n = tls.read(buf)
        if n == 0:                                   # the server closed the connection
            break
        total += n
    print(total, "bytes")
```

A server gives its certificate and key, and passes each socket it accepts:

```mojo
var acceptor = TlsAcceptor(cert_file="server.pem", key_file="server.key")
var tls = TlsSession(acceptor, fd=accepted_fd)
```

## Without blocking

`handshake`, `read`, `write` and `close` never wait by themselves. On a non-blocking socket they return `TLS_WANT_READ` or `TLS_WANT_WRITE` when they can't go on: wait for that on the descriptor, then make the same call again. Keep calling `read` until it returns `TLS_WANT_READ` before you wait, because the session may hold data that the descriptor no longer shows.

## Without a socket

Leave out `fd` and move the encrypted bytes yourself, for io_uring, a proxy or a test:

```mojo
var tls = TlsSession(connector, "example.com")
_ = tls.handshake()
send(tls.take_output())    # after every call, even one that raised
tls.feed(received)         # then call handshake() or read() again
```

Call `feed_eof()` when the peer closes the transport.

## API

All settings are keyword arguments. The [API reference](/s/tls/api) has the details.

- `TlsConnector(ca_file, verify, alpn, cert_file, key_file, min_version, allow_truncation)`: client settings, all optional.
- `TlsAcceptor(cert_file, key_file, alpn, client_ca_file, min_version, allow_truncation)`: server settings. `client_ca_file` makes client certificates required.
- `TlsSession(connector, host, fd=...)` and `TlsSession(acceptor, fd=...)`: one connection.
- `handshake()`, `read(buf)`, `write(data)` and `close()`: the connection. `read` returns 0 at the end; `write` can take less than it was given.
- `feed(data)`, `feed_eof()` and `take_output()`: for sessions without `fd`.
- `version()`, `cipher()`, `alpn()` and `server_name()`: what was agreed.

## Behaviour to know

- **Certificates are verified** against OpenSSL's default CAs, and so is the host name or IP address. `SSL_CERT_FILE` and `SSL_CERT_DIR` are honoured. `verify=False` turns all of it off, and is for tests only.
- **TLS 1.2 is the minimum.** `min_version=TLS_1_3` raises it. Older versions can't be enabled.
- **A connection that is cut off is an error**, not an end of file, so a shortened reply can't pass for a whole one. Some servers skip TLS's closing message: `allow_truncation=True` accepts that, if your protocol has its own way to tell, such as `Content-Length`.
- **Sockets:** `fd` must be a socket, and the session never closes it. A peer that has gone away is an error, never a `SIGPIPE` that ends the program. On macOS the session sets `SO_NOSIGPIPE` on the socket for that.
- **Reading ahead:** a session takes what the socket has, usually up to 16.5 KB at a time and up to 66 KB during a large transfer. Don't read from the socket yourself while a session uses it.
- **Finding OpenSSL:** it is loaded from `$CONDA_PREFIX/lib`, next to the program, `../lib` from there, or where the dynamic linker looks, in that order. To ship a program outside its environment, put `libssl` and `libcrypto` next to it.
- **Threads:** connectors and acceptors can be shared. Use a session from one thread at a time.

## With other C bindings

In a Mojo program, each C function can be declared only one way: two libraries that declare the same one differently don't build together ([libc](/s/libc) explains it). tls keeps out of the way. It finds OpenSSL's functions when the program runs and calls them through pointers, so it declares none of them and can't clash with another OpenSSL binding. It calls the C socket functions through libc.

## Limits

- No revocation checks (CRL or OCSP).
- No choosing a certificate by server name, client session resumption, or early data.
- No QUIC or DTLS.
- Private keys can't be encrypted, and keys and certificates are read from files, not memory.
- Another Mojo library, [Mosaad-M/tls](https://github.com/Mosaad-M/tls), is also imported as `tls`. A program can't use both.

## Tests

`pixi run test` runs clients and servers against each other, in memory and over sockets: wrong hosts, untrusted certificates, client certificates, ALPN, tampered data and cut-off connections among them. CI runs it on Linux; each release also runs it on macOS.

tls is an independent project, not affiliated with or endorsed by the OpenSSL project.
