# AI Agents Instructions

This repository holds the learner's own exercises. Agents teach and
review; the learner writes the code.

## Rules

1. State your assumptions, and ask when unsure.
2. The learner writes the solution code; agents never do. Agents write the
   statement summary, the tests and the hints, and give a corrected version
   only from the third correction attempt (see Correction). Never edit
   the learner's code unless asked. A notebook may hold a solution, hidden
   behind a button, since it is practice and is not graded.
3. Never copy a statement from its source (42 subjects, learncpp, CS:APP,
   CSES are copyrighted): link it, and summarise it in your own words.
4. Never copy text from *Game Programming Patterns*: those exercises live in
   their own private repository.
5. Be concise, in replies and in commits.
6. Never install anything, nor try to (packages, tools, extensions). The
   learner installs: give the command to run and stop there.

## Layout

- `Piscine/`, `Common-Core/`: 42 projects, one folder per project.
- `Training/<source>/<exercise>/`: everything else, one folder per source.
- `Projects/<project>/<exercise>/`: exercises written in one of the
  learner's projects; the code stays in the project (see Project exercises).
- Each exercise folder has a `README.md` in English (template below), its
  French translation `README.fr.md`, its code, and its build command; it may add a `notebook.md`. In `Training/`,
  a `Makefile` is the learner's own trial tooling: the moulinette ignores it.
- Exercises are in French and English: both READMEs carry the same statement,
  each links to the other on its second line. The Notes live only in
  `README.md` (the moulinette reads them there), in either language. A
  notebook holds both languages and switches between them (see
  `tools/notebook/README.md`).
- A trial `main` in a graded file goes under `#ifdef SCRATCH_MAIN` … `#endif`.
  The moulinette never defines `SCRATCH_MAIN`, so it ignores that main; clangd
  defines it (`compile_flags.txt`, `.clangd`) so the editor does not grey it out.
- The statement is a short numbered list of steps the learner can follow
  alone: link the exact pages to read or the exact questions to do, never a
  vague "the chapter quizzes". Put the links in a sub-list, one per line,
  so the README reads well in a terminal editor.
- An exercise fits in one session of 1 hour: about 25 min of reading, 30 min
  of code, 5 min of notes, with the time of each step in the statement. Only
  that is graded; extra reading, chapter quizzes and Compiler Explorer go in an
  "Optional, not graded" list, and practice quizzes go in the notebook.
- Learner-facing text (READMEs, statements, PR descriptions) gives plain
  commands, such as `scripts/moulinette.sh <folder>`; skills are for agents,
  never link one there.
- The root `README.md` index lists every exercise; update it in the same
  change.

