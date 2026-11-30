# Correction

## Attempt 1 — 2026-11-30 — PR #8 — ✅ OK — 92/100

| Criterion | Points |
|---|---|
| Correctness | 40 / 40 |
| Memory and UB | 20 / 20 |
| Idiom | 10 / 15 |
| Style | 12 / 15 |
| Notes | 10 / 10 |
| **Total** | **92 / 100** |

Lost points:

- **Idiom −3**: `return std::string_view("red");` — the return type already
  converts; `return "red";` is enough.
- **Idiom −2**: `std::endl` flushes the stream on every line; `'\n'` is enough.
- **Style −2**: typo `"unknow"` in the fallback return after the exhaustive
  `switch` (the fallback itself is right: it silences `-Wreturn-type`).
- **Style −1**: `int main(void)` is a C habit; in C++ write `int main()`.

The last two points of idiom and style are in the scratch main: habits to
take, not graded logic. Notes were cleaned up by the agent at the learner's
request, from the learner's own draft.
