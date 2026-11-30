---
title: Références, const et enum class
title_en: References, const and enum class
subtitle: Semaine 1, lundi · version téléphone
subtitle_en: Week 1, Monday · phone version
locale: fr
issue: s1-references
chapter: s1-references
lang: c
---

:::fr
La version téléphone de l'exercice du lundi. Elle a deux parties :

- **En C**, des cellules à compléter, qui tournent dans ton navigateur avec les tests (**Ctrl+Entrée** ou le bouton *Tester*). L'interpréteur vérifie la mémoire comme valgrind.
- **En C++**, des questions « que fait ce code ? ». Aucun navigateur ne compile le C++, donc tu vérifieras sur [Compiler Explorer](https://godbolt.org/) une fois sur l'ordi.

Ta progression est gardée dans ce navigateur. Ce qui compte pour la note reste la PR de l'exercice. Le bouton **EN** en haut passe le notebook en anglais.

## Partie 1 : ce que les références remplacent, en C

En C, pour qu'une fonction modifie une variable de l'appelant, il faut lui passer un pointeur. C'est exactement le travail qu'une référence C++ fait pour toi, sans `*` ni `&` à l'appel.
:::

:::en
The phone version of Monday's exercise. It has two parts:

- **In C**, cells to complete, which run in your browser with their tests (**Ctrl+Enter** or the *Test* button). The interpreter checks memory like valgrind.
- **In C++**, "what does this code do?" questions. No browser compiles C++, so check them on [Compiler Explorer](https://godbolt.org/) once at the computer.

Your progress is kept in this browser. What counts for the grade is still the exercise PR. The **FR** button at the top switches the notebook to French.

## Part 1: what references replace, in C

In C, for a function to change a variable of its caller, you pass it a pointer. That is exactly the job a C++ reference does for you, with no `*` or `&` at the call.
:::

```c prelude
#include <stddef.h>

void    swap_ints(int *a, int *b);
size_t  count_char(const char *s, char c);

enum e_color { COLOR_RED, COLOR_GREEN, COLOR_BLUE };
const char  *color_name(enum e_color color);
```

```c exercise id=1a title="swap_ints, échanger deux entiers par pointeur" title_en="swap_ints, swap two integers through pointers"
void swap_ints(int *a, int *b)
{
    /* swap the values a and b point to */
}
```

```c test for=1a
int main(void)
{
    int x = 1, y = 2;
    swap_ints(&x, &y);
    check_int(x, 2, "x == 2 after swap");
    check_int(y, 1, "y == 1 after swap");
    swap_ints(&x, &x);
    check_int(x, 2, "swap(&x, &x): x == 2");
    return 0;
}
```

```md hint for=1a
Il te faut une variable temporaire qui garde `*a` avant de l'écraser. En C++, la même fonction s'écrirait `void swap_ints(int &a, int &b)`, et l'appel serait `swap_ints(x, y)`.
```

```md hint for=1a lang=en
You need a temporary variable that keeps `*a` before overwriting it. In C++, the same function would be `void swap_ints(int &a, int &b)`, called as `swap_ints(x, y)`.
```

```c solution for=1a
void swap_ints(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}
```

```c exercise id=1b title="count_char, compter sans rien modifier" title_en="count_char, count without changing anything"
size_t count_char(const char *s, char c)
{
    /* number of occurrences of c in s (s may be NULL) */
    return 0;
}
```

```c test for=1b
int main(void)
{
    check_int(count_char("banana", 'a'), 3, "banana: 3 x a");
    check_int(count_char("banana", 'z'), 0, "banana: 0 x z");
    check_int(count_char("", 'a'), 0, "\"\": 0");
    check_int(count_char(NULL, 'a'), 0, "NULL: 0");
    return 0;
}
```

```md hint for=1b
Le `const char *s` promet que la fonction ne modifie pas la chaîne : essaie d'écrire `*s = 'x';`, et l'interpréteur refusera. C'est l'équivalent C du `const std::string &` des fonctions C++ qui lisent sans copier.
```

```md hint for=1b lang=en
`const char *s` promises the function does not change the string: try writing `*s = 'x';` and the interpreter refuses. It is the C counterpart of the `const std::string &` of C++ functions that read without copying.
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

:::fr
## Partie 2 : les enum du C, et pourquoi le C++ a inventé enum class
:::

:::en
## Part 2: C enums, and why C++ invented enum class
:::

```c exercise id=1c title="color_name, un switch exhaustif" title_en="color_name, an exhaustive switch"
const char *color_name(enum e_color color)
{
    /* "red", "green", "blue", or "unknown" for a value outside the enum */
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
    check(strcmp(color_name((enum e_color)42), "unknown") == 0, "42: unknown");
    check(strcmp(color_name(1), "green") == 0, "color_name(1): green (C accepts an int)");
    return 0;
}
```

```md hint for=1c
Un `switch` avec un `case` par valeur et un `return "unknown";` après. Regarde le dernier test : en C, `color_name(1)` compile sans broncher, parce qu'un `enum` n'est qu'un `int`. C'est ce trou qu'`enum class` bouche en C++.
```

```md hint for=1c lang=en
A `switch` with one `case` per value and a `return "unknown";` after it. Look at the last test: in C, `color_name(1)` compiles without a word, because an `enum` is just an `int`. That is the hole `enum class` closes in C++.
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

:::fr
## Partie 3 : que fait ce code C++ ?

Réponds d'abord dans ta tête, puis touche une réponse pour voir l'explication.
:::

:::en
## Part 3: what does this C++ code do?

Answer in your head first, then tap an answer to see the explanation.
:::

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

````quiz id=q1 lang=en
```cpp
int x = 1;
int &r = x;
r = 5;
std::cout << x;
```
- [ ] Prints `1`
- [x] Prints `5`
- [ ] Compile error
---
`r` is another name for `x`: writing to `r` writes to `x`. A reference is not a copy.
````

````quiz id=q2
Lequel de ces codes ne compile pas ?
- [x] `int &r;`
- [ ] `int x = 0; int &r = x;`
- [ ] `int *p;`
---
Une référence doit être liée à un objet dès sa déclaration, et pour toujours. Un pointeur peut rester non initialisé (et c'est justement un piège).
````

````quiz id=q2 lang=en
Which of these does not compile?
- [x] `int &r;`
- [ ] `int x = 0; int &r = x;`
- [ ] `int *p;`
---
A reference must be bound to an object when declared, for good. A pointer can stay uninitialised (which is precisely a trap).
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

````quiz id=q3 lang=en
```cpp
void f(int v) { v = 10; }
void g(int &v) { v = 10; }

int a = 1, b = 1;
f(a);
g(b);
std::cout << a << b;
```
- [ ] Prints `1010`
- [x] Prints `110`
- [ ] Prints `11`
---
`f` gets a copy, so `a` stays 1. `g` gets a reference, so `b` becomes 10. The output glues `1` and `10`.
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

````quiz id=q4 lang=en
```cpp
int a = 1, b = 2;
int &r = a;
r = b;
b = 3;
std::cout << a << r;
```
- [x] Prints `22`
- [ ] Prints `33`
- [ ] Prints `23`
---
`r = b` does not make `r` refer to `b`: a reference cannot be reseated. It copies the value of `b` into `a`. Changing `b` afterwards touches neither `a` nor `r`.
````

````quiz id=q5
Laquelle de ces lignes compile ?
- [ ] `int &r = 41 + 1;`
- [x] `const int &r = 41 + 1;`
- [ ] Aucune des deux
---
Une référence non `const` ne peut pas se lier à une valeur temporaire. Une référence `const`, si : la durée de vie du temporaire est alors prolongée jusqu'à celle de la référence. C'est pour ça qu'on passe les gros objets en `const T &`.
````

````quiz id=q5 lang=en
Which of these lines compiles?
- [ ] `int &r = 41 + 1;`
- [x] `const int &r = 41 + 1;`
- [ ] Neither
---
A non-`const` reference cannot bind to a temporary. A `const` reference can, and the temporary then lives as long as the reference. That is why large objects are passed as `const T &`.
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

````quiz id=q6 lang=en
```cpp
enum class Color { Red, Green };
int i = Color::Green;
```
- [ ] `i` is 1
- [x] Compile error
- [ ] `i` is 0
---
`enum class` forbids the implicit conversion to `int`. You must write it: `static_cast<int>(Color::Green)`. Its enumerators also live in their own scope (`Color::Green`), so two enums can both have a `Green`.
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

````quiz id=q7 lang=en
```cpp
enum Color { Red, Green };
enum Fruit { Apple, Pear };
bool same = (Green == Pear);
```
- [ ] Compile error
- [x] Compiles, with a warning, and `same` is `true`
- [ ] Compiles, and `same` is `false`
---
Plain `enum`s convert to integers: `Green` and `Pear` are both 1. Comparing two different enum types is deprecated since C++20, and compilers warn. With `-Werror`, this code fails the Moulinette. `enum class` makes the mistake impossible.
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

````quiz id=q8 lang=en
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
- [x] Compile error at `c.inc()`
- [ ] `c.n` is 1
- [ ] Compile error at `const Counter c;`
---
On a `const` object you can only call methods marked `const`, such as `get`. `inc` changes the object, so the compiler refuses. The declaration itself is valid, because `n` has a default value.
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

````quiz id=q9 lang=en
```cpp
std::vector<int> v{1, 2, 3};
for (auto x : v)
    x *= 2;
std::cout << v[0];
```
- [x] Prints `1`
- [ ] Prints `2`
- [ ] Compile error
---
`auto x` copies each element: the copy is doubled, not the vector. To change it, use `auto &x`. Paste this code into [C++ Insights](https://cppinsights.io/) to see the loop the compiler generates.
````
