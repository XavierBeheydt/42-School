# Templates

**English** · Français below

- `exercise/Makefile`: base Makefile for an exercise. Copy it into the
  exercise folder: `make`, `make run`, `make scratch`, `make test`, `make clean`, `make fclean`,
  `make re`. Same flags as the moulinette, which runs `make` and `make test`
  when a folder has a Makefile. `make scratch` builds with `-DSCRATCH_MAIN`
  and runs the trial main kept under `#ifdef SCRATCH_MAIN`.

---

- `exercise/Makefile` : Makefile de base pour un exercice. Copie-le dans le
  dossier de l'exercice : `make`, `make run`, `make scratch`, `make test`, `make clean`,
  `make fclean`, `make re`. Mêmes options que la moulinette, qui lance `make`
  et `make test` quand un dossier a un Makefile. `make scratch` compile avec
  `-DSCRATCH_MAIN` et lance le main d'essai gardé sous `#ifdef SCRATCH_MAIN`.
