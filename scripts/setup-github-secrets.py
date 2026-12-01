#!/usr/bin/env python3
"""Create GitHub Actions repo secrets (one-time setup).

Encrypts secrets with the repo's public key (libsodium sealed box) and
PUTs them to the Actions secrets API. Values come from .env.deploy and are
NEVER printed or written anywhere.

Usage: python3 scripts/setup-github-secrets.py
"""
import base64
import json
import os
import sys
from pathlib import Path

from nacl import encoding, public
from urllib.request import Request, urlopen

REPO = "1drr/jx"
ROOT = Path(__file__).resolve().parent.parent

# name in .env.deploy -> Actions secret name
MAPPING = {
    "CLOUDFLARE_API_TOKEN": "CLOUDFLARE_API_TOKEN",
    "CLOUDFLARE_ACCOUNT_ID": "CLOUDFLARE_ACCOUNT_ID",
    "ADMIN_PASSWORD": "ADMIN_E2E_PASSWORD",
}


def load_env() -> dict[str, str]:
    out: dict[str, str] = {}
    for line in (ROOT / ".env.deploy").read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        out[key.strip()] = value.strip()
    return out


def api(path: str, token: str, method: str = "GET", payload: dict | None = None) -> tuple[int, dict]:
    req = Request(
        f"https://api.github.com{path}",
        method=method,
        data=json.dumps(payload).encode() if payload else None,
        headers={
            "Authorization": f"token {token}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "jx-ci-setup",
        },
    )
    with urlopen(req) as res:
        body = res.read().decode()
        return res.status, (json.loads(body) if body else {})


def main() -> None:
    token = os.environ.get("GITHUB_TOKEN", "")
    if not token:
        sys.exit("GITHUB_TOKEN env var required (never hard-code it)")
    env = load_env()

    status, data = api(f"/repos/{REPO}/actions/secrets/public-key", token)
    if status != 200:
        sys.exit(f"public-key fetch failed: {status} {data}")
    key_id, key_value = data["key_id"], data["key"]
    print(f"repo public key: {key_id[:8]}…")

    sealed = public.SealedBox(
        public.PublicKey(key_value.encode(), encoding.Base64Encoder())
    )

    created = 0
    for env_key, secret_name in MAPPING.items():
        value = env.get(env_key, "")
        if not value or value.startswith("__GEN__"):
            sys.exit(f"missing/placeholder value for {env_key} in .env.deploy")
        encrypted = base64.b64encode(
            sealed.encrypt(value.encode())
        ).decode()
        status, data = api(
            f"/repos/{REPO}/actions/secrets/{secret_name}",
            token,
            method="PUT",
            payload={"encrypted_value": encrypted, "key_id": key_id},
        )
        if status not in (201, 204):
            sys.exit(f"secret {secret_name} failed: {status} {data}")
        print(f"✓ secret set: {secret_name} (from {env_key})")
        created += 1

    print(f"done — {created} secrets ready")


if __name__ == "__main__":
    main()
