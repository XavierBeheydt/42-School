# Références, const, enum class

[English](README.md) · **Français**

Source : [learncpp](https://www.learncpp.com/), chapitres sur les références et les énumérations à portée · Semaine : S1 · Niveau : ★

## Énoncé

Une séance d'1 heure. Noté : étapes 1 à 3.

1. **Lire** (environ 25 min) :
   - [12.3 Lvalue references](https://www.learncpp.com/cpp-tutorial/lvalue-references/)
   - [12.5 Pass by lvalue reference](https://www.learncpp.com/cpp-tutorial/pass-by-lvalue-reference/)
   - [13.6 Scoped enumerations](https://www.learncpp.com/cpp-tutorial/scoped-enumerations-enum-classes/)
2. **Coder** (environ 30 min) : implémente `references.hpp` dans `references.cpp` :
   - échanger deux `int` par références ;
   - compter un caractère dans un `std::string_view` ;
   - nommer chaque valeur d'un `enum class` avec un `switch` exhaustif.

   Les tests unitaires de `tests/` disent ce qui est attendu.
3. **Notes** (environ 5 min) : ce que tu as appris, dans la section Notes.

En option, non noté, quand tu as le temps :

- les quiz du notebook téléphone de ce dossier ;
- les quiz de fin de chapitre :
  - [12.x Chapter 12 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-12-summary-and-quiz/)
  - [13.x Chapter 13 summary and quiz](https://www.learncpp.com/cpp-tutorial/chapter-13-summary-and-quiz/)
- sur [Compiler Explorer](https://godbolt.org/), un paramètre pointeur contre un
  paramètre référence, en `-O0` et `-O2`.

## Compiler et tester

Depuis la racine du repo : `scripts/moulinette.sh Training/learncpp/s1-references` (les mêmes vérifications que la CI).
Extraits : `c++ -std=c++23 -Wall -Wextra -Werror fichier.cpp`.
Un `main` d'essai dans `references.cpp` se met sous `#ifdef SCRATCH_MAIN` … `#endif` ; compile-le avec `c++ -std=c++23 -Wall -Wextra -Werror -DSCRATCH_MAIN references.cpp`. La moulinette l'ignore.

## Notes

Dans le [README anglais](README.md#notes), dans la langue de ton choix.
