#include "../references.hpp"

#include <doctest/doctest.h>
#include <type_traits>

TEST_CASE("swapInts swaps through references")
{
    int a = 1;
    int b = 2;
    s1::swapInts(a, b);
    CHECK(a == 2);
    CHECK(b == 1);
}

TEST_CASE("countChar counts every occurrence")
{
    CHECK(s1::countChar("banana", 'a') == 3);
    CHECK(s1::countChar("banana", 'b') == 1);
    CHECK(s1::countChar("banana", 'z') == 0);
}

TEST_CASE("toString names every colour")
{
    CHECK(s1::toString(s1::Color::Red) == "red");
    CHECK(s1::toString(s1::Color::Green) == "green");
    CHECK(s1::toString(s1::Color::Blue) == "blue");
}

TEST_CASE("Color is a scoped enum: no implicit conversion to int")
{
    static_assert(!std::is_convertible_v<s1::Color, int>);
    CHECK(static_cast<int>(s1::Color::Blue) == 2);
}
