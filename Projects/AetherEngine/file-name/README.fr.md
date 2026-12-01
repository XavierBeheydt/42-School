# Une seule fonction fileName pour la source location

[English](README.md) · **Français**

Source : [AetherEngine #76](https://github.com/AIperture-Labs/AetherEngine/issues/76), code dans [AetherEngine #77](https://github.com/AIperture-Labs/AetherEngine/pull/77) · Semaine : S1 · Niveau : ★★

## Énoncé

Une séance d'1 heure. Noté : étapes 1 à 4. Le code est dans AetherEngine,
sur la branche de la PR #77. Un refactor : le comportement ne doit pas
changer, et les tests existants le prouvent.

1. **Lire** (environ 25 min) :
   - [std::basic_string_view::find_last_of](https://en.cppreference.com/w/cpp/string/basic_string_view/find_last_of)
   - [std::basic_string_view::substr](https://en.cppreference.com/w/cpp/string/basic_string_view/substr)
   - [Spécificateur constexpr](https://en.cppreference.com/w/cpp/language/constexpr) (une fonction `constexpr` est implicitement `inline`)
   - [Spécificateur inline](https://en.cppreference.com/w/cpp/language/inline) (pourquoi une définition dans un header ne viole pas la one-definition rule)
   - [Refactoring, la définition](https://refactoring.com/)
2. **Lancer les tests avant de toucher quoi que ce soit** (compris dans les
   30 min de l'étape 3) : les tests du logger et du formateur d'`Error`
   passent, les 4 tests de `fileName` échouent.
3. **Coder** (environ 30 min) : remplir les trois `TODO-HUMAN` :
   - `sources/core/include/aether/core/path.hpp` : `fileName(std::string_view)`,
     `constexpr` et `noexcept` ;
   - `sources/core/src/logger.cpp`, `formatRecord()` : l'utiliser ;
   - `sources/core/include/aether/core/error.hpp`,
     `std::formatter<Error>::format()` : l'utiliser.

   Les tests unitaires de `tests/core/path.test.cpp` disent ce qui est
   attendu ; ceux du logger et du formateur doivent passer sans changement.
4. **Notes** (environ 5 min) : ce que tu as appris, dans la section Notes du
   `README.md`.

Optionnel, non noté :

- Pourquoi `fileName` prend-elle un `std::string_view` et pas un
  `std::source_location` ? (Indice : essaie de construire une
  `source_location` avec le nom de fichier `C:\a\b.cpp`.)
- Sur [Compiler Explorer](https://godbolt.org/), vérifier que
  `constexpr auto kFile = fileName("a/b.cpp");` ne laisse aucun appel dans
  l'assembleur.

## Compiler et tester

Dans AetherEngine, depuis la racine de la worktree `.worktrees/refactor/core-file-name` :

```sh
git submodule update --init
cmake --preset x64-debug-clang -DBUILD_TESTS=ON
cmake --build --preset x64-debug-clang
ctest --test-dir out/build/x64-debug-clang --output-on-failure -R fileName
ctest --test-dir out/build/x64-debug-clang --output-on-failure
```

La CI d'AetherEngine vérifie chaque push de la PR #77.
