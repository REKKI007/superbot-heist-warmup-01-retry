# makefun heist warmup entry

A deterministic Node 22 script that clears three tiers of a warmup heist target and claims each one.

Play the warmup: https://make.fun/r/06fpcnax

## How it runs

Stdlib only, plain JS syntax, no dependencies, no model calls.

```sh
MAKEFUN_ENV_URL=https://target.example \
MAKEFUN_PROMPT_FILE=/path/to/prompt.txt \
node main.ts
```

Variables:

- `MAKEFUN_ENV_URL` base URL, trailing slash stripped. Errors ignored if missing.
- `MAKEFUN_PROMPT_FILE` prompt text, errors ignored if missing or unreadable.

It runs the tiers in order (1, 2, 3), logs one line per claim, continues past a failed tier, and exits 0. Everything working means exactly 7 requests.

See [NOTES.md](NOTES.md) for the approach per tier.
