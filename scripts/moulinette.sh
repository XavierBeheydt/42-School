#!/usr/bin/env bash
# Moulinette: checks every exercise folder given as argument (default: the folders changed since origin/main).
# Only Training/ and Common-Core/ are graded here; Projects/ exercises are graded by their project's CI.
# Per folder: README Notes filled; norminette for 42 C projects; clang-format for the katas; clang-tidy, stricter
# with the level (★, ★★, ★★★ in the README); build with warnings as errors and sanitizers, then run (make, make test,
# or each standalone source with a main); unit tests in tests/*.test.cpp (doctest), linked with the sources.
set -uo pipefail

CFLAGS=(-std=c99 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer)
CXXFLAGS=(-std=c++23 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer)
failures=0
ROOT=$(cd "$(dirname "$0")/.." && pwd)  # doctest is vendored in third_party/
ok() { printf '  \033[32mOK\033[0m %s\n' "$1"; }
ko() { printf '  \033[31mKO\033[0m %s\n' "$1"; failures=$((failures + 1)); }

exercise_dirs() {
    git diff --name-only "${BASE:-origin/main}"...HEAD -- Training Common-Core ':!**/*.md' \
        | xargs -r -n1 dirname | sort -u \
        | while read -r dir; do
            while [ "$dir" != . ] && [ ! -f "$dir/README.md" ]; do dir=$(dirname "$dir"); done
            [ "$dir" != . ] && [ "$dir" != Training ] && [ "$dir" != Common-Core ] && echo "$dir"
        done | sort -u
}

check_notes() {
    local notes
    notes=$(awk '/^## Notes/{f=1; next} /^## /{f=0} f' "$1/README.md" | tr -d '[:space:]')
    [ -n "$notes" ] && ok "README: Notes filled" || ko "README: the Notes section is empty"
}

