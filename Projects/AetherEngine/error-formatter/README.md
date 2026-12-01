# std::formatter for Error

**English** · [Français](README.fr.md)

Source: [AetherEngine #68](https://github.com/AIperture-Labs/AetherEngine/issues/68), code in [AetherEngine #71](https://github.com/AIperture-Labs/AetherEngine/pull/71) · Week: S1 · Level: ★★

## Statement

One session of 1 hour. Graded: steps 1 to 3. The code is in AetherEngine,
on the branch of PR #71.

1. **Read** (about 25 min):
   - [std::formatter](https://en.cppreference.com/w/cpp/utility/format/formatter)
   - [std::source_location](https://en.cppreference.com/w/cpp/utility/source_location)
   - [constexpr functions](https://en.cppreference.com/w/cpp/language/constexpr)
   - [std::unreachable](https://en.cppreference.com/w/cpp/utility/unreachable)
2. **Code** (about 30 min): fill the two `TODO-HUMAN` of
   `sources/core/include/aether/core/error.hpp`:
   - `errorCodeName(EErrorCode)`: the name of each code, `constexpr`, with an
     exhaustive `switch`;
   - `std::formatter<Error>::format`: the text
     `<code>: <message> (<file name>:<line>)`, where the width, fill and
     alignment of the format spec apply to the whole text.

   The unit tests in `tests/core/error_format.test.cpp` say what is expected.
3. **Notes** (about 5 min): what you learned, in the Notes section.

## Build and test

In AetherEngine, from the root of its worktree:

```sh
cmake --preset x64-debug-clang -DBUILD_TESTS=ON
cmake --build --preset x64-debug-clang
ctest --test-dir out/build/x64-debug-clang --output-on-failure -R "errorCodeName|an Error formats|format spec"
```

The CI of AetherEngine checks every push of PR #71.

## Notes

*Written by Claude at the learner's request, from the review of PR #71.*

### std::formatter

- Specialise `std::formatter<T>` in `std`. Inheriting
  `std::formatter<std::string_view>` reuses its `parse()`, so the width, fill
  and alignment of the format spec work without writing a parser; `format()`
  builds the text, then hands it to the base `format()`.
- The text is built first, in a temporary `std::string`: the padding needs
  the length of the whole text.

### std::source_location

- `file_name()` gives the whole path. The file name is what follows the last
  `/` or `\`: `path.substr(path.find_last_of("/\\") + 1)`; with no separator,
  `npos + 1` wraps to 0 and the path stays whole.
- A parameter defaulted to `std::source_location::current()` captures the
  location of the caller, as `makeError()` does.

### constexpr and the exhaustive switch

- A `constexpr` function can be evaluated at compile time:
  `constexpr std::string_view kName = errorCodeName(EErrorCode::NotFound);`.
- A `switch` on an `enum class` with a `case` for every enumerator and no
  `default`: `-Wswitch` flags the enumerator added later without its `case`,
  and with warnings as errors the build fails.
- Running off the end of a non-void function is undefined behaviour, and no
  test can catch it. `std::unreachable()` after the `switch` states that the
  point is never reached: UBSan (`-fsanitize=unreachable`) reports it at run
  time, and in a constant expression it does not compile.

### Pitfalls met

- With the MS STL, doctest prints a `std::string_view` only once `<ostream>`
  is complete: `DOCTEST_CONFIG_USE_STD_HEADERS` makes doctest include it.
- The CI checks the PR merged into `dev`: a change of `.clang-format` there
  (the pointer alignment) failed a branch that had not merged `dev` yet.
