# Templates

**English** · Français below

- `exercise/Makefile`: base Makefile for an exercise. Copy it into the
  exercise folder: `make`, `make run`, `make scratch`, `make test`, `make clean`, `make fclean`,
  `make re`. Same flags as the moulinette. It is for trials: the moulinette
  ignores a Makefile under `Training/` (it only runs one for 42 projects). `make scratch` builds with `-DSCRATCH_MAIN`
  and runs the trial main kept under `#ifdef SCRATCH_MAIN`.

---

- `exercise/Makefile` : Makefile de base pour un exercice. Copie-le dans le
  dossier de l'exercice : `make`, `make run`, `make scratch`, `make test`, `make clean`,
  `make fclean`, `make re`. Mêmes options que la moulinette. Il sert aux essais : la
  moulinette ignore un Makefile sous `Training/` (elle ne le lance que pour les projets 42). `make scratch` compile avec
  `-DSCRATCH_MAIN` et lance le main d'essai gardé sous `#ifdef SCRATCH_MAIN`.
