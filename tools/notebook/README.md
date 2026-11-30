# Notebooks

An interactive page per exercise, made to practise on a phone. The PR stays
the graded path; the notebook is training.

- C exercises run in the browser with MiniC, a C99 interpreter that reports
  leaks and invalid accesses, like valgrind.
- C++ is practised with quizzes: read the code, pick the answer, read why.

## Write one

Put a `notebook.md` next to the exercise `README.md`. Fenced blocks:

| Block | Role |
|---|---|
| `c prelude` | declarations shared by every cell |
| `c exercise id=1a title="…"` | the starter shown to the reader |
| `c test for=1a` | checks with `check`, `check_int`, `check_str`, `alloc_count` |
| `md hint for=1a` | a hint, revealed on demand |
| `c solution for=1a` | the reference, revealed on demand |
| ````` ````quiz id=q1 ````` | a quiz, see below |

A quiz uses four backticks, so code fences can sit inside it:

`````markdown
````quiz id=q1
What does this print?
```cpp
int x = 1; int &r = x; r = 5; std::cout << x;
```
- [ ] `1`
- [x] `5`
---
`r` is another name for `x`.
````
`````

Exactly one choice is ticked; the text after `---` is the explanation.

## Two languages

Every notebook is in French and English; the **EN / FR** button switches.

- Front matter: `title`, `title_en`, `subtitle`, `subtitle_en`, and
  `locale: fr` for the default language.
- Prose: wrap each language in `:::fr` … `:::` and `:::en` … `:::`.
- Exercises: `title="…" title_en="…"`. Code, comments and test labels are in
  English, shared by both languages.
- Hints and quizzes: write the block twice, the second with `lang=en`, same
  `for=` or `id=`. Quiz versions must list the same choices in the same order.

## Build and check

```sh
node tools/notebook/verify.js            # solutions pass, starters fail
python3 tools/notebook/build.py <notebook.md> <out.html>
python3 tools/notebook/build.py          # every notebook, into _site/notebooks
```

Adapted from the notebook engine of the private *Game Programming Patterns*
translation; no text from the book is here.
