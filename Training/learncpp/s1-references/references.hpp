// Interface to implement in references.cpp (written by the learner).
#pragma once

#include <cstddef>
#include <string_view>

namespace s1
{

// Swaps the two values, through references.
void swapInts(int &a, int &b) noexcept;

// Counts the occurrences of c in text, without copying it.
std::size_t countChar(std::string_view text, char c) noexcept;

enum class Color
{
    Red,
    Green,
    Blue,
};

// "red", "green" or "blue"; "unknown" for any other value.
std::string_view toString(Color color) noexcept;

}  // namespace s1