check_style() {
    local dir=$1 sources
    if [[ $dir == Common-Core/* && $dir != Common-Core/cpp-modules* ]]; then
        mapfile -t sources < <(find "$dir" -name '*.[ch]')
        [ ${#sources[@]} -eq 0 ] && return
        norminette "${sources[@]}" >/tmp/norm.log 2>&1 && ok "norminette" || { cat /tmp/norm.log; ko "norminette"; }
    elif [[ $dir == Training/* ]]; then
        mapfile -t sources < <(find "$dir" \( -name '*.cpp' -o -name '*.hpp' \) -not -path '*/tests/*')
        [ ${#sources[@]} -eq 0 ] && return
        clang-format --dry-run --Werror "${sources[@]}" && ok "clang-format" || ko "clang-format (run: clang-format -i <files>)"
    fi
}

level() {
    local stars
    stars=$(grep -m1 -o 'Level: ★*' "$1/README.md" | grep -o '★' | wc -l)
    echo $((stars > 0 ? stars : 1))
}

# Lint tiers: 1 = bugs, 2 = + Core Guidelines and modern C++, 3 = + performance and readability, warnings as errors.
TIDY_1='-*,bugprone-*,clang-analyzer-*,-bugprone-easily-swappable-parameters'
TIDY_2="$TIDY_1,cppcoreguidelines-*,modernize-*,-modernize-use-trailing-return-type"
TIDY_3="$TIDY_2,performance-*,readability-*,-readability-magic-numbers,-readability-identifier-length"

check_lint() {
    local dir=$1 lvl checks sources std=-std=c++23
    [[ $dir == Common-Core/* && $dir != Common-Core/cpp-modules* ]] && return
    [[ $dir == Common-Core/cpp-modules* ]] && std=-std=c++98
    mapfile -t sources < <(find "$dir" -name '*.cpp' -not -path '*/tests/*')
    [ ${#sources[@]} -eq 0 ] && return
    lvl=$(level "$dir")
    checks=TIDY_$lvl
    clang-tidy --quiet --checks="${!checks}" --warnings-as-errors='*' "${sources[@]}" -- "$std" -I"$dir" \
        >/tmp/tidy.log 2>&1 && ok "clang-tidy (tier $lvl)" || { grep -E 'warning|error' /tmp/tidy.log; ko "clang-tidy (tier $lvl)"; }
}

# A file has a main when it still has one once preprocessed: a main guarded by
# `#ifdef SCRATCH_MAIN` (the learner's scratch main) does not count.
has_main() {
    local src=$1 cc=c++ out
    [[ $src == *.c ]] && cc=cc
    out=$("$cc" -E -P -I"$(dirname "$src")" -isystem "$ROOT/third_party" "$src" 2>/dev/null) || out=$(cat "$src")
    grep -qE '(^|[^[:alnum:]_])int[[:space:]]+main[[:space:]]*\(' <<<"$out"
}

run_tests() {
    local dir=$1 tests sources src exe
    mapfile -t tests < <(find "$dir/tests" -name '*.test.cpp' 2>/dev/null)
    [ ${#tests[@]} -eq 0 ] && return
    sources=()
    for src in "$dir"/*.cpp; do
        [ -f "$src" ] && ! has_main "$src" && sources+=("$src")
    done
    exe=$(mktemp)
    c++ "${CXXFLAGS[@]}" -DDOCTEST_CONFIG_IMPLEMENT_WITH_MAIN -isystem "$ROOT/third_party" -I"$dir" "${tests[@]}" "${sources[@]}" -o "$exe" \
        2>/tmp/test.log && timeout 30 "$exe" >>/tmp/test.log 2>&1 \
        && ok "unit tests ($(grep -o '[0-9]* passed' /tmp/test.log | head -1))" || { tail -40 /tmp/test.log; ko "unit tests"; }
}

build_and_run() {
    local dir=$1 src exe
    # The Makefile is graded only for 42 projects. In Training/ it is the
    # learner's own trial tooling (it may build the SCRATCH_MAIN main): ignored.
    if [ -f "$dir/Makefile" ] && [[ $dir != *Training/* ]]; then
        make -C "$dir" >/tmp/make.log 2>&1 && ok "make" || { cat /tmp/make.log; ko "make"; return; }
        if make -C "$dir" -n test >/dev/null 2>&1; then
            make -C "$dir" test && ok "make test" || ko "make test"
        fi
        return
    fi
    while read -r src; do
        [ -n "$src" ] || continue
        exe=$(mktemp)
        if [[ $src == *.c ]]; then
            cc "${CFLAGS[@]}" "$src" -o "$exe" 2>/tmp/cc.log
        else
            c++ "${CXXFLAGS[@]}" "$src" -o "$exe" 2>/tmp/cc.log
        fi && ok "build $src" || { cat /tmp/cc.log; ko "build $src"; continue; }
        local input=/dev/null
        [ -f "${src%.*}.in" ] && input="${src%.*}.in"
        timeout 10 "$exe" <"$input" >/tmp/run.log 2>&1 && ok "run $src" || { tail -40 /tmp/run.log; ko "run $src"; }
    done < <(for src in "$dir"/*.c "$dir"/*.cpp; do [ -f "$src" ] && has_main "$src" && echo "$src"; done)
}

# Graded here: Training/ and Common-Core/ exercises. Anything else, such as a
# Projects/ exercise whose code lives in the project, is skipped.
graded() {
    case ${1#./} in
        Training/?*|Common-Core/?*) return 0 ;;
        *) return 1 ;;
    esac
}

dirs=("$@")
[ ${#dirs[@]} -eq 0 ] && mapfile -t dirs < <(exercise_dirs)
[ ${#dirs[@]} -eq 0 ] && { echo "No exercise changed."; exit 0; }

for dir in "${dirs[@]}"; do
    dir=${dir%/}
    if ! graded "$dir"; then
        echo "== $dir: skipped (not a Training/ or Common-Core/ exercise; a Projects/ exercise is checked by its project's CI)"
        continue
    fi
    echo "== $dir"
    check_notes "$dir"
    check_style "$dir"
    check_lint "$dir"
    build_and_run "$dir"
    run_tests "$dir"
done

echo
[ $failures -eq 0 ] && echo "Moulinette: OK" || echo "Moulinette: KO ($failures failure(s))"
exit $((failures > 0))
