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
