#!/usr/bin/env python3
"""Build exercise notebooks into self-contained HTML pages.

Usage:
    python3 tools/notebook/build.py                 # every notebook.md under Training/ and Common-Core/ -> _site/notebooks/
    python3 tools/notebook/build.py NOTEBOOK.md OUT.html

Only the Python standard library is needed. The pages load CodeMirror and
marked from cdnjs; everything else (interpreter, notebook) is inlined.
"""

import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def build(notebook: pathlib.Path, out: pathlib.Path) -> None:
    nb = notebook.read_text(encoding="utf-8")
    m = re.search(r"^title:\s*(.+)$", nb, re.MULTILINE)
    title = m.group(1).strip() if m else "Notebook"
    page = (HERE / "template.html").read_text(encoding="utf-8")
    parts = {
        "/*@CMCSS@*/": (HERE / "codemirror.css").read_text(encoding="utf-8"),
        "/*@MINIC@*/": (HERE / "minic.js").read_text(encoding="utf-8"),
        "/*@NBCORE@*/": (HERE / "nbcore.js").read_text(encoding="utf-8"),
        "@NOTEBOOK@": nb.replace("</script", "<\\/script"),
        "@TITLE@": title.replace("<", "&lt;"),
    }
    for key, value in parts.items():
        if key not in page:
            raise SystemExit(f"template.html: placeholder {key} missing")
        page = page.replace(key, value)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print(f"{out}: {len(page.encode()):,} bytes")


def main() -> None:
    if len(sys.argv) == 3:
        build(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]))
        return
    if len(sys.argv) != 1:
        raise SystemExit(__doc__)
    found = sorted(p for d in ("Training", "Common-Core") for p in (ROOT / d).glob("**/notebook.md"))
    if not found:
        raise SystemExit("no notebook.md found under Training/ or Common-Core/")
    for nb in found:
        rel = nb.parent.relative_to(ROOT)
        build(nb, ROOT / "_site" / "notebooks" / ("-".join(rel.parts) + ".html"))


if __name__ == "__main__":
    main()
