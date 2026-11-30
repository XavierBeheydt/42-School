/* Notebook format: Markdown with typed fenced blocks.
 *   ```c prelude          shared header, shown read-only
 *   ```c testlib          hidden helpers, linked into every test run
 *   ```c exercise id=1a title="..."   editable cell (starter code)
 *   ```c test for=1a      hidden test program (has its own main)
 *   ```c solution for=1a  reference solution, revealed on demand
 *   ```md hint for=1a     hint, revealed on demand
 *   ```c sandbox          free cell with its own main
 *   ````quiz id=q1        multiple-choice question: Markdown, then `- [ ]` / `- [x]` choices, then `---` and the explanation
 * Everything else is Markdown prose.
 * Two languages: `lang=en` on a hint or a quiz gives its English version (same id, same choice order);
 * `title_en=` on an exercise, `title_en:` / `subtitle_en:` in the front matter; prose between `:::en` (or `:::fr`)
 * and `:::` shows in that language only. The default language is the front matter `locale:` (fr if absent). */
(function (root) {
  'use strict';
  function parseAttrs(s) {
    const out = {}; const re = /(\w+)=(?:"([^"]*)"|(\S+))/g; let m;
    while ((m = re.exec(s))) out[m[1]] = m[2] !== undefined ? m[2] : m[3];
    return out;
  }
  function parseQuiz(id, body) {
    if (!id) throw new Error('bloc quiz sans id=');
    const [main, explanation = ''] = body.split(/\n---\n/);
    const question = []; const choices = [];
    for (const l of main.split('\n')) {
      const m = /^- \[( |x)\] (.*)$/.exec(l);
      if (m) choices.push({ text: m[2], ok: m[1] === 'x' }); else if (!choices.length) question.push(l);
    }
    if (choices.filter((c) => c.ok).length !== 1) throw new Error('quiz ' + id + ' : une seule bonne réponse attendue');
    return { type: 'quiz', id, question: question.join('\n').trim(), choices, explanation: explanation.trim() };
  }
  function parseNotebook(src) {
    src = src.replace(/\r\n/g, '\n');
    const nb = { meta: {}, cells: [], prelude: '', testlib: '', tests: {}, solutions: {}, hints: {}, exercises: [], quizzes: [] };
    const quizById = {};
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(src);
    if (fm) { for (const l of fm[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) nb.meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } src = src.slice(fm[0].length); }
    const def = nb.meta.locale || 'fr'; nb.lang = def;
    const lines = src.split('\n'); let md = []; let mdLang = null;
    const flushMd = () => { const t = md.join('\n').trim(); if (t) nb.cells.push({ type: 'md', text: t, l: mdLang }); md = []; };
    for (let i = 0; i < lines.length; i++) {
      const lm = /^:::\s*(\w*)\s*$/.exec(lines[i]);
      if (lm) { flushMd(); mdLang = lm[1] || null; continue; }
      const open = /^(`{3,})(quiz)()\b(.*)$/.exec(lines[i]) || /^(`{3,})(\w+)\s+(prelude|testlib|exercise|test|solution|hint|sandbox)\b(.*)$/.exec(lines[i]);
      if (open && open[2] === 'quiz') open[3] = 'quiz';
      if (!open) { md.push(lines[i]); continue; }
      const fence = open[1]; const body = []; i++;
      while (i < lines.length && !lines[i].startsWith(fence)) body.push(lines[i++]);
      const code = body.join('\n'); const kind = open[3]; const attrs = parseAttrs(open[4]);
      if (kind === 'test' || kind === 'solution' || kind === 'hint') {
        if (!attrs.for) throw new Error('bloc ' + kind + ' sans for=');
        if (kind === 'hint') (nb.hints[attrs.for] = nb.hints[attrs.for] || {})[attrs.lang || def] = code;
        else (kind === 'test' ? nb.tests : nb.solutions)[attrs.for] = code;
        continue;
      }
      if (kind === 'quiz' && quizById[attrs.id]) {
        const q = quizById[attrs.id]; const v = parseQuiz(attrs.id, code); const l = attrs.lang || def;
        if (v.choices.length !== q.choices.length || v.choices.findIndex((c) => c.ok) !== q.choices.findIndex((c) => c.ok))
          throw new Error('quiz ' + attrs.id + ' : les versions ' + l + ' et ' + q.l + ' doivent avoir les mêmes choix, dans le même ordre');
        q.i18n[l] = { question: v.question, choices: v.choices, explanation: v.explanation };
        continue;
      }
      flushMd();
      if (kind === 'prelude') { nb.prelude = code; nb.cells.push({ type: 'prelude', code, lang: open[2] }); }
      else if (kind === 'testlib') nb.testlib = code;
      else if (kind === 'exercise') { const c = { type: 'exercise', id: attrs.id, title: attrs.title || attrs.id, titles: { [def]: attrs.title || attrs.id }, code, lang: open[2] }; if (attrs.title_en) c.titles.en = attrs.title_en; if (attrs.title_fr) c.titles.fr = attrs.title_fr; nb.cells.push(c); nb.exercises.push(c); }
      else if (kind === 'quiz') { const q = parseQuiz(attrs.id, code); q.l = attrs.lang || def; q.i18n = { [q.l]: { question: q.question, choices: q.choices, explanation: q.explanation } }; quizById[q.id] = q; nb.cells.push(q); nb.quizzes.push(q); }
      else if (kind === 'sandbox') nb.cells.push({ type: 'sandbox', id: 'sandbox', code, lang: open[2] });
    }
    flushMd();
    return nb;
  }
  // Build the segment list for one run. codeOf(id) returns the current code of an exercise.
  function segmentsFor(nb, id, codeOf, mode) {
    const segs = [{ name: 'en-tête', code: nb.prelude }];
    if (mode === 'test') segs.push({ name: 'outils de test', code: nb.testlib });
    for (const ex of nb.exercises) {
      segs.push({ name: 'cellule ' + ex.id, code: codeOf(ex.id) });
      if (ex.id === id) break;
    }
    if (mode === 'test') segs.push({ name: 'tests ' + id, code: nb.tests[id] || 'int main(void){return 0;}' });
    else segs.push({ name: 'bac à sable', code: codeOf('sandbox') });
    return segs;
  }
  // Turn a MiniC result into a verdict.
  function verdict(res) {
    const failed = res.checks.filter((c) => !c.ok).length;
    const leaks = res.leaks || [];
    const ok = !res.error && res.checks.length > 0 && failed === 0 && leaks.length === 0;
    return { ok, failed, passed: res.checks.length - failed, leaks, total: res.checks.length };
  }
  const api = { parseNotebook, segmentsFor, verdict };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NbCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
