# AI use disclosure

This disclosure covers the Codegeist 2026 submission. It states what was generated with AI, what was captured from the live product, and what a human verified. It does not claim that any AI-generated image is a live screenshot.

## Tools used

| Area | Tool | What it produced |
|---|---|---|
| Code, tests, documentation drafts | Doubao coding assistant (ByteDance) | Drafted and refactored source, tests, and documentation; suggested fixes reviewed by the author |
| Demo narration | Doubao text-to-audio (ByteDance) — one male English voice, documentary read, fixed script in `preview/video/captions-narrated.srt` | Synthetic voice-over only; no human narrator; no music, no effects |
| Screenshots and product visuals | Microsoft Edge, live Atlassian site `one-atlas-ngpq.atlassian.net` | Captured from the running Jira UI; no generative image model used to fabricate product UI |
| Video assembly | ffmpeg recipe in `preview/video/filter-v2.txt` | Six screen-recording trims cut together, English captions burned in, six narration takes delayed into place, loudness normalised to −16 LUFS |

No image-generation model was used to create a product screen, a receipt, or a customer quote.

## What AI wrote, and what a human changed

- **Code and tests.** AI assistance was used to draft and refactor parts of the Forge app, its tests, and CLI tooling. The author ran the full local suite and fixed failures before submission; the test count and pass state are reproducible with `npm test` and `npm run check`. AI output was not accepted on the basis of looking plausible.
- **Documentation and submission copy.** AI assistance was used to draft and tighten README, judge packet, impact note, and Devpost copy. The author edited the claims, checked every number against a run artifact or a live response, and removed claims that could not be traced. No customer quote, pilot result, percentage, or usage statistic was invented by AI.
- **Demo video.** The narration is synthetic (Doubao text-to-audio, six takes in `preview/video/vo-live/`, script in `preview/video/captions-narrated.srt`). The visual track is a screen recording of the shipped app running inside Jira against the live Jira REST API: no typographic cards, no still image, no fixture frame. The video is not a screen recording of an AI-generated interface.
- **Screenshots.** Every gallery capture is from a real tenant (see `docs/GALLERY.md`); no fixture render is presented as a live capture.

## AI inside the product

- **No model in the scoring path.** Scoring is deterministic, local, and reproducible: six criteria over three-valued evidence, integer weights, and no model call. This is recorded in `docs/ADR.md#adr-0005` and enforced by `marketplace/check.js`.
- **Rovo agent.** The optional Rovo agent uses Atlassian's hosted agent runtime to restate the engine's output. Its prompt forbids it from computing a score; it must repeat the panel's criteria and weights, and must refuse a grade when coverage is thin. The agent is a read-only narrator, not a second scorer.
- **No outbound calls from the app.** The manifest requests no external fetch, and the privacy policy states that no content is sent outside Atlassian.

## What a reviewer can verify

- `npm test` — 470 assertions; `npm run check` — local gate.
- `docs/ADR.md#adr-0005` — why scoring has no model.
- `preview/video/vo-live/` — the six narration takes actually used (n1, n3, n4, n5, n6b, n7), plus the spoken script in `preview/video/captions-narrated.srt`. Voice: Doubao text-to-audio, one male English voice, documentary read, no post-processing beyond level matching.
- `preview/video/filter-v2.txt` — how the video is assembled: six trims, concat, burned captions, six `adelay` offsets, `loudnorm` to −16 LUFS / TP −1.5.
- `submission/gallery/captions.md` — which gallery images are live captures.

If the submission form asks for a one-line answer:

> Code, tests, docs, and submission copy were drafted with a Doubao coding assistant and edited and verified by the author. The demo voice is synthetic — Doubao text-to-audio, one male English voice reading a fixed script; no human narrator, no music, no effects. (The take files themselves carry the producer tag: the `vo-live/*.wav` headers contain an `AIGC` chunk with `"ContentProducer":"doubao"`.) Product screenshots are captured from the live Jira tenants; all six gallery images are live captures. The scoring path contains no model; the optional Rovo agent only restates deterministic results and cannot score.
