#!/usr/bin/env bash
# Tests of CPP Module 00 (ex00 megaphone, ex01 phonebook), run by `make test`.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
pass=0
check() { # check <name> <expected> <actual>
    if [ "$2" == "$3" ]; then pass=$((pass + 1)); else
        fail=$((fail + 1)); printf 'KO %s\n  expected: %q\n  got:      %q\n' "$1" "$2" "$3"; fi
}
has() { # has <name> <output> <fixed string that must appear on a line>
    if grep -qF -- "$3" <<<"$2"; then pass=$((pass + 1)); else
        fail=$((fail + 1)); printf 'KO %s\n  missing: %q\n' "$1" "$3"; fi
}
hasnt() {
    if grep -qF -- "$3" <<<"$2"; then fail=$((fail + 1)); printf 'KO %s\n  unexpected: %q\n' "$1" "$3"
    else pass=$((pass + 1)); fi
}

# ex00
m=ex00/megaphone
check "megaphone, no argument" "* LOUD AND UNBEARABLE FEEDBACK NOISE *" "$(timeout 5 $m)"
check "megaphone, one argument" "HELLO, WORLD 42!" "$(timeout 5 $m 'hello, World 42!')"
check "megaphone, arguments glued" "HELLO WORLD" "$(timeout 5 $m hello ' w' orld)"
check "megaphone, empty argument" "AB" "$(timeout 5 $m a '' b)"

# ex01
p=ex01/phonebook
add() { printf 'ADD\n%s\n%s\n%s\n%s\n%s\n' "$@"; }
pb() { timeout 5 $p 2>&1; echo "exit=$?"; }

out=$( { add John Doe JD 0600000000 secret; add Bartholomew Simpson Bart 0611111111 none; printf 'SEARCH\n0\nEXIT\n'; } | pb)
has "phonebook, SEARCH row" "$out" "         0|      John|       Doe|        JD"
has "phonebook, long name cut to 9 + ." "$out" "         1|Bartholom.|   Simpson|      Bart"
has "phonebook, contact 0 shows its secret" "$out" "secret"
has "phonebook, EXIT quits cleanly" "$out" "exit=0"

out=$( { for i in 1 2 3 4 5 6 7 8 9; do add "First$i" "Last$i" "Nick$i" "060000000$i" "s$i"; done; printf 'SEARCH\n0\nEXIT\n'; } | pb)
has "phonebook, 9th contact is kept" "$out" "    First9"
hasnt "phonebook, oldest contact replaced" "$out" "    First1|"
check "phonebook, at most 8 rows" "8" "$(grep -oE '[0-9]\|[^|]{10}\|[^|]{10}\|[^|]{10}' <<<"$out" | wc -l | tr -d ' ')"

out=$( { printf 'ADD\n\nAnn\nLee\nAL\n0622222222\nx\n'; printf 'SEARCH\n0\nEXIT\n'; } | pb)
has "phonebook, empty field refused then asked again" "$out" "       Ann|       Lee|        AL"

out=$( { add Ann Lee AL 0622222222 x; printf 'SEARCH\n7\nSEARCH\nabc\nEXIT\n'; } | pb)
has "phonebook, wrong index does not crash" "$out" "exit=0"

out=$( { add Ann Lee AL 0622222222 x; printf 'HELLO\n'; } | pb)
has "phonebook, end of input quits (no infinite loop)" "$out" "exit=0"

echo "$pass passed, $fail failed"
exit $((fail > 0))
