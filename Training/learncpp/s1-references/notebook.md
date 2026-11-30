---
title: Références, const et enum class
subtitle: Semaine 1, lundi · version téléphone
issue: s1-references
chapter: s1-references
lang: c
---

# Références, const et enum class

La version téléphone de l'exercice du lundi. Elle a deux parties :

- **En C**, des cellules à compléter, qui tournent dans ton navigateur avec les tests (**Ctrl+Entrée** ou le bouton *Tester*). L'interpréteur vérifie la mémoire comme valgrind.
- **En C++**, des questions « que fait ce code ? ». Aucun navigateur ne compile le C++, donc tu vérifieras sur [Compiler Explorer](https://godbolt.org/) une fois sur l'ordi.

Ta progression est gardée dans ce navigateur. Ce qui compte pour la note reste la PR de l'exercice.

## Partie 1 : ce que les références remplacent, en C

En C, pour qu'une fonction modifie une variable de l'appelant, il faut lui passer un pointeur. C'est exactement le travail qu'une référence C++ fait pour toi, sans `*` ni `&` à l'appel.

```c prelude
#include <stddef.h>

void    swap_ints(int *a, int *b);
size_t  count_char(const char *s, char c);

enum e_color { COLOR_RED, COLOR_GREEN, COLOR_BLUE };
const char  *color_name(enum e_color color);
```

```c exercise id=1a title="swap_ints, échanger deux entiers par pointeur"
void swap_ints(int *a, int *b)
{
    /* échange les valeurs pointées par a et b */
}
```

```c test for=1a
int main(void)
{
    int x = 1, y = 2;
    swap_ints(&x, &y);
    check_int(x, 2, "x vaut 2 après l'échange");
    check_int(y, 1, "y vaut 1 après l'échange");
    swap_ints(&x, &x);
    check_int(x, 2, "échanger x avec lui-même ne change rien");
    return 0;
}
```

```md hint for=1a
Il te faut une variable temporaire qui garde `*a` avant de l'écraser. En C++, la même fonction s'écrirait `void swap_ints(int &a, int &b)`, et l'appel serait `swap_ints(x, y)`.
```

```c solution for=1a
void swap_ints(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}
```

```c exercise id=1b title="count_char, compter sans rien modifier"
size_t count_char(const char *s, char c)
{
    /* nombre d'occurrences de c dans la chaîne s (s peut être NULL) */
    return 0;
}
```

```c test for=1b
int main(void)
{
    check_int(count_char("banana", 'a'), 3, "trois a dans banana");
    check_int(count_char("banana", 'z'), 0, "aucun z");
    check_int(count_char("", 'a'), 0, "chaîne vide");
    check_int(count_char(NULL, 'a'), 0, "NULL donne 0");
    return 0;
}
```

```md hint for=1b
Le `const char *s` promet que la fonction ne modifie pas la chaîne : essaie d'écrire `*s = 'x';`, et l'interpréteur refusera. C'est l'équivalent C du `const std::string &` des fonctions C++ qui lisent sans copier.
```

```c solution for=1b
size_t count_char(const char *s, char c)
{
    size_t n = 0;

    if (!s)
        return 0;
    while (*s)
        if (*s++ == c)
            n++;
    return n;
}
```

## Partie 2 : les enum du C, et pourquoi le C++ a inventé enum class

```c exercise id=1c title="color_name, un switch exhaustif"
const char *color_name(enum e_color color)
{
    /* "red", "green", "blue", ou "unknown" pour une valeur hors de l'enum */
    return "";
}
```

```c test for=1c
#include <string.h>

int main(void)
{
    check(strcmp(color_name(COLOR_RED), "red") == 0, "COLOR_RED");
    check(strcmp(color_name(COLOR_GREEN), "green") == 0, "COLOR_GREEN");
    check(strcmp(color_name(COLOR_BLUE), "blue") == 0, "COLOR_BLUE");
    check(strcmp(color_name((enum e_color)42), "unknown") == 0, "42 n'est pas une couleur");
    check(strcmp(color_name(1), "green") == 0, "en C, l'entier 1 passe pour une couleur");
    return 0;
}
```

```md hint for=1c
Un `switch` avec un `case` par valeur et un `return "unknown";` après. Regarde le dernier test : en C, `color_name(1)` compile sans broncher, parce qu'un `enum` n'est qu'un `int`. C'est ce trou qu'`enum class` bouche en C++.
```

```c solution for=1c
const char *color_name(enum e_color color)
{
    switch (color)
    {
        case COLOR_RED:
            return "red";
        case COLOR_GREEN:
            return "green";
        case COLOR_BLUE:
            return "blue";
    }
    return "unknown";
}
```

## Partie 3 : que fait ce code C++ ?

Réponds d'abord dans ta tête, puis touche une réponse pour voir l'explication.

````quiz id=q1
```cpp
int x = 1;
int &r = x;
r = 5;
std::cout << x;
```
- [ ] Affiche `1`
- [x] Affiche `5`
- [ ] Erreur de compilation
---
`r` est un autre nom pour `x` : écrire dans `r`, c'est écrire dans `x`. Une référence n'est pas une copie.
````

````quiz id=q2
Lequel de ces codes ne compile pas ?
- [x] `int &r;`
- [ ] `int x = 0; int &r = x;`
- [ ] `int *p;`
---
Une référence doit être liée à un objet dès sa déclaration, et pour toujours. Un pointeur peut rester non initialisé (et c'est justement un piège).
````

````quiz id=q3
```cpp
void f(int v) { v = 10; }
void g(int &v) { v = 10; }

int a = 1, b = 1;
f(a);
g(b);
std::cout << a << b;
```
- [ ] Affiche `1010`
- [x] Affiche `110`
- [ ] Affiche `11`
---
`f` reçoit une copie, donc `a` reste à 1. `g` reçoit une référence, donc `b` passe à 10. L'affichage colle `1` et `10`.
````

````quiz id=q4
```cpp
int a = 1, b = 2;
int &r = a;
r = b;
b = 3;
std::cout << a << r;
```
- [x] Affiche `22`
- [ ] Affiche `33`
- [ ] Affiche `23`
---
`r = b` ne fait pas pointer `r` vers `b` : on ne peut pas « rebrancher » une référence. Ça copie la valeur de `b` dans `a`. Ensuite, changer `b` ne touche plus ni `a` ni `r`.
````

````quiz id=q5
Laquelle de ces lignes compile ?
- [ ] `int &r = 41 + 1;`
- [x] `const int &r = 41 + 1;`
- [ ] Aucune des deux
---
Une référence non `const` ne peut pas se lier à une valeur temporaire. Une référence `const`, si : la durée de vie du temporaire est alors prolongée jusqu'à celle de la référence. C'est pour ça qu'on passe les gros objets en `const T &`.
````

````quiz id=q6
```cpp
enum class Color { Red, Green };
int i = Color::Green;
```
- [ ] `i` vaut 1
- [x] Erreur de compilation
- [ ] `i` vaut 0
---
`enum class` interdit la conversion implicite vers `int`. Il faut l'écrire : `static_cast<int>(Color::Green)`. Les énumérateurs sont aussi rangés dans leur portée (`Color::Green`), donc deux enum peuvent avoir un `Green` sans collision.
````

````quiz id=q7
```cpp
enum Color { Red, Green };
enum Fruit { Apple, Pear };
bool same = (Green == Pear);
```
- [ ] Erreur de compilation
- [x] Compile, avec un avertissement, et `same` vaut `true`
- [ ] Compile, et `same` vaut `false`
---
Les `enum` classiques se convertissent en entiers : `Green` et `Pear` valent tous les deux 1. Comparer deux types d'enum différents est déprécié depuis C++20, et les compilateurs le signalent. Avec `-Werror`, ce code ne passe donc pas la Moulinette. `enum class` rend cette erreur impossible.
````

````quiz id=q8
```cpp
struct Counter
{
    int n = 0;
    void inc() { ++n; }
    int get() const { return n; }
};

const Counter c;
c.inc();
```
- [x] Erreur de compilation à `c.inc()`
- [ ] `c.n` vaut 1
- [ ] Erreur de compilation à `const Counter c;`
---
Sur un objet `const`, on ne peut appeler que des méthodes marquées `const`, comme `get`. `inc` modifie l'objet, donc le compilateur refuse. La déclaration, elle, est valide, parce que `n` a une valeur par défaut.
````

````quiz id=q9
```cpp
std::vector<int> v{1, 2, 3};
for (auto x : v)
    x *= 2;
std::cout << v[0];
```
- [x] Affiche `1`
- [ ] Affiche `2`
- [ ] Erreur de compilation
---
`auto x` copie chaque élément : on double la copie, pas le vecteur. Pour modifier, il faut `auto &x`. Colle ce code dans [C++ Insights](https://cppinsights.io/) pour voir la boucle que génère le compilateur.
````
