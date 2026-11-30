# References, const, enum class

**English** · [Français](README.fr.md)

Source: [learncpp](https://www.learncpp.com/), chapters on references and scoped enumerations · Week: S1 · Level: ★

## Statement

One session of 1 hour. Graded: steps 1 to 3.

1. **Read** (about 25 min):
   - [12.3 Lvalue references](https://www.learncpp.com/cpp-tutorial/lvalue-references/)
   - [12.5 Pass by lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-lvalue-reference/)
   - [13.6 Scoped enumerations](https://www.learncpp.com/cpp-tutorial/scoped-enumerations-enum-classes/)
2. **Code** (about 30 min): implement `references.hpp` in `references.cpp`:
   - swap two `int` through references;
   - count a character in a `std::string_view`;
   - name each value of an `enum class` with an exhaustive `switch`.

   The unit tests in `tests/` say what is expected.
3. **Notes** (about 5 min): what you learned, in the Notes section.

Optional, not graded, when you have time:

- the quizzes of the phone notebook of this folder;
- the end-of-chapter quizzes:
  - [12.x Chapter 12 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-12-summary-and-quiz/)
  - [13.x Chapter 13 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-13-summary-and-quiz/)
- on [Compiler Explorer](https://godbolt.org/), a pointer parameter against a
  reference parameter at `-O0` and `-O2`.

## Build and test

From the repository root: `scripts/moulinette.sh Training/learncpp/s1-references` (the same checks as the CI).
Snippets: `c++ -std=c++23 -Wall -Wextra -Werror file.cpp`.
A trial `main` in `references.cpp` goes under `#ifdef SCRATCH_MAIN` … `#endif`; build it with `c++ -std=c++23 -Wall -Wextra -Werror -DSCRATCH_MAIN references.cpp`. The moulinette ignores it.

## Notes

### Value categories

Every expression has a type and a **value category**. Two matter here:

- **lvalue**: evaluates to an identifiable object (it has an address, it lives
  after the expression). A variable name is an lvalue.
  - modifiable: `int x{ 5 };`, then `x`
  - non-modifiable: `const int z{ 5 };` or `constexpr int a{ 5 };`, then `z`, `a`
- **rvalue**: evaluates to a value, not to an object you can name.
  - literals: `5`
  - a function returning by value: `return5()`
  - a cast result: `static_cast<int>(d)`
  - arithmetic: `x + 1`

```cpp
int return5() { return 5; }

int x{ 5 };                   // 5 is an rvalue
const double d{ x };          // x is an lvalue
int y{ return5() };           // return5() is an rvalue
int z{ static_cast<int>(d) }; // the cast is an rvalue
```

Before C++11 there were only these two. C++11 added `glvalue`, `prvalue`
and `xvalue`, needed for move semantics (week 2).

### References

- A **reference** is an alias for an existing object, the **referent**.
  Attaching it is **reference binding**; it can never be rebound later.
- In `int&`, `int&` is the **reference type** and `int` the **referenced type**.
- A reference must be initialised, and there is no null reference.
- A **non-const lvalue reference** (`int&`) binds only to a modifiable lvalue
  of the same type: not to a `const` object, not to an rvalue (`int& r{ 5 };`
  does not compile), not to a `double`.
- A **const lvalue reference** (`const int&`) binds to anything: modifiable or
  const lvalues, rvalues, other types. For an rvalue or a conversion, a
  temporary is created and its lifetime is extended to the reference's.

### Pass by reference

- Pass by value copies the argument. For a large object (`std::string`,
  `std::vector`) that copy costs.
- `T&`: no copy, and the function can modify the caller's object.
- `const T&`: no copy, read only. The default for expensive types.
- Cheap types (`int`, `double`, pointers, enums) stay by value.
- For read-only text, `std::string_view` by value is usually better than
  `const std::string&`.

### Scoped enumerations (`enum class`)

- `enum` is **unscoped**: enumerators leak into the enclosing scope and convert
  implicitly to `int`, so two unrelated enums can be compared without error.
- `enum class` is **scoped**: write `Color::red`, no implicit conversion to
  `int`, comparing with another enum type does not compile.
- `enum struct` is the same thing; `enum class` is the usual spelling.
- `class` here has nothing to do with classes: like `static`, the keyword
  means different things in different contexts.

Getting the integer back:

```cpp
#include <iostream>
#include <utility> // std::to_underlying (C++23)

enum class Color { red, blue };

int main()
{
    Color color{ Color::blue };
    // std::cout << color;                  // does not compile
    std::cout << static_cast<int>(color) << '\n';   // 1
    std::cout << std::to_underlying(color) << '\n'; // 1, preferred in C++23
}
```

When the conversion is frequent (enumerators as array indices), a unary
`operator+` that returns `std::to_underlying(e)` shortens it to `+Color::blue`.
It is a known trick, not a standard facility: use it sparingly.
