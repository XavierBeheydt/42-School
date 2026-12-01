# std::formatter pour Error

[English](README.md) · **Français**

Source : [AetherEngine #68](https://github.com/AIperture-Labs/AetherEngine/issues/68), code dans [AetherEngine #71](https://github.com/AIperture-Labs/AetherEngine/pull/71) · Semaine : S1 · Niveau : ★★

## Énoncé

Une séance d'1 heure. Noté : étapes 1 à 3. Le code est dans AetherEngine,
sur la branche de la PR #71.

1. **Lire** (environ 25 min) :
   - [std::formatter](https://en.cppreference.com/w/cpp/utility/format/formatter)
   - [std::source_location](https://en.cppreference.com/w/cpp/utility/source_location)
   - [Fonctions constexpr](https://en.cppreference.com/w/cpp/language/constexpr)
   - [std::unreachable](https://en.cppreference.com/w/cpp/utility/unreachable)
2. **Coder** (environ 30 min) : remplir les deux `TODO-HUMAN` de
   `sources/core/include/aether/core/error.hpp` :
   - `errorCodeName(EErrorCode)` : le nom de chaque code, `constexpr`, avec un
     `switch` exhaustif ;
   - `std::formatter<Error>::format` : le texte
     `<code>: <message> (<nom du fichier>:<ligne>)`, où la largeur, le
     remplissage et l'alignement du format s'appliquent au texte entier.

   Les tests unitaires de `tests/core/error_format.test.cpp` disent ce qui est
   attendu.
3. **Notes** (environ 5 min) : ce que tu as appris, dans la section Notes du
   `README.md`.

## Compiler et tester

Dans AetherEngine, depuis la racine de sa worktree :

```sh
cmake --preset x64-debug-clang -DBUILD_TESTS=ON
cmake --build --preset x64-debug-clang
ctest --test-dir out/build/x64-debug-clang --output-on-failure -R "errorCodeName|an Error formats|format spec"
```

La CI d'AetherEngine vérifie chaque push de la PR #71.
