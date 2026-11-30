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

One branch per change from `main` (`<type>/<short-description>`,
Conventional Commits), squash-merged through a PR. One issue per week of the
plan, with a checkbox per exercise. Commit only what the maintainer has
reviewed.
