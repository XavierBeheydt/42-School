# References, const, enum class

**English** · [Français](README.fr.md)

Source: [learncpp](https://www.learncpp.com/), chapters on references and scoped enumerations · Week: S1 · Level: ★

## Statement

Exploration: answer the chapter quizzes without a compiler, then check. Compare pointer and reference parameters, and `enum` and `enum class` in a `switch`, on Compiler Explorer at `-O0` and `-O2`; read a range-for and a capturing lambda in C++ Insights; 10 cppquiz questions, difficulty 1.

Code: implement `references.hpp` in `references.cpp`: swap two `int` through references, count a character in a `std::string_view`, and name each value of an `enum class` with an exhaustive `switch`. The unit tests in `tests/` say what is expected.

## Build and test

Run the [moulinette](../../../.agents/skills/moulinette/SKILL.md): `scripts/moulinette.sh Training/learncpp/s1-references`.
Snippets: `c++ -std=c++23 -Wall -Wextra -Werror file.cpp`.

## Notes

