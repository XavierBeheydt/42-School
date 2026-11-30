# Références, const, enum class

[English](README.md) · **Français**

Source : [learncpp](https://www.learncpp.com/), chapitres sur les références et les énumérations à portée · Semaine : S1 · Niveau : ★

## Énoncé

1. **Lire** ces leçons de learncpp :
   - [12.3 Lvalue references](https://www.learncpp.com/cpp-tutorial/lvalue-references/)
   - [12.5 Pass by lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-lvalue-reference/)
   - [12.6 Pass by const lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-const-lvalue-reference/)
   - [13.2 Unscoped enumerations](https://www.learncpp.com/cpp-tutorial/unscoped-enumerations/)
   - [13.6 Scoped enumerations](https://www.learncpp.com/cpp-tutorial/scoped-enumerations-enum-classes/)
2. **Quiz** : réponds aux questions de ces pages d'abord sur papier, puis
   vérifie avec un compilateur :
   - [12.x Chapter 12 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-12-summary-and-quiz/)
   - [13.x Chapter 13 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-13-summary-and-quiz/)
3. **Code** : implémente `references.hpp` dans `references.cpp` :
   - échanger deux `int` par références ;
   - compter un caractère dans un `std::string_view` ;
   - nommer chaque valeur d'un `enum class` avec un `switch` exhaustif.

   Les tests unitaires de `tests/` disent ce qui est attendu.
4. **Regarder sous le capot** : compare un paramètre pointeur et un paramètre
   référence en `-O0` et `-O2`, et note ce que tu vois dans les Notes.
   - [Compiler Explorer](https://godbolt.org/)

Sur téléphone, le notebook de ce dossier entraîne les mêmes notions.

## Compiler et tester

Depuis la racine du repo : `scripts/moulinette.sh Training/learncpp/s1-references` (les mêmes vérifications que la CI).
Extraits : `c++ -std=c++23 -Wall -Wextra -Werror fichier.cpp`.

## Notes

Dans le [README anglais](README.md#notes), dans la langue de ton choix.
