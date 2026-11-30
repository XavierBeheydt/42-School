#include "references.hpp"

void swapInts(int &a, int &b)
{
    a ^= b;
    b ^= a;
    a ^= b;
}

std::size_t countChar(std::string_view text, char c)
{
    (void)text;
    (void)c;
    return 0;
}
