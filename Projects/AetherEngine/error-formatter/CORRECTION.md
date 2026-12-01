# Correction

## Attempt 1 — 2026-12-01 — PR #16, code in AetherEngine #71 — ✅ OK, assisted — 81/100

| Criterion | Points |
|---|---|
| Correctness | 40 / 40 |
| Memory and UB | 15 / 20 |
| Idiom | 11 / 15 |
| Style | 15 / 15 |
| Notes | 0 / 10 |
| **Total** | **81 / 100** |

Lost points:

- **Memory and UB −5**: `errorCodeName()` runs off the end of a non-void
  function for a value outside the enumerators, which is undefined
  behaviour; `std::unreachable()` after the exhaustive `switch` states it,
  and the `switch` keeps no `default` so that `-Wswitch` still flags a new
  code.
- **Idiom −2**: `};` after the `switch` adds an empty statement; `}` is
  enough.
- **Idiom −2**: `std::string fmtMsg` is never modified: `const`, and a name
  without abbreviation (`text`).
- **Notes −10**: written by the agent, at the learner's request.

Assisted: the agent applied the fixes above at the learner's request
(AetherEngine commit `46ae0b4`) and wrote the notes. The CI failures met on
the way (pointer alignment of `dev`, `<ostream>` with the MS STL) came from
the branch and the tests, not from the learner's code, and cost nothing.
