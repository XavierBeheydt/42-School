#!/usr/bin/env node
// Check exercise notebooks: every solution must pass its tests, every starter
// must fail them cleanly (no interpreter crash).
//   node tools/notebook/verify.js [NOTEBOOK.md ...]   (default: every notebook.md under Training/ and Common-Core/)
'use strict';
const fs = require('fs');
const path = require('path');
const MiniC = require('./minic.js');
const Nb = require('./nbcore.js');

function findNotebooks(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...findNotebooks(p));
    else if (e.name === 'notebook.md') out.push(p);
  }
  return out.sort();
}

const fmtLoc = (l) => (l ? l.seg + ':' + l.line : '');
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['Training', 'Common-Core'].flatMap((d) => findNotebooks(path.join(__dirname, '..', '..', d)));
let bad = 0;
for (const file of files) {
  console.log('# ' + file);
  const nb = Nb.parseNotebook(fs.readFileSync(file, 'utf8'));
  for (const mode of ['starter', 'solution']) {
    const codeOf = (id) => {
      if (id === 'sandbox') { const s = nb.cells.find((c) => c.type === 'sandbox'); return s ? s.code : ''; }
      return mode === 'solution' ? nb.solutions[id] : nb.exercises.find((e) => e.id === id).code;
    };
    for (const ex of nb.exercises) {
      if (mode === 'solution' && !nb.solutions[ex.id]) { console.log(`  solution ${ex.id}: missing`); bad++; continue; }
      const res = MiniC.run(Nb.segmentsFor(nb, ex.id, codeOf, 'test'));
      const v = Nb.verdict(res);
      const want = mode === 'solution';
      const internal = res.error && res.error.kind === 'internal';
      const okLine = v.ok === want && !internal;
      if (!okLine) bad++;
      console.log(`  ${okLine ? 'ok  ' : 'FAIL'} ${mode.padEnd(8)} ${ex.id.padEnd(3)} ${v.passed}/${v.total} checks, ${v.leaks.length} leak(s)` +
        (res.error ? `  [${res.error.kind}] ${res.error.msg} @${fmtLoc(res.error.loc)}` : ''));
      if (!okLine && want) for (const c of res.checks.filter((c) => !c.ok)) console.log(`       - ${c.label} (got ${c.got}, expected ${c.expected})`);
      if (internal) console.log(res.error.stack);
    }
    if (nb.cells.some((c) => c.type === 'sandbox')) {
      const sb = MiniC.run(Nb.segmentsFor(nb, 'sandbox', codeOf, 'sandbox'));
      if (sb.error) { bad++; console.log(`  FAIL ${mode} sandbox: ${sb.error.msg} @${fmtLoc(sb.error.loc)}`); }
    }
  }
}
console.log(bad ? `${bad} problem(s)` : 'all notebooks ok');
process.exit(bad ? 1 : 0);
