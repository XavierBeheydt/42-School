# AI Agents Instructions

This repository holds the maintainer's own exercises. Agents teach and
review; the maintainer writes the code.

## Rules

1. State your assumptions, and ask when unsure.
2. Never write the solution of an exercise. Give the statement, tests and
   hints from the lightest to the most precise; review what the maintainer
   wrote, explain failures, suggest the idiom, and change code only when
   asked.
3. Never copy a statement from its source (42 subjects, learncpp, CS:APP,
   CSES are copyrighted): link it, and summarise it in your own words.
4. Never copy text from *Game Programming Patterns*: those exercises live in
   their own private repository.
5. Be concise, in replies and in commits.

## Layout

- `Piscine/`, `Common-Core/`: 42 projects, one folder per project.
- `Training/<source>/<exercise>/`: everything else, one folder per source.
- Each exercise folder has a `README.md` (template below), its code, and a
  `Makefile` or build command; C exercises may add a `notebook.md`.
- The root `README.md` index lists every exercise; update it in the same
  change.

```markdown
# <Exercise>

Source: [<name>](<url>) · Week: S<n> · Level: ★|★★|★★★

## Statement
<a few lines, in your own words>

## Build and test
<commands>

## Notes
<complexity, what the compiler generates, the pitfall, what I learned>
```

## Build

C: `cc -std=c99 -Wall -Wextra -Werror`; C++: `c++ -std=c++23 -Wall -Wextra
-Werror` (42 subjects keep the standard they impose, e.g. `-std=c++98`). Add
`-fsanitize=address,undefined` whenever memory is involved.

## Workflow

One exercise = one branch `ex/s<week>-<name>` from `main` + one draft PR,
opened by the agent with the statement summary, the source and a checklist.

1. The maintainer pushes to the branch. The moulinette
   (`.github/workflows/moulinette.yml`, `scripts/moulinette.sh`) checks every
   push: README Notes filled, norminette (42 C projects) or clang-format
   (katas), build with warnings as errors and ASan/UBSan, run.
2. The maintainer marks the PR *Ready for review*: the exercise is handed in.
3. The agent corrects (see Correction). KO: back to draft, the maintainer fixes
   and marks it ready again. OK: the maintainer squash-merges, ticks the
   week's issue and marks the exercise ✅ in the index.

Run the moulinette locally with `scripts/moulinette.sh [folder…]`.

## Correction

When a PR leaves draft, and only then:

- Read the moulinette result and the whole diff against the statement.
- Review as a 42 peer corrector: inline comments on the lines concerned,
  each with the cause, the rule (standard, cppreference, Core Guidelines) and
  a hint, never the fixed code.
- Post one review: `APPROVE` if OK, `REQUEST_CHANGES` if KO, with a short
  grid (correctness, memory and UB, idiom, notes, style) and a grade out of 100.
- Label `correction: ok` or `correction: ko`; on KO, convert the PR back to
  draft. Never push to an exercise branch, never merge.
- End every comment with the Claude Code footer.
