---
name: moulinette
description: Run the moulinette (the automatic exercise checks) locally on one or more exercise folders. Use when asked to run the moulinette, check an exercise before pushing or marking a PR ready, or explain why the Moulinette CI is red.
---

# Moulinette

`scripts/moulinette.sh` runs the same checks as `.github/workflows/moulinette.yml`.

## Run

```sh
scripts/moulinette.sh                                  # folders changed since origin/main
scripts/moulinette.sh Training/learncpp/s1-references  # one or more folders
BASE=origin/ex/s1-foo scripts/moulinette.sh            # compare against another base
```

Run it from the repository root. The exit code is 0 when every check is OK.

It grades only `Training/` and `Common-Core/` folders; any other folder, such
as a `Projects/` exercise (its code lives in the project, whose CI checks it),
is skipped. The workflow has a `paths` filter, so a PR that touches only
`Projects/` or docs does not start it.

## What it checks, per folder

1. README `## Notes` is filled.
2. Style: norminette for 42 C projects (`Common-Core/`, except `cpp-modules`),
   clang-format for katas (`Training/`, `tests/` excluded).
3. clang-tidy, tier read from the README `Level:` stars (★ bugprone +
   analyzer, ★★ + cppcoreguidelines + modernize, ★★★ + performance +
   readability), warnings as errors; `-std=c++98` for `cpp-modules`.
4. Build with `-Wall -Wextra -Werror` and ASan/UBSan, then run: `make` and
   `make test` if a 42 project has a Makefile (a Makefile under `Training/` is
   the learner's trial tooling and is ignored), otherwise each source with a `main`,
   fed by `<name>.in` when present, 10 s timeout.
5. Unit tests `tests/*.test.cpp` (doctest), linked with the folder's sources
   that have no `main`, 30 s timeout.

## Tools

`c++` must accept `-std=c++23` (g++ 14 or clang 18+), plus clang-format,
clang-tidy and norminette (doctest is vendored in `third_party/`). On Debian or Ubuntu:

```sh
sudo apt install g++-14 clang-format clang-tidy pipx
pipx install norminette
```

If a tool is missing, say which one and which check was skipped; do not
report the exercise as OK.

## After a run

- Report each KO with the lines the script printed.
- Follow `AGENTS.md`: on an exercise branch, never fix the learner's code.
  Explain the failure at the level the correction attempt allows.
- To fix the moulinette itself, change `scripts/moulinette.sh` and the
  workflow together, then run the script on a passing and a failing folder.
