# CPP Module 00

[English](README.md) · **Français**

Source : sujet 42 *CPP Module 00* (sur l'intranet 42, non recopié ici) · Semaine : S1 · Niveau : ★★

## Énoncé

Une séance d'1 heure. Noté : étapes 1 à 4 (ex00 et ex01). Règles du module :
`c++ -Wall -Wextra -Werror -std=c++98`, un `Makefile` par exercice écrit par
toi, pas de `using namespace`, rien de C++11 ou plus récent, aucune
bibliothèque externe.

1. **Lire** (environ 15 min) :
   - [14.2 Introduction to classes](https://www.learncpp.com/cpp-tutorial/introduction-to-classes/)
   - [14.3 Member functions](https://www.learncpp.com/cpp-tutorial/member-functions/)
   - [14.5 Public and private members](https://www.learncpp.com/cpp-tutorial/public-and-private-members-and-access-specifiers/)
   - [std::setw](https://en.cppreference.com/w/cpp/io/manip/setw) et [std::getline](https://en.cppreference.com/w/cpp/string/basic_string/getline)
2. **ex00, `megaphone`** (environ 10 min), dans `ex00/` avec son `Makefile` :
   affiche tous ses arguments en majuscules, collés sans espace ajouté, puis
   un retour à la ligne. Sans argument, il affiche
   `* LOUD AND UNBEARABLE FEEDBACK NOISE *`.
3. **ex01, `phonebook`** (environ 30 min), dans `ex01/` avec son `Makefile` :
   deux classes, `PhoneBook` (un tableau fixe de 8 `Contact`, sans allocation
   dynamique) et `Contact`. Le programme lit des commandes sur l'entrée
   standard :
   - `ADD` : demande prénom, nom, surnom, numéro de téléphone et plus sombre
     secret, un par ligne ; un champ vide est refusé. Avec 8 contacts, le
     nouveau remplace le plus ancien.
   - `SEARCH` : affiche une ligne par contact, `index|prénom|nom|surnom`,
     chaque colonne sur 10 caractères, alignée à droite ; un texte plus long
     est coupé à 9 caractères suivis de `.`. Puis il demande un index (le
     premier contact est `0`) et affiche les champs de ce contact, un par
     ligne. Un index invalide affiche une erreur.
   - `EXIT` : quitte. Toute autre ligne est ignorée.
   - La fin de l'entrée (Ctrl-D) quitte aussi, sans boucler.
4. **Notes** (environ 5 min) : ce que tu as appris, dans la section Notes du
   `README.md`.

Optionnel, non noté : l'ex02 (*The Job Of Your Dreams*) du sujet, puis refaire
`megaphone` en C++23 pour comparer.

## Compiler et tester

Depuis la racine du dépôt : `scripts/moulinette.sh Common-Core/cpp-modules/cpp00`
(les mêmes vérifications que la CI). Il lance `make` et `make test` dans ce
dossier, qui compilent `ex00/` et `ex01/` avec tes Makefiles et lancent
`tests/run.sh`.
