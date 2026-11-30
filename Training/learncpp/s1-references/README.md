# References, const, enum class

**English** · [Français](README.fr.md)

Source: [learncpp](https://www.learncpp.com/), chapters on references and scoped enumerations · Week: S1 · Level: ★

## Statement

1. **Read** these learncpp lessons:
   - [12.3 Lvalue references](https://www.learncpp.com/cpp-tutorial/lvalue-references/)
   - [12.5 Pass by lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-lvalue-reference/)
   - [12.6 Pass by const lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-const-lvalue-reference/)
   - [13.2 Unscoped enumerations](https://www.learncpp.com/cpp-tutorial/unscoped-enumerations/)
   - [13.6 Scoped enumerations](https://www.learncpp.com/cpp-tutorial/scoped-enumerations-enum-classes/)
2. **Quiz**: answer the questions of these pages on paper first, then check
   with a compiler:
   - [12.x Chapter 12 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-12-summary-and-quiz/)
   - [13.x Chapter 13 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-13-summary-and-quiz/)
3. **Code**: implement `references.hpp` in `references.cpp`:
   - swap two `int` through references;
   - count a character in a `std::string_view`;
   - name each value of an `enum class` with an exhaustive `switch`.

   The unit tests in `tests/` say what is expected.
4. **Look under the hood**: compare a pointer parameter and a reference
   parameter at `-O0` and `-O2`, and write what you see in the Notes.
   - [Compiler Explorer](https://godbolt.org/)

On the phone, the notebook of this folder trains the same ideas.

## Build and test

From the repository root: `scripts/moulinette.sh Training/learncpp/s1-references` (the same checks as the CI).
Snippets: `c++ -std=c++23 -Wall -Wextra -Werror file.cpp`.

## Notes

