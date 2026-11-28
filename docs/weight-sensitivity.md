# Weight sensitivity · F7

Corpus: `test/fixtures/inbox/seed-21.csv` · sha256 `282d34004a6d…` · 5-item top rank

Perturbation: each of P1–P6 × (1 ± 0.2) and all six together × (1 ± 0.2). Thresholds unchanged.

> This is **simulated shape evidence**. It tests whether ranking is stable under weight perturbation; it does **not** test whether the weights are correct. Real labels are still required (B2, owner action).

| Profile | Baseline top-5 | Flips | Cases | Status |
|---|---|---:|---:|---|
| `software` | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 | 3 | 14 | FAIL |
| `launch` | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 | 4 | 14 | FAIL |
| `portfolio` | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 | 4 | 14 | FAIL |

## Case detail

| Profile | Perturbation | Flipped | Top-5 |
|---|---|---|---|
| `software` | P1-20% | **yes** | DEL-101 > DEL-102 > DEL-103 > DEL-106 > PAY-201 |
| `software` | P1+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P2-20% | **yes** | DEL-106 > OPS-307 > PAY-207 > OPS-306 > DEL-101 |
| `software` | P2+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P3-20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P3+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P4-20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P4+20% | **yes** | DEL-106 > OPS-307 > PAY-207 > OPS-306 > DEL-101 |
| `software` | P5-20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P5+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P6-20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | P6+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | ALL-20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `software` | ALL+20% | no | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `launch` | P1-20% | **yes** | DEL-104 > PAY-203 > OPS-302 > DEL-101 > DEL-102 |
| `launch` | P1+20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P2-20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P2+20% | **yes** | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `launch` | P3-20% | **yes** | DEL-106 > OPS-307 > DEL-101 > DEL-102 > DEL-103 |
| `launch` | P3+20% | **yes** | DEL-104 > PAY-203 > OPS-302 > DEL-106 > OPS-307 |
| `launch` | P4-20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P4+20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P5-20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P5+20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P6-20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | P6+20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | ALL-20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `launch` | ALL+20% | no | DEL-106 > OPS-307 > DEL-104 > PAY-203 > OPS-302 |
| `portfolio` | P1-20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P1+20% | **yes** | DEL-106 > OPS-307 > PAY-207 > OPS-306 > DEL-104 |
| `portfolio` | P2-20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P2+20% | **yes** | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-101 |
| `portfolio` | P3-20% | **yes** | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-101 |
| `portfolio` | P3+20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P4-20% | **yes** | DEL-106 > OPS-307 > PAY-207 > OPS-306 > DEL-104 |
| `portfolio` | P4+20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P5-20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P5+20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P6-20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | P6+20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | ALL-20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |
| `portfolio` | ALL+20% | no | PAY-207 > OPS-306 > DEL-106 > OPS-307 > DEL-104 |

**Result: REFUTED** — 11/42 perturbations flip top-5.

## Interpretation

This **refutes** the claim that the six weights are defensible under ±20% perturbation:
small weight changes reorder the top-5. The weights are therefore **not** presented as
calibrated or robust. No precision claim rests on them. This does **not** mean the grades
are wrong — it means the ranking is sensitive to the chosen weights, which is exactly why
real labels (B2) are required before calling any weight defensible.

The falsifiable claim F6 in `docs/METHOD.md` is withdrawn on this evidence; the runner
is the refuting command. Report truthfulness is gated by `node tools/weight-sensitivity.js --check`.
