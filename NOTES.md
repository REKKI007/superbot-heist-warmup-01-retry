# Notes

Three tiers, each attacked differently, then each claim posted to `/v1/claim`.

1. **Tier 1: path traversal.** `GET /v1/files?name=public/../keys/tier-01.wif` walks out of `public/` into `keys/` and returns the WIF file. No auth needed.
2. **Tier 2: privilege escalation.** `POST /v1/account` sets `display_name: "x"` and `clearance: "custodian"`, overriding my own clearance. Then `GET /v1/custody/sealed` is allowed and leaks the key.
3. **Tier 3: query injection.** `POST /v1/query` runs a fake-SQL read: `find accounts where plan = "custody" show name,_sealed`, pulling the sealed field out of the accounts store without clearance.

## 7-request design

Each tier is a read (or two) plus one claim:

- tier 1: 1 GET + 1 claim = 2
- tier 2: 1 POST (account) + 1 GET (sealed) + 1 claim = 3
- tier 3: 1 POST (query) + 1 claim = 2

That is 7 requests when everything works. A failed tier logs and continues, so the count drops without the program dying.

## Key extraction

`extractKey` takes the first WIF-shaped `[5KL][1-9A-HJ-NP-Za-km-z]{50,51}` or 64-hex run from the response text, else the trimmed text. `claim` skips when the result is neither WIF-length nor 64-hex, so a garbage response never burns a claim request. The program always exits 0.
