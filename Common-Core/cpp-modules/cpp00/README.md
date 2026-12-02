# CPP Module 00

**English** · [Français](README.fr.md)

Source: 42 subject *CPP Module 00* (on the 42 intranet, not copied here) · Week: S1 · Level: ★★

## Statement

One session of 1 hour. Graded: steps 1 to 4 (ex00 and ex01). Rules of the
module: `c++ -Wall -Wextra -Werror -std=c++98`, one `Makefile` per exercise
written by you, no `using namespace`, no C++11 or later, no external library.

1. **Read** (about 15 min):
   - [14.2 Introduction to classes](https://www.learncpp.com/cpp-tutorial/introduction-to-classes/)
   - [14.3 Member functions](https://www.learncpp.com/cpp-tutorial/member-functions/)
   - [14.5 Public and private members](https://www.learncpp.com/cpp-tutorial/public-and-private-members-and-access-specifiers/)
   - [std::setw](https://en.cppreference.com/w/cpp/io/manip/setw) and [std::getline](https://en.cppreference.com/w/cpp/string/basic_string/getline)
2. **ex00, `megaphone`** (about 10 min), in `ex00/` with its `Makefile`:
   prints all its arguments in upper case, glued together with no added
   space, then a newline. Without argument it prints
   `* LOUD AND UNBEARABLE FEEDBACK NOISE *`.
3. **ex01, `phonebook`** (about 30 min), in `ex01/` with its `Makefile`: two
   classes, `PhoneBook` (a fixed array of 8 `Contact`, no dynamic allocation)
   and `Contact`. The program reads commands on standard input:
   - `ADD`: asks for first name, last name, nickname, phone number and darkest
     secret, one per line; an empty field is refused. With 8 contacts, a new
     one replaces the oldest.
   - `SEARCH`: shows one row per contact, `index|first name|last name|nickname`,
     each column 10 characters wide, right-aligned; a longer text is cut to 9
     characters followed by `.`. Then it asks for an index (the first contact
     is `0`) and prints that contact's fields, one per line. A wrong index
     prints an error.
   - `EXIT`: quits. Any other line is ignored.
   - End of input (Ctrl-D) quits too, without looping.
4. **Notes** (about 5 min): what you learned, in the Notes section.

Optional, not graded: ex02 (*The Job Of Your Dreams*) of the subject, then
redo `megaphone` in C++23 and compare.

## Build and test

From the repository root: `scripts/moulinette.sh Common-Core/cpp-modules/cpp00`
(the same checks as the CI). It runs `make` and `make test` in this folder,
which build `ex00/` and `ex01/` with your Makefiles and run `tests/run.sh`.

## Notes

