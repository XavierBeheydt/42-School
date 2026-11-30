#include "references.hpp"

namespace s1
{

void swapInts(int& a, int& b) noexcept
{
    int hold{a};
    a = b;
    b = hold;
}

std::size_t countChar(std::string_view text, char c) noexcept
{
    std::size_t nb_c{0};
    for (auto ch : text)
    {
        if (c == ch)
            ++nb_c;
    }

    return nb_c;
}

std::string_view toString(Color color) noexcept
{
    switch (color)
    {
        case Color::Red:
            return std::string_view("red");
        case Color::Green:
            return std::string_view("green");
        case Color::Blue:
            return std::string_view("blue");
    }
    return std::string_view("unknow");
}

}  // namespace s1

#ifdef SCRATCH_MAIN
#include <iostream>
int main(void)
{
    int x{9};
    int y{3};
    int& ref{x};
    int& ref2{ref};

    ++ref;
    ++x;
    // ref = y;
    x = y;
    ++y;

    std::cout << "x=" << x << " ref=" << ref << " ref2=" << ref2 << " y=" << y << std::endl;

    int a{1}, b{2};
    s1::swapInts(a, b);
    std::cout << a << b << std::endl;

    // Unscoped Enumerations
    // enum Color
    // {
    //     red,
    //     blue,
    // };
    //
    // enum Fruit
    // {
    //     banana,
    //     apple,
    // };
    //
    // Color color{blue};
    // Fruit fruit{apple};

    // Scoped Enumerations
    enum class Color
    {
        red,
        blue,
    };

    enum class Fruit
    {
        banana,
        apple,
    };

    Color color{Color::blue};
    Fruit fruit{Fruit::apple};

    if (color == fruit)
        std::cout << "color == fruit" << std::endl;
    else
        std::cout << "color != fruit" << std::endl;

    return 0;
}
#endif
