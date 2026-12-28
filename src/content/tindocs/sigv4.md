---
checked: 0.1.6
---

## What it's for

sigv4 signs requests to AWS and to the services that use the same scheme. You give it the method, path, query, headers and credentials; it gives you the `Authorization` header or a presigned query string. Credentials, HTTP and retries are yours.

## Install

```sh
pixi init app -c conda-forge -c https://conda.modular.com/max -c https://forge.mojolang.org && cd app
pixi add "mojo-compiler==1.3.0" "https://forge.mojolang.org::sigv4"
```

It is prebuilt for macOS (Apple silicon) and Linux (x86-64), and needs exactly Mojo 1.3.0. It brings [libc](/s/libc).

## Quick start

```mojo
from sigv4.crypto import sha256_hex
from sigv4.signer import AmzTime, Header, QueryParam, sign_request


def main() raises:
    var body = String('{"Granularity":"MONTHLY"}')
    var when = AmzTime.now()
    var headers: List[Header] = [
        Header("host", "ce.us-east-1.amazonaws.com"),
        Header("x-amz-date", when.amz_date),
        Header("content-type", "application/x-amz-json-1.1"),
        Header("x-amz-target", "AWSInsightsIndexService.GetCostAndUsage"),
    ]
    var signed = sign_request(
        "POST", "/", List[QueryParam](), headers, sha256_hex(body),
        "AKIDEXAMPLE", "example-secret", "us-east-1", "ce", when,
        normalize=True,
    )
    print(signed.authorization)   # AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/…
```

`normalize=True` collapses `.`, `..` and repeated slashes in the path, as every AWS service except S3 wants. Leave it out for S3, which signs the path as written.

## API

- **`sigv4.signer`**: `sign_request` and `presign_query`; the steps they are made of, `canonical_request`, `string_to_sign` and `signing_key`; and `AmzTime`, `Header`, `QueryParam` and `url_encode`.
- **`sigv4.crypto`**: `sha256`, `sha256_hex`, the streaming `Sha256`, `hmac_sha256`, `to_hex` and `from_hex`. `sha256_backend()` names the implementation in use: the ARMv8 or Intel/AMD SHA instructions, or plain Mojo.

## Tests

`pixi run test` checks the canonical request, the string to sign and the signature of every usable case in AWS's `aws-sig-v4-test-suite`, and the FIPS 180-4 and RFC 4231 vectors for SHA-256 and HMAC.
