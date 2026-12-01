# computer-science-learning

My learning repository: 42 projects (Piscine, Common Core), then C, C++,
algorithms, maths and computer architecture.

| Path | Content |
| --- | --- |
| [Piscine/](Piscine/) | 42 Piscine projects |
| [Common-Core/](Common-Core/) | 42 Common Core projects (libft, push_swap, philosophers, CPP Modules…) |
| [Training/](Training/) | Exercises from other sources, one folder per source |
| [Projects/](Projects/) | Exercises written in my own projects (AetherEngine), with their notes and corrections |

## How an exercise works

1. An agent opens a branch `ex/s<week>-<name>` and its **draft PR**, with the
   statement, the source and a checklist.
2. I write the code and push. The **moulinette** checks every push: notes
   filled, norminette or clang-format, build with warnings as errors and
   sanitizers, run. Locally: `scripts/moulinette.sh <folder>`.
3. I mark the PR **Ready for review**: the exercise is handed in.
4. The agent corrects, like a 42 peer: 1st attempt the verdict only, 2nd
   hints on the lines, 3rd and after the full correction. Each time a grade
   out of 100 and a `correction: ok|ko` label; KO sends the PR back to draft.
5. OK: I squash-merge, tick the week's issue and mark the exercise ✅ below.
   OK only at the 3rd attempt or later is *assisted* (🔁): I redo it later on a
   retry branch, from an empty folder, to get a clean grade.

An exercise in one of my projects, such as AetherEngine, follows the same
steps: the code is in the project, its CI replaces the moulinette, and this
repository keeps the statement, the notes and the correction.

Details for agents: [AGENTS.md](AGENTS.md).

## Index

One row per exercise, newest week last. Status: ⬜ todo, 🟨 in progress, ✅ done,
🔁 done with help, to redo. Grade: best clean grade out of 100.

| Week | Exercise | Level | Source | Status | Grade |
| --- | --- | --- | --- | --- | --- |
| S1 | [References, const, enum class](Training/learncpp/s1-references/) | ★ | [learncpp](https://www.learncpp.com/) | ⬜ | |
| S1 | [CPP Module 00](Common-Core/cpp-modules/) | ★★ | 42 subject | ⬜ | |
| S1 | [CPP Module 01](Common-Core/cpp-modules/) | ★★ | 42 subject | ⬜ | |
| S1 | [Data Lab](Training/csapp/datalab/) | ★★ | [CS:APP labs](https://csapp.cs.cmu.edu/3e/labs.html) | ⬜ | |
| S1 | [Introductory Problems](Training/cses/introductory/) | ★ | [CSES](https://cses.fi/problemset/) | ⬜ | |
| S1 | [`t_list` in C++](Training/kata/tlist-cpp/) | ★★★ | libft (bonus) | ⬜ | |
| S1 | [std::formatter for Error](Projects/AetherEngine/error-formatter/) | ★★ | [AetherEngine](https://github.com/AIperture-Labs/AetherEngine/issues/68) | 🔁 | |
| S1 | [One fileName function](Projects/AetherEngine/file-name/) | ★★ | [AetherEngine](https://github.com/AIperture-Labs/AetherEngine/issues/76) | ⬜ | |
