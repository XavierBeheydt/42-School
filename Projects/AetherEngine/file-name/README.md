# One fileName function for the source location

**English** · [Français](README.fr.md)

Source: [AetherEngine #76](https://github.com/AIperture-Labs/AetherEngine/issues/76), code in [AetherEngine #77](https://github.com/AIperture-Labs/AetherEngine/pull/77) · Week: S1 · Level: ★★

## Statement

One session of 1 hour. Graded: steps 1 to 4. The code is in AetherEngine,
on the branch of PR #77. A refactor: the behaviour must not change, and the
existing tests prove it.

1. **Read** (about 25 min):
   - [std::basic_string_view::find_last_of](https://en.cppreference.com/w/cpp/string/basic_string_view/find_last_of)
   - [std::basic_string_view::substr](https://en.cppreference.com/w/cpp/string/basic_string_view/substr)
   - [constexpr specifier](https://en.cppreference.com/w/cpp/language/constexpr) (a `constexpr` function is implicitly `inline`)
   - [inline specifier](https://en.cppreference.com/w/cpp/language/inline) (why a definition in a header does not break the one-definition rule)
   - [Refactoring, the definition](https://refactoring.com/)
2. **Run the tests before touching anything** (part of step 3's 30 min):
   the logger and `Error` formatter tests pass, the 4 `fileName` tests fail.
3. **Code** (about 30 min): fill the three `TODO-HUMAN`:
   - `sources/core/include/aether/core/path.hpp`: `fileName(std::string_view)`,
     `constexpr` and `noexcept`;
   - `sources/core/src/logger.cpp`, `formatRecord()`: use it;
   - `sources/core/include/aether/core/error.hpp`,
     `std::formatter<Error>::format()`: use it.

   The unit tests in `tests/core/path.test.cpp` say what is expected; the
   logger and formatter tests must pass unchanged.
4. **Notes** (about 5 min): what you learned, in the Notes section.

Optional, not graded:

- Why does `fileName` take a `std::string_view` and not a
  `std::source_location`? (Hint: try to build a `source_location` with the
  file name `C:\a\b.cpp`.)
- On [Compiler Explorer](https://godbolt.org/), check that
  `constexpr auto kFile = fileName("a/b.cpp");` leaves no call in the
  assembly.

## Build and test

In AetherEngine, from the root of the worktree `.worktrees/refactor/core-file-name`:

```sh
git submodule update --init
cmake --preset x64-debug-clang -DBUILD_TESTS=ON
cmake --build --preset x64-debug-clang
ctest --test-dir out/build/x64-debug-clang --output-on-failure -R fileName
ctest --test-dir out/build/x64-debug-clang --output-on-failure
```

The CI of AetherEngine checks every push of PR #77.

## Notes

