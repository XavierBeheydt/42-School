#!/usr/bin/env bash
# Moulinette: checks every exercise folder given as argument (default: the folders changed since origin/main).
# Per folder: README Notes filled; norminette for 42 C projects; clang-format for the katas;
# build with warnings as errors and sanitizers, then run (make, make test, or each standalone source with a main).
set -uo pipefail

CFLAGS=(-std=c99 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer)
CXXFLAGS=(-std=c++23 -Wall -Wextra -Werror -g -fsanitize=address,undefined -fno-omit-frame-pointer)
failures=0
ok() { printf '  \033[32mOK\033[0m %s\n' "$1"; }
ko() { printf '  \033[31mKO\033[0m %s\n' "$1"; failures=$((failures + 1)); }

exercise_dirs() {
    git diff --name-only "${BASE:-origin/main}"...HEAD -- Training Common-Core \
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
        mapfile -t sources < <(find "$dir" -name '*.cpp' -o -name '*.hpp')
        [ ${#sources[@]} -eq 0 ] && return
        clang-format --dry-run --Werror "${sources[@]}" && ok "clang-format" || ko "clang-format (run: clang-format -i <files>)"
    fi
}

build_and_run() {
    local dir=$1 src exe
    if [ -f "$dir/Makefile" ]; then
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
    done < <(grep -lE '^\s*int\s+main\s*\(' $(find "$dir" -maxdepth 1 -name '*.c' -o -maxdepth 1 -name '*.cpp') 2>/dev/null)
}

dirs=("$@")
[ ${#dirs[@]} -eq 0 ] && mapfile -t dirs < <(exercise_dirs)
[ ${#dirs[@]} -eq 0 ] && { echo "No exercise changed."; exit 0; }

for dir in "${dirs[@]}"; do
    echo "== $dir"
    check_notes "$dir"
    check_style "$dir"
    build_and_run "$dir"
done

echo
[ $failures -eq 0 ] && echo "Moulinette: OK" || echo "Moulinette: KO ($failures failure(s))"
exit $((failures > 0))