```markdown
# <Exercise>

**English** · [Français](README.fr.md)

Source: [<name>](<url>) · Week: S<n> · Level: ★|★★|★★★

## Statement
1. <step, in your own words>
   - [<exact page>](<url>)
2. <…>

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
opened by the agent with the statement summary, the source and a checklist,
assigned to the learner, and labelled `exercise` (or `retry`), `week: S<n>`,
`level: ★|★★|★★★` and `source: <name>` (create the label if it is missing).

1. The learner pushes to the branch. The moulinette
   (`.github/workflows/moulinette.yml`, `scripts/moulinette.sh`) checks every
   push: README Notes filled, norminette (42 C projects) or clang-format
   (katas), clang-tidy, build with warnings as errors and ASan/UBSan, run,
   unit tests.
2. The learner marks the PR *Ready for review*: the exercise is handed in.
3. The agent corrects (see Correction). KO: back to draft, the learner fixes
   and marks it ready again. OK: the learner squash-merges, ticks the
   week's issue and marks the exercise ✅ in the index.

Run the moulinette locally with the [moulinette](.agents/skills/moulinette/SKILL.md)
skill.

## Tests and lint, by level

The level in the README (`Level: ★|★★|★★★`) sets how strict the moulinette is.

| Level | clang-tidy (warnings as errors) | Unit tests written by the agent in `tests/*.test.cpp` (doctest) |
| --- | --- | --- |
| ★ | bugprone, clang-analyzer | The nominal cases of the statement |
| ★★ | + cppcoreguidelines, modernize | + edge cases (empty, one element, limits, invalid input) |
| ★★★ | + performance, readability | + stress and complexity (large inputs under a timeout), no leak under ASan |

The agent writes the tests in the draft PR before the learner codes, never
the implementation. Tests link with the exercise's sources that have no
`main`. 42 C projects keep norminette and their own tests.

## Correction

When a PR leaves draft, and only then. Read the moulinette result and the
whole diff against the statement. The answer depends on the attempt, counted
from the agent's previous `REQUEST_CHANGES` reviews on the PR:

1. **First attempt**: say only whether it works. KO: the failing criteria of
   the grid, no location, no hint.
2. **Second attempt**: hints. Inline comments on the lines concerned, each
   with the cause and the rule (standard, cppreference, Core Guidelines),
   never the fixed code.
3. **Third attempt and after**: the full correction. Explain each problem,
   show the corrected code in the comments (suggestion blocks), and why it
   is right. The learner still applies it.

Every attempt: one review, `APPROVE` if OK or `REQUEST_CHANGES` if KO, with
the grid (correctness, memory and UB, idiom, notes, style), a grade out of
100 and the attempt number. Label `correction: ok` or `correction: ko`; on
KO, convert the PR back to draft. A PR that reaches OK at the third attempt
or later is OK **assisted**: say so in the review. Never push the learner's
code, never merge. End every comment with the Claude Code footer.

The grade is always explained. Points per criterion: correctness 40, memory
and UB 20, idiom 15, style 15, notes 10. Every lost point is listed with its
criterion and its cost; on a first-attempt KO, give only the criterion and the
cost, not the location. The agent writes the same grid and breakdown in
`CORRECTION.md` in the exercise folder, one section per attempt (date, PR,
verdict, grade, table, lost points), and pushes it to the exercise branch:
the only file it may push there. The squash-merge keeps it in the repository
as a quick record.

## Retry

An exercise can be redone later to get a clean grade, typically an assisted
one, a few days after (at the Saturday review or the next week):

- New branch `ex/s<week>-<name>-r<n>` from `main` and a new draft PR, titled
  `retry <n>:`; the attempt count restarts at 1.
- The learner starts from an empty folder: the branch removes the previous
  code (git history keeps it), the README Notes stay and are completed.
- The index keeps the best clean grade; the retry PR links the previous one.

## Project exercises

An exercise can be a feature of one of the learner's projects, such as
AetherEngine: the learner writes it in the project, and this repository
keeps its statement, notes and correction. The rest of this page applies,
with these differences:

- The project tracks it as an issue labelled `owner: human`; the code lives
  on the project's branch and draft PR for that issue, and follows the
  project's own `AGENTS.md`.
- Preparing: in the project, the agent writes the public signature and the
  tests, and leaves a `TODO-HUMAN: <instruction>` where the implementation
  goes, with the smallest body that compiles, so that the tests build and
  fail. The agent never fills a `TODO-HUMAN`.
- Here, `Projects/<project>/<exercise>/` holds the READMEs, which link the
  project's issue and PR, and `CORRECTION.md`; no code. Its branch and draft
  PR are labelled `source: <project>`.
- Checks: the project's CI replaces the moulinette. The moulinette
  workflow does not start on a PR that touches only `Projects/` or docs,
  and `scripts/moulinette.sh` skips any folder outside `Training/` and
  `Common-Core/`.
- Correction: the same attempts, grid and grade, on the diff of the
  project's PR. The review with the verdict goes on this repository's PR;
  the hints and the corrected code are comments on the lines of the
  project's PR.
- Done: the learner merges the project's PR, then squash-merges this one.

## Skills

Procedures live in `.agents/skills/<name>/SKILL.md`; use the matching one
instead of improvising the command:

- [moulinette](.agents/skills/moulinette/SKILL.md): run the exercise checks
  locally, on given folders or on what changed.
