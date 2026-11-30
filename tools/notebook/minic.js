/* minic — a small C99 interpreter for exercise notebooks.
 * Supports: typedef, struct/union/enum, pointers (incl. pointer to pointer),
 * function pointers, arrays, static locals, malloc/free, a subset of libc,
 * and valgrind-like memory checks (NULL, use after free, double free,
 * out of bounds, dangling stack pointers, uninitialised values, leaks).
 * Messages are in French. Not a full ISO C implementation. */
(function (root) {
  'use strict';

  class CError extends Error {
    constructor(kind, msg, loc) { super(msg); this.kind = kind; this.loc = loc || null; }
  }
  class ExitSignal { constructor(code) { this.code = code; } }

  /* ---------------- types ---------------- */
  const mkInt = (name, size, signed) => ({ k: 'int', name, size, align: size, signed });
  const TY = {
    void: { k: 'void', name: 'void', size: 1, align: 1 },
    bool: mkInt('_Bool', 1, false),
    char: mkInt('char', 1, true), schar: mkInt('signed char', 1, true), uchar: mkInt('unsigned char', 1, false),
    short: mkInt('short', 2, true), ushort: mkInt('unsigned short', 2, false),
    int: mkInt('int', 4, true), uint: mkInt('unsigned int', 4, false),
    long: mkInt('long', 8, true), ulong: mkInt('unsigned long', 8, false),
    llong: mkInt('long long', 8, true), ullong: mkInt('unsigned long long', 8, false),
    float: { k: 'flt', name: 'float', size: 4, align: 4 },
    double: { k: 'flt', name: 'double', size: 8, align: 8 },
  };
  const ptrTo = (t) => ({ k: 'ptr', to: t, size: 8, align: 8 });
  const arrOf = (t, n) => ({ k: 'arr', of: t, n, size: n == null ? 0 : t.size * n, align: t.align });
  const fnType = (ret, params, variadic) => ({ k: 'fn', ret, params, variadic, size: 1, align: 1 });
  const isInt = (t) => t.k === 'int';
  const isArith = (t) => t.k === 'int' || t.k === 'flt';
  const isPtr = (t) => t.k === 'ptr';
  const isScalar = (t) => isArith(t) || isPtr(t);

  function typeName(t) {
    switch (t.k) {
      case 'void': case 'int': case 'flt': return t.name;
      case 'ptr': return t.to.k === 'fn' ? fnName(t.to, '(*)') : typeName(t.to) + ' *';
      case 'arr': return typeName(t.of) + '[' + (t.n == null ? '' : t.n) + ']';
      case 'struct': return (t.alias || ((t.union ? 'union ' : 'struct ') + (t.tag || '(anonyme)')));
      case 'fn': return fnName(t, '');
    }
    return '?';
  }
  function fnName(f, mid) {
    const ps = f.params ? f.params.map((p) => typeName(p.type)).join(', ') || 'void' : '';
    return typeName(f.ret) + ' ' + mid + '(' + ps + (f.variadic ? ', ...' : '') + ')';
  }

  /* ---------------- lexer + mini preprocessor ---------------- */
  const PUNCT = ['...', '<<=', '>>=', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '##', '#',
    '(', ')', '[', ']', '{', '}', ';', ',', '.', '?', ':', '=', '<', '>', '+', '-', '*', '/', '%', '&', '|', '^', '!', '~'];
  const KEYWORDS = new Set(['auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'inline',
    'int', 'long', 'register', 'restrict', 'return', 'short', 'signed', 'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while', '_Bool', 'bool']);
  const ESC = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11, '?': 63, e: 27 };

  function rawLex(src, segName) {
    const out = []; let i = 0, line = 1, col = 1, bol = true;
    const loc = () => ({ seg: segName, line, col });
    const adv = (n) => { i += n; col += n; };
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { i++; line++; col = 1; bol = true; continue; }
      if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') { adv(1); continue; }
      if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; col = 1; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const L = loc(); adv(2);
        while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') { line++; col = 1; i++; } else adv(1); }
        if (i >= src.length) throw new CError('syntax', 'commentaire /* jamais fermé par */', L);
        adv(2); continue;
      }
      if (c === '#' && bol) {
        const L = loc(); let j = i + 1, text = '';
        while (j < src.length && src[j] !== '\n') {
          if (src[j] === '\\' && src[j + 1] === '\n') { j += 2; line++; text += ' '; continue; }
          if (src[j] === '/' && src[j + 1] === '/') { while (j < src.length && src[j] !== '\n') j++; break; }
          if (src[j] === '/' && src[j + 1] === '*') { j += 2; while (j < src.length && !(src[j] === '*' && src[j + 1] === '/')) { if (src[j] === '\n') line++; j++; } j += 2; text += ' '; continue; }
          text += src[j]; j++;
        }
        out.push({ t: 'dir', v: text.trim(), loc: L });
        i = j; continue;
      }
      bol = false;
      const L = loc();
      if (/[A-Za-z_]/.test(c)) {
        let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j] || '')) j++;
        const w = src.slice(i, j); adv(j - i);
        out.push({ t: KEYWORDS.has(w) ? 'kw' : 'id', v: w, loc: L }); continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
        let j = i, isF = false, v;
        if (c === '0' && /[xX]/.test(src[i + 1])) { j += 2; while (/[0-9a-fA-F]/.test(src[j] || '')) j++; v = parseInt(src.slice(i + 2, j), 16); }
        else {
          while (/[0-9]/.test(src[j] || '')) j++;
          if (src[j] === '.') { isF = true; j++; while (/[0-9]/.test(src[j] || '')) j++; }
          if (/[eE]/.test(src[j] || '') && /[-+0-9]/.test(src[j + 1] || '')) { isF = true; j++; if (/[-+]/.test(src[j] || '')) j++; while (/[0-9]/.test(src[j] || '')) j++; }
          const s = src.slice(i, j);
          v = isF ? parseFloat(s) : (s.length > 1 && s[0] === '0' ? parseInt(s, 8) : parseInt(s, 10));
        }
        let suf = ''; while (/[uUlLfF]/.test(src[j] || '')) { suf += src[j].toLowerCase(); j++; }
        if (/[A-Za-z0-9_]/.test(src[j] || '')) throw new CError('syntax', 'nombre mal formé', L);
        adv(j - i);
        let ty = isF ? (suf.includes('f') ? TY.float : TY.double) : (suf.includes('l') ? (suf.includes('u') ? TY.ulong : TY.long) : (suf.includes('u') ? TY.uint : (v > 2147483647 ? TY.long : TY.int)));
        out.push({ t: 'num', v, ty, loc: L }); continue;
      }
      if (c === "'" || c === '"') {
        let j = i + 1; const chars = [];
        while (j < src.length && src[j] !== c) {
          if (src[j] === '\n') throw new CError('syntax', c === '"' ? 'chaîne non fermée (il manque un ")' : "caractère non fermé (il manque un ')", L);
          if (src[j] === '\\') {
            const e = src[j + 1];
            if (e === 'x') { let k = j + 2; while (/[0-9a-fA-F]/.test(src[k] || '')) k++; chars.push(parseInt(src.slice(j + 2, k), 16) & 255); j = k; continue; }
            if (/[0-7]/.test(e)) { let k = j + 1; while (k < j + 4 && /[0-7]/.test(src[k] || '')) k++; chars.push(parseInt(src.slice(j + 1, k), 8) & 255); j = k; continue; }
            if (!(e in ESC)) throw new CError('syntax', 'séquence d\'échappement inconnue \\' + e, L);
            chars.push(ESC[e]); j += 2; continue;
          }
          const code = src.charCodeAt(j);
          if (code > 127) { for (const b of new TextEncoder().encode(src[j])) chars.push(b); } else chars.push(code);
          j++;
        }
        if (j >= src.length) throw new CError('syntax', 'chaîne non fermée', L);
        adv(j + 1 - i);
        if (c === "'") { if (chars.length !== 1) throw new CError('syntax', 'un caractère entre apostrophes doit contenir un seul caractère', L); out.push({ t: 'num', v: chars[0] > 127 ? chars[0] - 256 : chars[0], ty: TY.int, loc: L }); }
        else out.push({ t: 'str', v: chars, loc: L });
        continue;
      }
      let p = null; for (const q of PUNCT) if (src.startsWith(q, i)) { p = q; break; }
      if (!p) throw new CError('syntax', 'caractère inattendu « ' + c + ' »', L);
      adv(p.length); out.push({ t: 'p', v: p, loc: L });
    }
    return out;
  }

  const KNOWN_HEADERS = new Set(['stdio.h', 'stdlib.h', 'string.h', 'stddef.h', 'stdbool.h', 'stdint.h', 'unistd.h', 'assert.h', 'limits.h', 'ctype.h', 'stdarg.h', 'errno.h', 'math.h', 'inttypes.h']);
  const PREDEF = `#define NULL ((void*)0)
#define true 1
#define false 0
#define EXIT_SUCCESS 0
#define EXIT_FAILURE 1
#define INT_MAX 2147483647
#define INT_MIN (-2147483647-1)
#define UINT_MAX 4294967295u
#define CHAR_BIT 8
#define SIZE_MAX 18446744073709551615ul
`;

  function preprocess(segments) {
    const defines = new Map();
    const out = [];
    const all = [{ name: '<prédéfini>', code: PREDEF }, ...segments];
    for (const seg of all) {
      const raw = rawLex(seg.code, seg.name);
      const cond = []; // stack of {active, done}
      const active = () => cond.every((c) => c.active);
      for (let i = 0; i < raw.length; i++) {
        const tk = raw[i];
        if (tk.t === 'dir') {
          const m = /^(\w*)\s*(.*)$/s.exec(tk.v); const d = m[1], rest = m[2];
          if (d === 'ifdef' || d === 'ifndef') { const has = defines.has(rest.trim()); cond.push({ active: d === 'ifdef' ? has : !has, done: false }); continue; }
          if (d === 'if') { const v = rest.trim(); cond.push({ active: v !== '0', done: false }); continue; }
          if (d === 'else') { const c = cond[cond.length - 1]; if (!c) throw new CError('syntax', '#else sans #if', tk.loc); c.active = !c.active; continue; }
          if (d === 'endif') { if (!cond.pop()) throw new CError('syntax', '#endif sans #if', tk.loc); continue; }
          if (!active()) continue;
          if (d === 'include') {
            const h = rest.replace(/[<>"]/g, '').trim();
            if (rest.trim().startsWith('<') && !KNOWN_HEADERS.has(h)) throw new CError('syntax', 'en-tête <' + h + '> non disponible dans ce notebook', tk.loc);
            continue;
          }
          if (d === 'define') {
            const dm = /^([A-Za-z_]\w*)(\(([^)]*)\))?\s*(.*)$/s.exec(rest);
            if (!dm) throw new CError('syntax', '#define mal formé', tk.loc);
            const params = dm[2] ? dm[3].split(',').map((s) => s.trim()).filter(Boolean) : null;
            const body = rawLex(dm[4], seg.name).map((b) => ({ ...b, loc: tk.loc }));
            defines.set(dm[1], { params, body });
            continue;
          }
          if (d === 'undef') { defines.delete(rest.trim()); continue; }
          if (d === 'pragma' || d === '') continue;
          if (d === 'error') throw new CError('syntax', '#error ' + rest, tk.loc);
          throw new CError('syntax', 'directive #' + d + ' non prise en charge', tk.loc);
        }
        if (!active()) continue;
        i = expand(raw, i, out, defines, new Set());
      }
      if (cond.length) throw new CError('syntax', '#if/#ifdef sans #endif', { seg: seg.name, line: 1, col: 1 });
    }
    return out;
  }
  // expands token raw[i] into out, returns last consumed index
  function expand(raw, i, out, defines, hide) {
    const tk = raw[i];
    if (tk.t !== 'id' || hide.has(tk.v) || !defines.has(tk.v)) { out.push(tk); return i; }
    const def = defines.get(tk.v);
    let body = def.body, end = i;
    if (def.params) {
      if (!(raw[i + 1] && raw[i + 1].t === 'p' && raw[i + 1].v === '(')) { out.push(tk); return i; }
      const args = []; let cur = [], depth = 0, j = i + 2;
      for (; j < raw.length; j++) {
        const t = raw[j];
        if (t.t === 'p' && t.v === '(') depth++;
        if (t.t === 'p' && t.v === ')') { if (depth === 0) break; depth--; }
        if (t.t === 'p' && t.v === ',' && depth === 0) { args.push(cur); cur = []; continue; }
        cur.push(t);
      }
      if (j >= raw.length) throw new CError('syntax', 'appel de la macro ' + tk.v + ' non fermé', tk.loc);
      if (cur.length || args.length) args.push(cur);
      if (args.length !== def.params.length) throw new CError('syntax', 'la macro ' + tk.v + ' attend ' + def.params.length + ' argument(s)', tk.loc);
      body = [];
      for (const b of def.body) {
        const k = b.t === 'id' ? def.params.indexOf(b.v) : -1;
        if (k >= 0) body.push(...args[k].map((a) => ({ ...a }))); else body.push(b);
      }
      end = j;
    }
    const h2 = new Set(hide); h2.add(tk.v);
    const tmp = body.map((b) => ({ ...b, loc: tk.loc }));
    for (let k = 0; k < tmp.length; k++) k = expand(tmp, k, out, defines, h2);
    return end;
  }

  /* ---------------- parser ---------------- */
  class Parser {
    constructor(toks) {
      this.toks = toks; this.pos = 0;
      this.typedefs = new Map([
        ['size_t', TY.ulong], ['ssize_t', TY.long], ['ptrdiff_t', TY.long], ['intptr_t', TY.long], ['uintptr_t', TY.ulong],
        ['int8_t', TY.schar], ['uint8_t', TY.uchar], ['int16_t', TY.short], ['uint16_t', TY.ushort], ['int32_t', TY.int], ['uint32_t', TY.uint],
        ['int64_t', TY.long], ['uint64_t', TY.ulong]]);
      this.tags = new Map(); this.enums = new Map();
      this.funcs = new Map(); this.protos = new Map(); this.globals = [];
    }
    peek(o = 0) { return this.toks[this.pos + o] || { t: 'eof', v: '', loc: this.toks.length ? this.toks[this.toks.length - 1].loc : null }; }
    next() { const t = this.peek(); this.pos++; return t; }
    is(v, o = 0) { const t = this.peek(o); return (t.t === 'p' || t.t === 'kw') && t.v === v; }
    accept(v) { if (this.is(v)) { this.pos++; return true; } return false; }
    expect(v, what) {
      if (this.is(v)) return this.next();
      const t = this.peek();
      const L = (v === ';' && this.pos > 0) ? this.toks[this.pos - 1].loc : t.loc;
      throw new CError('syntax', 'il manque « ' + v + ' »' + (what ? ' ' + what : '') + (t.t === 'eof' ? ' (fin du code atteinte)' : ' avant « ' + tokStr(t) + ' »'), L);
    }
    err(msg, t) { throw new CError('syntax', msg, (t || this.peek()).loc); }

    isTypeStart(o = 0) {
      const t = this.peek(o);
      if (t.t === 'kw') return ['void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', '_Bool', 'bool', 'struct', 'union', 'enum', 'const', 'volatile', 'static', 'extern', 'typedef', 'register', 'auto', 'inline', 'restrict'].includes(t.v);
      return t.t === 'id' && this.typedefs.has(t.v);
    }

    parseSpecifiers() {
      const st = { typedef: false, static: false, extern: false };
      let base = null, cnt = {}, any = false;
      const start = this.peek();
      for (;;) {
        const t = this.peek();
        if (t.t === 'kw') {
          if (['const', 'volatile', 'restrict', 'register', 'auto', 'inline'].includes(t.v)) { this.next(); any = true; continue; }
          if (t.v === 'typedef' || t.v === 'static' || t.v === 'extern') { st[t.v] = true; this.next(); any = true; continue; }
          if (['void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', '_Bool', 'bool'].includes(t.v)) {
            if (base) this.err('type en double dans la déclaration', t);
            cnt[t.v] = (cnt[t.v] || 0) + 1; this.next(); any = true; continue;
          }
          if (t.v === 'struct' || t.v === 'union') { if (base || Object.keys(cnt).length) this.err('type en double', t); base = this.parseStruct(); any = true; continue; }
          if (t.v === 'enum') { if (base || Object.keys(cnt).length) this.err('type en double', t); base = this.parseEnum(); any = true; continue; }
          break;
        }
        if (t.t === 'id' && !base && !Object.keys(cnt).length && this.typedefs.has(t.v)) {
          // `T x` where T typedef; but `T` alone followed by non-declarator could be variable named like typedef: ignore
          base = this.typedefs.get(t.v); this.next(); any = true; continue;
        }
        break;
      }
      if (!any) return null;
      if (!base) {
        const keys = Object.keys(cnt);
        if (!keys.length) base = TY.int; // e.g. `static x;` or `unsigned`
        else if (cnt.void) base = TY.void;
        else if (cnt._Bool || cnt.bool) base = TY.bool;
        else if (cnt.float) base = TY.float;
        else if (cnt.double) base = TY.double;
        else if (cnt.char) base = cnt.unsigned ? TY.uchar : (cnt.signed ? TY.schar : TY.char);
        else if (cnt.short) base = cnt.unsigned ? TY.ushort : TY.short;
        else if ((cnt.long || 0) >= 2) base = cnt.unsigned ? TY.ullong : TY.llong;
        else if (cnt.long) base = cnt.unsigned ? TY.ulong : TY.long;
        else base = cnt.unsigned ? TY.uint : TY.int;
      }
      return { type: base, st, loc: start.loc };
    }

    parseStruct() {
      const kw = this.next(); const union = kw.v === 'union';
      let tag = null;
      if (this.peek().t === 'id') tag = this.next().v;
      let st;
      if (tag && this.tags.has((union ? 'u:' : 's:') + tag)) st = this.tags.get((union ? 'u:' : 's:') + tag);
      else { st = { k: 'struct', tag, union, fields: null, size: 0, align: 1 }; if (tag) this.tags.set((union ? 'u:' : 's:') + tag, st); }
      if (this.accept('{')) {
        if (st.fields) this.err('redéfinition de la structure « ' + tag + ' »', kw);
        const fields = [];
        while (!this.accept('}')) {
          const sp = this.parseSpecifiers();
          if (!sp) this.err('déclaration de champ attendue dans la structure');
          if (this.is(';') && sp.type.k === 'struct') { // anonymous nested struct
            this.next(); fields.push({ name: null, type: sp.type }); continue;
          }
          do {
            const d = this.parseDeclarator(sp.type, false);
            if (d.type.k === 'fn') this.err('un champ ne peut pas être une fonction (utilisez un pointeur de fonction : type (*nom)(...))', d.tok);
            if (d.type.k === 'struct' && !d.type.fields) this.err('le champ « ' + d.name + ' » a un type incomplet ' + typeName(d.type) + ' (utilisez un pointeur)', d.tok);
            fields.push({ name: d.name, type: d.type });
          } while (this.accept(','));
          this.expect(';', 'après le champ');
        }
        layout(st, fields);
      }
      if (!tag && !st.fields) this.err('structure anonyme sans corps', kw);
      return st;
    }

    parseEnum() {
      this.next(); if (this.peek().t === 'id') this.next();
      if (this.accept('{')) {
        let v = 0;
        while (!this.accept('}')) {
          const id = this.next(); if (id.t !== 'id') this.err('nom de constante attendu dans enum', id);
          if (this.accept('=')) { v = this.constExpr(this.parseCond()); }
          this.enums.set(id.v, v); v++;
          if (!this.accept(',')) { this.expect('}', 'pour fermer enum'); break; }
        }
      }
      return TY.int;
    }

    constExpr(node) {
      const m = new Machine({ funcs: new Map(), globals: [], protos: new Map() }, {});
      try { const r = m.rv(node, m.globalScope); return r.v; }
      catch (e) { throw new CError('syntax', 'expression constante attendue', node.loc); }
    }

    // returns {name, type, tok, params}
    parseDeclarator(base, abstract) {
      let ptrs = 0;
      while (this.is('*')) { this.next(); ptrs++; while (this.is('const') || this.is('volatile') || this.is('restrict')) this.next(); }
      let inner = null, name = null, tok = this.peek();
      if (this.is('(') && (this.is('*', 1) || this.is('(', 1) || (this.peek(1).t === 'id' && !this.typedefs.has(this.peek(1).v) && !abstract))) {
        this.next(); inner = this.parseDeclarator(null, abstract); this.expect(')', 'pour fermer le déclarateur');
      } else if (this.peek().t === 'id' && !(abstract && this.typedefs.has(this.peek().v))) {
        tok = this.next(); name = tok.v;
      } else if (!abstract) {
        this.err('nom attendu dans la déclaration, trouvé « ' + tokStr(this.peek()) + ' »');
      }
      const suffixes = [];
      for (;;) {
        if (this.accept('[')) {
          let n = null;
          if (!this.is(']')) { const e = this.parseAssign(); n = this.constExpr(e); if (n < 0) this.err('taille de tableau négative'); }
          this.expect(']'); suffixes.push({ k: 'arr', n });
        } else if (this.is('(')) {
          this.next(); suffixes.push({ k: 'fn', ...this.parseParams() });
        } else break;
      }
      const self = this;
      const apply = (t) => {
        for (let i = 0; i < ptrs; i++) t = ptrTo(t);
        for (let i = suffixes.length - 1; i >= 0; i--) {
          const s = suffixes[i];
          if (s.k === 'arr') t = arrOf(t, s.n);
          else {
            if (t.k === 'arr') self.err('une fonction ne peut pas renvoyer un tableau', tok);
            if (t.k === 'fn') self.err('une fonction ne peut pas renvoyer une fonction', tok);
            t = fnType(t, s.params, s.variadic);
          }
        }
        return t;
      };
      const res = { name, tok, apply, firstFnSuffix: suffixes.find((s) => s.k === 'fn') };
      if (inner) {
        res.name = inner.name; res.tok = inner.tok;
        res.apply = (t) => inner.apply(apply(t));
        if (!res.firstFnSuffix) res.firstFnSuffix = inner.firstFnSuffix;
        else if (inner.firstFnSuffix) res.firstFnSuffix = inner.firstFnSuffix;
      }
      if (base) res.type = res.apply(base);
      return res;
    }

    parseParams() {
      if (this.accept(')')) return { params: null, variadic: false };
      if (this.is('void') && this.is(')', 1)) { this.next(); this.next(); return { params: [], variadic: false }; }
      const params = []; let variadic = false;
      do {
        if (this.accept('...')) { variadic = true; break; }
        const sp = this.parseSpecifiers();
        if (!sp) this.err('type de paramètre attendu, trouvé « ' + tokStr(this.peek()) + ' »');
        const d = this.parseDeclarator(sp.type, true);
        let t = d.type;
        if (t.k === 'arr') t = ptrTo(t.of);
        if (t.k === 'fn') t = ptrTo(t);
        if (t.k === 'void') this.err('paramètre de type void', d.tok);
        params.push({ name: d.name, type: t, tok: d.tok });
      } while (this.accept(','));
      this.expect(')', 'pour fermer la liste des paramètres');
      return { params, variadic };
    }

    parseTypeName() {
      const sp = this.parseSpecifiers();
      if (!sp) this.err('type attendu');
      return this.parseDeclarator(sp.type, true).type;
    }

    parseProgram() {
      while (this.peek().t !== 'eof') this.parseExternal();
      return { funcs: this.funcs, globals: this.globals, protos: this.protos };
    }

    parseExternal() {
      if (this.accept(';')) return;
      const sp = this.parseSpecifiers();
      if (!sp) this.err('déclaration attendue (type, fonction ou variable), trouvé « ' + tokStr(this.peek()) + ' »');
      if (this.accept(';')) return;
      let first = true;
      do {
        const d = this.parseDeclarator(sp.type, false);
        if (sp.st.typedef) { this.typedefs.set(d.name, d.type); if (d.type.k === 'struct' && !d.type.alias) d.type.alias = d.name; continue; }
        if (d.type.k === 'fn') {
          if (first && this.is('{')) {
            const ps = (d.firstFnSuffix && d.firstFnSuffix.params) || [];
            for (const p of ps) if (!p.name) this.err('paramètre sans nom dans la définition de « ' + d.name + ' »', p.tok);
            if (this.funcs.has(d.name)) this.err('la fonction « ' + d.name + ' » est définie deux fois (première définition ' + where(this.funcs.get(d.name).loc) + ')', d.tok);
            const fn = { name: d.name, type: d.type, params: ps, loc: d.tok.loc, body: null, isStatic: sp.st.static };
            this.funcs.set(d.name, fn);
            fn.body = this.parseCompound();
            return;
          }
          this.protos.set(d.name, { type: d.type, loc: d.tok.loc });
          continue;
        }
        const v = { name: d.name, type: d.type, init: null, loc: d.tok.loc, extern: sp.st.extern };
        if (this.accept('=')) v.init = this.parseInitializer();
        this.globals.push(v);
        first = false;
      } while (this.accept(','));
      this.expect(';', 'à la fin de la déclaration');
    }

    parseInitializer() {
      if (this.is('{')) {
        const L = this.next().loc; const items = [];
        while (!this.accept('}')) {
          let desig = null;
          if (this.is('.')) { this.next(); const id = this.next(); desig = { field: id.v, tok: id }; this.expect('='); }
          else if (this.is('[')) { this.next(); const e = this.parseCond(); this.expect(']'); this.expect('='); desig = { index: e }; }
          items.push({ desig, init: this.parseInitializer() });
          if (!this.accept(',')) { this.expect('}', 'pour fermer l\'initialisation'); break; }
        }
        return { n: 'initlist', items, loc: L };
      }
      return this.parseAssign();
    }

    parseCompound() {
      const L = this.expect('{').loc; const body = [];
      while (!this.is('}')) {
        if (this.peek().t === 'eof') this.err('il manque « } » pour fermer le bloc ouvert ' + where(L));
        body.push(this.parseStmt());
      }
      this.next();
      return { n: 'block', body, loc: L };
    }

    parseDecl() {
      const sp = this.parseSpecifiers(); const L = sp.loc;
      if (this.accept(';')) return { n: 'empty', loc: L };
      const vars = [];
      do {
        const d = this.parseDeclarator(sp.type, false);
        if (sp.st.typedef) { this.typedefs.set(d.name, d.type); if (d.type.k === 'struct' && !d.type.alias) d.type.alias = d.name; continue; }
        if (d.type.k === 'fn') { this.protos.set(d.name, { type: d.type, loc: d.tok.loc }); continue; }
        const v = { name: d.name, type: d.type, init: null, loc: d.tok.loc, isStatic: sp.st.static, extern: sp.st.extern };
        if (this.accept('=')) v.init = this.parseInitializer();
        vars.push(v);
      } while (this.accept(','));
      this.expect(';', 'à la fin de la déclaration');
      return { n: 'decl', vars, loc: L };
    }

    parseStmt() {
      const t = this.peek(); const L = t.loc;
      if (this.is('{')) return this.parseCompound();
      if (this.isTypeStart() && !(t.t === 'id' && this.is(':', 1))) return this.parseDecl();
      if (t.t === 'kw') {
        switch (t.v) {
          case 'if': {
            this.next(); this.expect('(', 'après if'); const c = this.parseExpr(); this.expect(')', 'pour fermer la condition du if');
            const th = this.parseStmt(); let el = null; if (this.accept('else')) el = this.parseStmt();
            return { n: 'if', c, th, el, loc: L };
          }
          case 'while': { this.next(); this.expect('(', 'après while'); const c = this.parseExpr(); this.expect(')', 'pour fermer la condition du while'); return { n: 'while', c, body: this.parseStmt(), loc: L }; }
          case 'do': { this.next(); const body = this.parseStmt(); this.expect('while', 'après le corps du do'); this.expect('('); const c = this.parseExpr(); this.expect(')'); this.expect(';', 'après do ... while (...)'); return { n: 'do', c, body, loc: L }; }
          case 'for': {
            this.next(); this.expect('(', 'après for');
            let init = null;
            if (this.isTypeStart()) init = this.parseDecl(); else { if (!this.is(';')) init = { n: 'expr', e: this.parseExpr(), loc: L }; this.expect(';', 'dans for (...)'); }
            const c = this.is(';') ? null : this.parseExpr(); this.expect(';', 'dans for (...)');
            const step = this.is(')') ? null : this.parseExpr(); this.expect(')', 'pour fermer for (...)');
            return { n: 'for', init, c, step, body: this.parseStmt(), loc: L };
          }
          case 'switch': { this.next(); this.expect('('); const c = this.parseExpr(); this.expect(')'); return { n: 'switch', c, body: this.parseStmt(), loc: L }; }
          case 'case': { this.next(); const e = this.parseCond(); this.expect(':', 'après case'); return { n: 'case', v: this.constExpr(e), loc: L }; }
          case 'default': { this.next(); this.expect(':', 'après default'); return { n: 'default', loc: L }; }
          case 'break': this.next(); this.expect(';', 'après break'); return { n: 'break', loc: L };
          case 'continue': this.next(); this.expect(';', 'après continue'); return { n: 'continue', loc: L };
          case 'return': { this.next(); const e = this.is(';') ? null : this.parseExpr(); this.expect(';', 'après return'); return { n: 'return', e, loc: L }; }
          case 'goto': this.err('goto n\'est pas pris en charge dans ce notebook');
          case 'else': this.err('else sans if correspondant (vérifiez les accolades)');
        }
      }
      if (this.accept(';')) return { n: 'empty', loc: L };
      if (t.t === 'id' && this.is(':', 1)) this.err('les étiquettes (labels) ne sont pas prises en charge');
      const e = this.parseExpr();
      this.expect(';', 'à la fin de l\'instruction');
      return { n: 'expr', e, loc: L };
    }

    parseExpr() {
      let e = this.parseAssign();
      while (this.is(',')) { const L = this.next().loc; e = { n: 'comma', l: e, r: this.parseAssign(), loc: L }; }
      return e;
    }
    parseAssign() {
      const l = this.parseCond();
      const t = this.peek();
      if (t.t === 'p' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(t.v)) {
        this.next(); return { n: 'assign', op: t.v, l, r: this.parseAssign(), loc: t.loc };
      }
      return l;
    }
    parseCond() {
      const c = this.parseBin(1);
      if (this.is('?')) { const L = this.next().loc; const a = this.parseExpr(); this.expect(':', 'dans l\'opérateur ? :'); const b = this.parseCond(); return { n: 'cond', c, a, b, loc: L }; }
      return c;
    }
    parseBin(minp) {
      let l = this.parseUnary();
      for (;;) {
        const t = this.peek(); const p = t.t === 'p' ? BINPREC[t.v] : undefined;
        if (!p || p < minp) return l;
        this.next();
        const r = this.parseBin(p + 1);
        l = { n: 'bin', op: t.v, l, r, loc: t.loc };
      }
    }
    parseUnary() {
      const t = this.peek(); const L = t.loc;
      if (t.t === 'p') {
        if (t.v === '++' || t.v === '--') { this.next(); return { n: 'preinc', op: t.v, e: this.parseUnary(), loc: L }; }
        if (['&', '*', '+', '-', '!', '~'].includes(t.v)) { this.next(); return { n: 'unary', op: t.v, e: this.parseCast(), loc: L }; }
        if (t.v === '(' && this.isTypeStart(1)) return this.parseCast();
      }
      if (t.t === 'kw' && t.v === 'sizeof') {
        this.next();
        if (this.is('(') && this.isTypeStart(1)) { this.next(); const ty = this.parseTypeName(); this.expect(')'); return { n: 'sizeoft', ty, loc: L }; }
        return { n: 'sizeofe', e: this.parseUnary(), loc: L };
      }
      return this.parsePostfix();
    }
    parseCast() {
      if (this.is('(') && this.isTypeStart(1)) {
        const L = this.next().loc; const ty = this.parseTypeName(); this.expect(')', 'pour fermer le cast');
        if (this.is('{')) this.err('les littéraux composés (type){...} ne sont pas pris en charge');
        return { n: 'cast', ty, e: this.parseCast(), loc: L };
      }
      return this.parseUnary();
    }
    parsePostfix() {
      let e = this.parsePrimary();
      for (;;) {
        const t = this.peek();
        if (t.t !== 'p') return e;
        if (t.v === '[') { this.next(); const i = this.parseExpr(); this.expect(']'); e = { n: 'index', a: e, i, loc: t.loc }; }
        else if (t.v === '(') {
          this.next(); const args = [];
          if (!this.is(')')) { do args.push(this.parseAssign()); while (this.accept(',')); }
          this.expect(')', 'pour fermer l\'appel de fonction'); e = { n: 'call', fn: e, args, loc: t.loc };
        }
        else if (t.v === '.' || t.v === '->') { this.next(); const id = this.next(); if (id.t !== 'id') this.err('nom de champ attendu après ' + t.v, id); e = { n: t.v === '.' ? 'member' : 'arrow', e, f: id.v, loc: id.loc }; }
        else if (t.v === '++' || t.v === '--') { this.next(); e = { n: 'postinc', op: t.v, e, loc: t.loc }; }
        else return e;
      }
    }
    parsePrimary() {
      const t = this.next();
      if (t.t === 'num') return { n: 'num', v: t.v, ty: t.ty, loc: t.loc };
      if (t.t === 'str') { let v = t.v.slice(); while (this.peek().t === 'str') v = v.concat(this.next().v); return { n: 'str', v, loc: t.loc }; }
      if (t.t === 'id') {
        if (this.enums.has(t.v)) return { n: 'num', v: this.enums.get(t.v), ty: TY.int, loc: t.loc };
        return { n: 'id', name: t.v, loc: t.loc };
      }
      if (t.t === 'p' && t.v === '(') { const e = this.parseExpr(); this.expect(')', 'pour fermer la parenthèse'); return e; }
      if (t.t === 'eof') throw new CError('syntax', 'expression attendue, mais le code se termine ici', t.loc);
      throw new CError('syntax', 'expression attendue, trouvé « ' + tokStr(t) + ' »', t.loc);
    }
  }
  const BINPREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  function tokStr(t) { return t.t === 'str' ? '"…"' : t.t === 'eof' ? 'fin du code' : String(t.v); }
  function where(loc) { return loc ? (loc.seg ? loc.seg + ', ' : '') + 'ligne ' + loc.line : ''; }

  function layout(st, fields) {
    let off = 0, align = 1, size = 0;
    const flat = [];
    for (const f of fields) {
      const a = f.type.align || 1; align = Math.max(align, a);
      if (st.union) { f.off = 0; size = Math.max(size, f.type.size); }
      else { off = Math.ceil(off / a) * a; f.off = off; off += f.type.size; }
      if (f.name === null && f.type.k === 'struct') for (const g of f.type.fields) flat.push({ name: g.name, type: g.type, off: f.off + g.off });
      else flat.push(f);
    }
    if (!st.union) size = off;
    st.fields = flat; st.align = align; st.size = Math.ceil(size / align) * align || 0;
  }

  /* ---------------- machine ---------------- */
  const NULLP = Object.freeze({ b: 0, o: 0 });
  const WILD = Object.freeze({ b: -1, o: 0 });
  const BRK = { brk: 1 }, CONT = { cont: 1 };
  const ADDR_BASE = 0x55aa0000;

  class Machine {
    constructor(prog, io) {
      this.prog = prog; this.io = io;
      this.blocks = new Map(); this.nextId = 1;
      this.globalScope = { vars: new Map(), parent: null, blocks: [] };
      this.steps = 0; this.maxSteps = io.maxSteps || 3000000; this.depth = 0;
      this.out = ''; this.warnings = []; this.warnSet = new Set(); this.statics = new Map(); this.strs = new Map();
      this.builtins = makeBuiltins(this);
      this.fnIds = new Map(); this.frames = [];
    }
    warn(msg, loc) { const k = msg + where(loc); if (this.warnSet.has(k)) return; this.warnSet.add(k); this.warnings.push({ msg, loc }); }
    fail(kind, msg, loc) { const e = new CError(kind, msg, loc); e.trace = this.frames.slice().reverse(); throw e; }

    alloc(size, kind, info) {
      const b = { id: this.nextId++, size, cells: new Map(), kind, zero: false, ro: false, freed: false, dead: false, ...info };
      this.blocks.set(b.id, b); return b;
    }
    blkDesc(b) {
      if (b.kind === 'heap') return 'bloc de ' + b.size + ' octets alloué par ' + (b.fn || 'malloc') + ' (' + where(b.loc) + ')';
      if (b.kind === 'str') return 'chaîne littérale';
      if (b.kind === 'temp') return 'valeur temporaire';
      return (b.kind === 'stack' ? 'variable locale' : 'variable') + ' « ' + b.name + ' » (' + b.size + ' octets, déclarée ' + where(b.loc) + ')';
    }
    check(p, size, loc, write) {
      if (p.f) this.fail('memory', 'accès mémoire à travers un pointeur de fonction', loc);
      if (p.b === 0) this.fail('memory', 'Segmentation fault : déréférencement d\'un pointeur NULL' + (p.o ? ' (NULL + ' + p.o + ')' : ''), loc);
      if (p.b === -1) this.fail('memory', 'Segmentation fault : utilisation d\'un pointeur non initialisé (sa valeur est indéterminée)', loc);
      const b = this.blocks.get(p.b);
      if (!b) this.fail('memory', 'Segmentation fault : adresse invalide', loc);
      if (b.freed) this.fail('memory', 'Accès après free (use after free) : ' + this.blkDesc(b) + ', libéré ' + where(b.freedLoc), loc);
      if (b.dead) this.fail('memory', 'Pointeur pendant (dangling pointer) : la ' + this.blkDesc(b) + ' n\'existe plus, sa portée est terminée', loc);
      if (p.o < 0 || p.o + size > b.size) this.fail('memory', 'Accès hors limites : ' + size + ' octet(s) à l\'offset ' + p.o + ' d\'un ' + this.blkDesc(b).replace(/^variable/, 'objet : variable'), loc);
      if (write && b.ro) this.fail('memory', 'Écriture dans une chaîne littérale (mémoire en lecture seule)', loc);
      return b;
    }
    clearRange(b, off, size) {
      for (let k = off - 7; k < off + size; k++) {
        const c = b.cells.get(k);
        if (c && k + c.size > off) b.cells.delete(k);
      }
    }
    writeScalar(p, t, v, loc) {
      const b = this.check(p, t.size, loc, true);
      this.clearRange(b, p.o, t.size);
      b.cells.set(p.o, { size: t.size, v, k: t.k === 'ptr' ? 'p' : t.k === 'flt' ? 'f' : 'i' });
    }
    byteAt(b, off) {
      for (let k = off; k > off - 8; k--) {
        const c = b.cells.get(k);
        if (c && k + c.size > off) {
          if (c.k === 'i') { const big = BigInt.asUintN(64, BigInt(Math.trunc(c.v))); return Number((big >> BigInt(8 * (off - k))) & 255n); }
          if (c.k === 'p') return (c.v.b === 0 && !c.v.f) ? 0 : 'p';
          return 'f';
        }
      }
      return b.zero ? 0 : undefined;
    }
    readScalar(p, t, loc) {
      const b = this.check(p, t.size, loc, false);
      const c = b.cells.get(p.o);
      if (c && c.size === t.size) {
        if (t.k === 'ptr') return c.k === 'p' ? c.v : this.intToPtr(c.v);
        if (t.k === 'flt') return c.k === 'f' ? c.v : Number(c.v);
        if (c.k === 'p') return convInt(this.ptrToInt(c.v), t);
        return convInt(c.k === 'f' ? Math.trunc(c.v) : c.v, t);
      }
      let big = 0n, uninit = false;
      for (let i = 0; i < t.size; i++) {
        const by = this.byteAt(b, p.o + i);
        if (by === undefined) { uninit = true; continue; }
        if (typeof by !== 'number') this.fail('memory', 'lecture partielle d\'un pointeur ou d\'un flottant (réinterprétation non prise en charge)', loc);
        big |= BigInt(by) << BigInt(8 * i);
      }
      if (uninit) {
        this.warn('Lecture d\'une valeur non initialisée (' + this.blkDesc(b) + ')', loc);
        return t.k === 'ptr' ? WILD : t.k === 'flt' ? 0 : convInt(0, t);
      }
      if (t.k === 'ptr') return big === 0n ? NULLP : this.intToPtr(Number(big));
      if (t.k === 'flt') return 0;
      return convInt(Number(BigInt.asIntN(64, big)), t);
    }
    copyBytes(dst, src, size, loc) {
      const sb = this.check(src, size, loc, false);
      const db = this.check(dst, size, loc, true);
      const cells = [];
      for (const [k, c] of sb.cells) if (k >= src.o && k + c.size <= src.o + size) cells.push([k - src.o, c]);
      const covered = new Uint8Array(size);
      for (const [k, c] of cells) for (let i = 0; i < c.size; i++) covered[k + i] = 1;
      this.clearRange(db, dst.o, size);
      for (const [k, c] of cells) db.cells.set(dst.o + k, { ...c });
      for (let i = 0; i < size; i++) if (!covered[i]) {
        const by = sb.zero ? 0 : this.byteAt(sb, src.o + i);
        if (typeof by === 'number') db.cells.set(dst.o + i, { size: 1, v: by, k: 'i' });
      }
    }
    ptrToInt(p) {
      if (p.f) { if (!this.fnIds.has(p.f)) this.fnIds.set(p.f, this.fnIds.size + 1); return 0x401000 + this.fnIds.get(p.f) * 16; }
      if (p.b === 0) return p.o;
      if (p.b === -1) return 0xbebebebe;
      return ADDR_BASE + p.b * 0x1000 + p.o;
    }
    intToPtr(n) {
      n = Number(n);
      if (n === 0) return NULLP;
      for (const [f, id] of this.fnIds) if (0x401000 + id * 16 === n) return { f };
      const b = Math.floor((n - ADDR_BASE) / 0x1000), o = n - ADDR_BASE - b * 0x1000;
      if (this.blocks.has(b)) return { b, o };
      return { b: -2, o: 0 };
    }

    step(loc) { if (++this.steps > this.maxSteps) this.fail('limit', 'Trop d\'instructions exécutées : boucle infinie ? (par exemple une liste devenue circulaire, ou un pointeur qui n\'avance pas)', loc); }

    lookup(name, sc) {
      for (let s = sc; s; s = s.parent) { const v = s.vars.get(name); if (v) return v; }
      return null;
    }
    fnRef(name) { return this.prog.funcs.get(name) || this.builtins[name] || null; }

    /* ---- type helpers ---- */
    typeOf(node, sc) {
      const q = this.quiet; this.quiet = true;
      const save = this.warnings.length;
      try {
        if (node.n === 'str') return arrOf(TY.char, node.v.length + 1);
        if (isLvalNode(node)) { const l = this.lv(node, sc); return l.t; }
        return this.rv(node, sc).t;
      } finally { this.quiet = q; this.warnings.length = save; }
    }

    /* ---- lvalues ---- */
    lv(node, sc) {
      switch (node.n) {
        case 'id': {
          const v = this.lookup(node.name, sc);
          if (!v) {
            if (this.fnRef(node.name)) this.fail('type', '« ' + node.name + ' » est une fonction, pas une variable', node.loc);
            this.fail('type', 'identifiant « ' + node.name + ' » non déclaré', node.loc);
          }
          return { t: v.t, p: v.p };
        }
        case 'unary': {
          if (node.op !== '*') break;
          const r = this.rv(node.e, sc);
          if (!isPtr(r.t)) this.fail('type', 'l\'opérateur * s\'applique à un pointeur, pas à ' + typeName(r.t), node.loc);
          if (r.t.to.k === 'void' && !this.quiet) this.fail('type', 'déréférencement d\'un void * : castez d\'abord vers le bon type, par exemple *(int *)p', node.loc);
          return { t: r.t.to, p: r.v };
        }
        case 'index': {
          let a = this.rv(node.a, sc), i = this.rv(node.i, sc);
          if (!isPtr(a.t) && isPtr(i.t)) [a, i] = [i, a];
          if (!isPtr(a.t)) this.fail('type', 'l\'indexation [] s\'applique à un tableau ou un pointeur, pas à ' + typeName(a.t), node.loc);
          if (!isInt(i.t)) this.fail('type', 'l\'indice d\'un tableau doit être un entier', node.loc);
          if (a.t.to.k === 'void') this.fail('type', 'indexation d\'un void *', node.loc);
          return { t: a.t.to, p: ptrAdd(a.v, i.v * a.t.to.size) };
        }
        case 'member': case 'arrow': {
          let base, st;
          if (node.n === 'member') {
            if (isLvalNode(node.e)) { const l = this.lv(node.e, sc); base = l.p; st = l.t; }
            else { const r = this.rv(node.e, sc); base = r.v; st = r.t; }
            if (st.k !== 'struct') this.fail('type', 'l\'opérateur . s\'applique à une structure, pas à ' + typeName(st) + (isPtr(st) && st.to.k === 'struct' ? ' : utilisez -> avec un pointeur' : ''), node.loc);
          } else {
            const r = this.rv(node.e, sc);
            if (r.t.k === 'struct') this.fail('type', 'l\'opérateur -> s\'applique à un pointeur ; « ' + exprStr(node.e) + ' » est une structure : utilisez .', node.loc);
            if (!isPtr(r.t) || r.t.to.k !== 'struct') this.fail('type', 'l\'opérateur -> s\'applique à un pointeur vers une structure, pas à ' + typeName(r.t), node.loc);
            base = r.v; st = r.t.to;
          }
          if (!st.fields) this.fail('type', 'la structure ' + typeName(st) + ' est incomplète (déclarée mais jamais définie)', node.loc);
          const f = st.fields.find((x) => x.name === node.f);
          if (!f) this.fail('type', typeName(st) + ' n\'a pas de champ « ' + node.f + ' » (champs : ' + st.fields.map((x) => x.name).join(', ') + ')', node.loc);
          return { t: f.type, p: ptrAdd(base, f.off) };
        }
      }
      this.fail('type', 'cette expression n\'est pas une lvalue (on ne peut pas y affecter ni prendre son adresse)', node.loc);
    }
    load(l, loc) {
      if (l.t.k === 'arr') return { t: ptrTo(l.t.of), v: l.p };
      if (l.t.k === 'struct') { if (!this.quiet) this.check(l.p, l.t.size, loc, false); return { t: l.t, v: l.p }; }
      if (l.t.k === 'fn') return { t: ptrTo(l.t), v: l.p };
      if (l.t.k === 'void') this.fail('type', 'utilisation d\'une valeur de type void', loc);
      if (this.quiet && (l.p.b <= 0 || l.p.f)) return { t: l.t, v: l.t.k === 'ptr' ? WILD : 0 };
      return { t: l.t, v: this.readScalar(l.p, l.t, loc) };
    }
    store(l, r, loc) {
      if (l.t.k === 'arr') this.fail('type', 'on ne peut pas affecter un tableau entier (copiez élément par élément ou avec memcpy)', loc);
      if (l.t.k === 'struct') {
        if (r.t.k !== 'struct' || r.t !== l.t) this.fail('type', 'affectation de ' + typeName(r.t) + ' à ' + typeName(l.t), loc);
        this.copyBytes(l.p, r.v, l.t.size, loc); return r;
      }
      const v = this.conv(r, l.t, loc, 'affectation');
      this.writeScalar(l.p, l.t, v, loc);
      return { t: l.t, v };
    }

    conv(r, t, loc, ctx) {
      if (t.k === 'void') return undefined;
      if (t.k === 'int') {
        if (t === TY.bool) return truthy(r) ? 1 : 0;
        if (r.t.k === 'int') return convInt(r.v, t);
        if (r.t.k === 'flt') return convInt(Math.trunc(r.v), t);
        if (r.t.k === 'ptr') { if (ctx !== 'cast') this.warn('conversion d\'un pointeur en entier sans cast (' + ctx + ')', loc); return convInt(this.ptrToInt(r.v), t); }
      }
      if (t.k === 'flt') { if (isArith(r.t)) return Number(r.v); }
      if (t.k === 'ptr') {
        if (r.t.k === 'ptr') {
          if (ctx !== 'cast' && !ptrCompat(r.t, t)) this.warn('types de pointeurs incompatibles (' + ctx + ') : ' + typeName(r.t) + ' vers ' + typeName(t), loc);
          return r.v;
        }
        if (r.t.k === 'int') {
          if (r.v === 0) return NULLP;
          if (ctx !== 'cast') this.warn('conversion d\'un entier en pointeur sans cast (' + ctx + ')', loc);
          return this.intToPtr(r.v);
        }
      }
      if (t.k === 'struct' && r.t === t) return r.v;
      this.fail('type', 'conversion impossible de ' + typeName(r.t) + ' vers ' + typeName(t) + (ctx ? ' (' + ctx + ')' : ''), loc);
    }

    /* ---- rvalues ---- */
    rv(node, sc) {
      switch (node.n) {
        case 'num': return { t: node.ty, v: node.v };
        case 'str': {
          let b = this.strs.get(node);
          if (!b) {
            b = this.alloc(node.v.length + 1, 'str', {}); node.v.forEach((c, i) => b.cells.set(i, { size: 1, v: c > 127 ? c - 256 : c, k: 'i' }));
            b.cells.set(node.v.length, { size: 1, v: 0, k: 'i' }); b.ro = true; this.strs.set(node, b);
          }
          return { t: ptrTo(TY.char), v: { b: b.id, o: 0 } };
        }
        case 'id': {
          const v = this.lookup(node.name, sc);
          if (v) return this.load({ t: v.t, p: v.p }, node.loc);
          const f = this.fnRef(node.name);
          if (f) return { t: ptrTo(f.type || fnType(TY.int, null, true)), v: { f } };
          this.fail('type', 'identifiant « ' + node.name + ' » non déclaré' + hint(node.name), node.loc);
        }
        case 'unary': {
          if (node.op === '&') {
            if (node.e.n === 'id' && !this.lookup(node.e.name, sc)) { const f = this.fnRef(node.e.name); if (f) return { t: ptrTo(f.type), v: { f } }; }
            if (node.e.n === 'unary' && node.e.op === '*') { const r = this.rv(node.e.e, sc); return r; }
            const l = this.lv(node.e, sc); return { t: ptrTo(l.t), v: l.p };
          }
          if (node.op === '*') {
            const r = this.rv(node.e, sc);
            if (isPtr(r.t) && r.t.to.k === 'fn') return r;
            return this.load(this.lv(node, sc), node.loc);
          }
          const r = this.rv(node.e, sc);
          if (node.op === '!') return { t: TY.int, v: truthy(r, this, node.loc) ? 0 : 1 };
          if (!isArith(r.t)) this.fail('type', 'l\'opérateur ' + node.op + ' s\'applique à un nombre, pas à ' + typeName(r.t), node.loc);
          const t = r.t.k === 'flt' ? r.t : promote(r.t);
          if (node.op === '+') return { t, v: r.v };
          if (node.op === '-') return { t, v: t.k === 'flt' ? -r.v : convInt(-r.v, t) };
          if (node.op === '~') { if (t.k !== 'int') this.fail('type', '~ s\'applique à un entier', node.loc); return { t, v: convInt(t.size === 8 ? Number(BigInt.asIntN(64, ~BigInt(Math.trunc(r.v)))) : ~r.v, t) }; }
          break;
        }
        case 'index': case 'member': case 'arrow': return this.load(this.lv(node, sc), node.loc);
        case 'sizeoft': return { t: TY.ulong, v: this.sizeOf(node.ty, node.loc) };
        case 'sizeofe': return { t: TY.ulong, v: this.sizeOf(this.typeOf(node.e, sc), node.loc) };
        case 'cast': {
          const r = this.rv(node.e, sc);
          if (node.ty.k === 'void') return { t: TY.void, v: undefined };
          if (node.ty.k === 'struct' || node.ty.k === 'arr') this.fail('type', 'cast vers ' + typeName(node.ty) + ' impossible', node.loc);
          return { t: node.ty, v: this.conv(r, node.ty, node.loc, 'cast') };
        }
        case 'preinc': case 'postinc': {
          const l = this.lv(node.e, sc); const cur = this.load(l, node.loc);
          let nv;
          if (isPtr(cur.t)) nv = ptrAdd(cur.v, (node.op === '++' ? 1 : -1) * this.elemSize(cur.t, node.loc));
          else if (isArith(cur.t)) nv = cur.t.k === 'flt' ? cur.v + (node.op === '++' ? 1 : -1) : convInt(cur.v + (node.op === '++' ? 1 : -1), cur.t);
          else this.fail('type', node.op + ' sur ' + typeName(cur.t), node.loc);
          this.writeScalar(l.p, l.t, nv, node.loc);
          return node.n === 'preinc' ? { t: cur.t, v: nv } : cur;
        }
        case 'assign': {
          if (node.op === '=') {
            const l = this.lv(node.l, sc); const r = this.rv(node.r, sc);
            return this.store(l, r, node.loc);
          }
          const l = this.lv(node.l, sc); const cur = this.load(l, node.loc); const r = this.rv(node.r, sc);
          const res = this.binop(node.op.slice(0, -1), cur, r, node.loc);
          return this.store(l, res, node.loc);
        }
        case 'bin': {
          if (node.op === '&&') { const a = this.rv(node.l, sc); if (!truthy(a, this, node.loc)) return { t: TY.int, v: 0 }; return { t: TY.int, v: truthy(this.rv(node.r, sc), this, node.loc) ? 1 : 0 }; }
          if (node.op === '||') { const a = this.rv(node.l, sc); if (truthy(a, this, node.loc)) return { t: TY.int, v: 1 }; return { t: TY.int, v: truthy(this.rv(node.r, sc), this, node.loc) ? 1 : 0 }; }
          const a = this.rv(node.l, sc), b = this.rv(node.r, sc);
          return this.binop(node.op, a, b, node.loc);
        }
        case 'cond': {
          const c = truthy(this.rv(node.c, sc), this, node.loc);
          const r = this.rv(c ? node.a : node.b, sc);
          return r;
        }
        case 'comma': this.rv(node.l, sc); return this.rv(node.r, sc);
        case 'call': return this.call(node, sc);
        case 'initlist': this.fail('type', 'liste d\'initialisation { ... } inattendue ici', node.loc);
      }
      this.fail('type', 'expression non prise en charge', node.loc);
    }
    elemSize(pt, loc) {
      if (pt.to.k === 'void') this.fail('type', 'arithmétique sur un void * : castez d\'abord vers un pointeur typé', loc);
      if (pt.to.k === 'fn') this.fail('type', 'arithmétique sur un pointeur de fonction', loc);
      if (pt.to.k === 'struct' && !pt.to.fields) this.fail('type', 'arithmétique sur un pointeur vers une structure incomplète', loc);
      return pt.to.size;
    }
    sizeOf(t, loc) {
      if (t.k === 'void') this.fail('type', 'sizeof(void) n\'a pas de sens', loc);
      if (t.k === 'fn') this.fail('type', 'sizeof d\'une fonction n\'a pas de sens', loc);
      if (t.k === 'struct' && !t.fields) this.fail('type', 'sizeof d\'une structure incomplète', loc);
      return t.size;
    }
    binop(op, a, b, loc) {
      // pointer arithmetic
      if (op === '+' || op === '-') {
        if (isPtr(a.t) && isInt(b.t)) return { t: a.t, v: ptrAdd(a.v, (op === '+' ? 1 : -1) * b.v * this.elemSize(a.t, loc)) };
        if (op === '+' && isInt(a.t) && isPtr(b.t)) return { t: b.t, v: ptrAdd(b.v, a.v * this.elemSize(b.t, loc)) };
        if (op === '-' && isPtr(a.t) && isPtr(b.t)) {
          if (a.v.b !== b.v.b) this.fail('memory', 'soustraction de deux pointeurs qui ne pointent pas dans le même tableau', loc);
          return { t: TY.long, v: Math.trunc((a.v.o - b.v.o) / this.elemSize(a.t, loc)) };
        }
      }
      if (['==', '!=', '<', '>', '<=', '>='].includes(op) && (isPtr(a.t) || isPtr(b.t))) {
        const pa = isPtr(a.t) ? a.v : (a.v === 0 ? NULLP : null), pb = isPtr(b.t) ? b.v : (b.v === 0 ? NULLP : null);
        if (!pa || !pb) this.fail('type', 'comparaison entre un pointeur et un entier', loc);
        if (pa.b === -1 || pb.b === -1) this.warn('comparaison avec un pointeur non initialisé', loc);
        const x = this.ptrToInt(pa), y = this.ptrToInt(pb);
        const v = op === '==' ? x === y : op === '!=' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y;
        return { t: TY.int, v: v ? 1 : 0 };
      }
      if (!isArith(a.t) || !isArith(b.t)) this.fail('type', 'opérateur ' + op + ' impossible entre ' + typeName(a.t) + ' et ' + typeName(b.t), loc);
      const t = (op === '<<' || op === '>>') ? promote(a.t) : arithType(a.t, b.t);
      if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
        let x = a.v, y = b.v; if (t.k === 'int') { x = convInt(x, t); y = convInt(y, t); }
        const v = op === '==' ? x === y : op === '!=' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y;
        return { t: TY.int, v: v ? 1 : 0 };
      }
      if (t.k === 'flt') {
        const x = a.v, y = b.v; let v;
        switch (op) { case '+': v = x + y; break; case '-': v = x - y; break; case '*': v = x * y; break; case '/': v = x / y; break; default: this.fail('type', 'opérateur ' + op + ' impossible sur des flottants', loc); }
        return { t, v };
      }
      const x = convInt(a.v, t), y = (op === '<<' || op === '>>') ? b.v : convInt(b.v, t); let v;
      const big = t.size === 8;
      switch (op) {
        case '+': v = x + y; break;
        case '-': v = x - y; break;
        case '*': v = big ? Number(BigInt.asIntN(64, BigInt(Math.trunc(x)) * BigInt(Math.trunc(y)))) : (t.signed ? Math.imul(x, y) : Math.imul(x, y) >>> 0); break;
        case '/': if (y === 0) this.fail('runtime', 'Division par zéro (SIGFPE)', loc); v = Math.trunc(x / y); break;
        case '%': if (y === 0) this.fail('runtime', 'Modulo par zéro (SIGFPE)', loc); v = x % y; break;
        case '&': v = big ? Number(BigInt.asIntN(64, BigInt(x) & BigInt(y))) : x & y; break;
        case '|': v = big ? Number(BigInt.asIntN(64, BigInt(x) | BigInt(y))) : x | y; break;
        case '^': v = big ? Number(BigInt.asIntN(64, BigInt(x) ^ BigInt(y))) : x ^ y; break;
        case '<<': v = big ? Number(BigInt.asIntN(64, BigInt(x) << BigInt(y))) : x << y; break;
        case '>>': v = big ? Number(BigInt(x) >> BigInt(y)) : (t.signed ? x >> y : x >>> y); break;
        default: this.fail('type', 'opérateur ' + op + ' inconnu', loc);
      }
      return { t, v: convInt(v, t) };
    }

    call(node, sc) {
      this.step(node.loc);
      let f = null, fname = exprStr(node.fn);
      if (node.fn.n === 'id' && !this.lookup(node.fn.name, sc)) {
        f = this.fnRef(node.fn.name);
        if (!f) {
          if (this.prog.protos.has(node.fn.name)) this.fail('type', 'la fonction « ' + node.fn.name + ' » est déclarée mais jamais définie (référence indéfinie à l\'édition de liens)', node.loc);
          this.fail('type', 'fonction « ' + node.fn.name + ' » non déclarée' + hint(node.fn.name), node.loc);
        }
      } else {
        const r = this.rv(node.fn, sc);
        if (!isPtr(r.t) || r.t.to.k !== 'fn') this.fail('type', '« ' + fname + ' » n\'est pas une fonction ni un pointeur de fonction (type ' + typeName(r.t) + ')', node.loc);
        if (r.v.b === 0 && !r.v.f) this.fail('memory', 'Segmentation fault : appel à travers un pointeur de fonction NULL (« ' + fname + ' »)', node.loc);
        if (!r.v.f) this.fail('memory', 'Segmentation fault : appel à travers un pointeur de fonction invalide ou non initialisé (« ' + fname + ' »)', node.loc);
        f = r.v.f;
      }
      const args = node.args.map((a) => this.rv(a, sc));
      if (f.builtin) return f.impl(args, node.loc, node);
      return this.callUser(f, args, node.loc);
    }
    callUser(f, args, loc) {
      const ps = f.params;
      if (f.type.params && args.length !== ps.length) this.fail('type', '« ' + f.name + ' » attend ' + ps.length + ' argument(s), ' + args.length + ' donné(s)', loc);
      if (++this.depth > 800) this.fail('runtime', 'Débordement de pile (stack overflow) : récursion infinie dans « ' + f.name + ' » ?', loc);
      const scope = { vars: new Map(), parent: this.globalScope, blocks: [] };
      const fnLoc = f.loc;
      ps.forEach((p, i) => {
        const b = this.alloc(p.type.size, 'stack', { name: p.name, loc: fnLoc });
        scope.blocks.push(b);
        const ptr = { b: b.id, o: 0 };
        const a = args[i];
        if (p.type.k === 'struct') { if (a.t !== p.type) this.fail('type', 'argument ' + (i + 1) + ' de « ' + f.name + ' » : ' + typeName(a.t) + ' au lieu de ' + typeName(p.type), loc); this.copyBytes(ptr, a.v, p.type.size, loc); }
        else this.writeScalar(ptr, p.type, this.conv(a, p.type, loc, 'argument ' + (i + 1) + ' de « ' + f.name + ' »'), loc);
        scope.vars.set(p.name, { t: p.type, p: ptr });
      });
      let res;
      this.frames.push({ fn: f.name, from: loc });
      let out;
      try { res = this.execBlockBody(f.body.body, scope); out = this.finishCall(f, res); }
      finally { for (const b of scope.blocks) b.dead = true; this.depth--; }
      this.frames.pop();
      return out;
    }
    finishCall(f, res) {
      const rt = f.type.ret;
      if (res && res.ret) {
        if (rt.k === 'void') { if (res.ret.val) this.fail('type', '« ' + f.name + ' » renvoie void mais return donne une valeur', res.ret.loc); return { t: TY.void, v: undefined }; }
        if (!res.ret.val) this.fail('type', '« ' + f.name + ' » doit renvoyer une valeur de type ' + typeName(rt), res.ret.loc);
        const r = res.ret.val;
        if (rt.k === 'struct') {
          if (r.t !== rt) this.fail('type', 'return de ' + typeName(r.t) + ' dans une fonction qui renvoie ' + typeName(rt), res.ret.loc);
          const tb = this.alloc(rt.size, 'temp', {}); const tp = { b: tb.id, o: 0 };
          this.copyBytes(tp, r.v, rt.size, res.ret.loc); return { t: rt, v: tp };
        }
        return { t: rt, v: this.conv(r, rt, res.ret.loc, 'return de « ' + f.name + ' »') };
      }
      if (rt.k !== 'void') {
        if (f.name === 'main') return { t: TY.int, v: 0 };
        this.warn('la fonction « ' + f.name + ' » se termine sans return alors qu\'elle doit renvoyer ' + typeName(rt), f.loc);
        return { t: rt, v: rt.k === 'ptr' ? WILD : 0 };
      }
      return { t: TY.void, v: undefined };
    }

    /* ---- statements ---- */
    execBlockBody(stmts, scope) {
      for (let i = 0; i < stmts.length; i++) {
        const r = this.exec(stmts[i], scope);
        if (r) return r;
      }
      return undefined;
    }
    exec(s, sc) {
      this.step(s.loc);
      switch (s.n) {
        case 'empty': case 'case': case 'default': return;
        case 'expr': this.rv(s.e, sc); return;
        case 'decl': for (const v of s.vars) this.declare(v, sc, false); return;
        case 'block': {
          const scope = { vars: new Map(), parent: sc, blocks: [] };
          try { return this.execBlockBody(s.body, scope); }
          finally { for (const b of scope.blocks) b.dead = true; }
        }
        case 'if': if (truthy(this.rv(s.c, sc), this, s.c.loc)) return this.exec(s.th, sc); if (s.el) return this.exec(s.el, sc); return;
        case 'while':
          while (truthy(this.rv(s.c, sc), this, s.c.loc)) {
            const r = this.exec(s.body, sc); if (r === BRK) break; if (r && r !== CONT) return r; this.step(s.loc);
          }
          return;
        case 'do':
          do { const r = this.exec(s.body, sc); if (r === BRK) break; if (r && r !== CONT) return r; this.step(s.loc); } while (truthy(this.rv(s.c, sc), this, s.c.loc));
          return;
        case 'for': {
          const scope = { vars: new Map(), parent: sc, blocks: [] };
          try {
            if (s.init) this.exec(s.init, scope);
            while (!s.c || truthy(this.rv(s.c, scope), this, s.c.loc)) {
              const r = this.exec(s.body, scope); if (r === BRK) break; if (r && r !== CONT) return r;
              if (s.step) this.rv(s.step, scope);
              this.step(s.loc);
            }
          } finally { for (const b of scope.blocks) b.dead = true; }
          return;
        }
        case 'switch': {
          const v = this.rv(s.c, sc);
          if (!isInt(v.t)) this.fail('type', 'switch attend un entier', s.loc);
          if (s.body.n !== 'block') return;
          const body = s.body.body; let start = body.findIndex((x) => x.n === 'case' && x.v === v.v);
          if (start < 0) start = body.findIndex((x) => x.n === 'default');
          if (start < 0) return;
          const scope = { vars: new Map(), parent: sc, blocks: [] };
          try {
            for (let i = start; i < body.length; i++) { const r = this.exec(body[i], scope); if (r === BRK) break; if (r) return r; }
          } finally { for (const b of scope.blocks) b.dead = true; }
          return;
        }
        case 'break': return BRK;
        case 'continue': return CONT;
        case 'return': return { ret: { val: s.e ? this.rv(s.e, sc) : null, loc: s.loc } };
      }
      this.fail('type', 'instruction non prise en charge', s.loc);
    }
    declare(v, sc, isGlobal) {
      if (v.extern) return;
      let t = v.type;
      if (sc.vars.has(v.name)) this.fail('type', 'redéclaration de « ' + v.name + ' » dans la même portée', v.loc);
      if (t.k === 'arr' && t.n == null) {
        if (!v.init) this.fail('type', 'taille du tableau « ' + v.name + ' » inconnue', v.loc);
        const n = v.init.n === 'str' ? v.init.v.length + 1 : v.init.n === 'initlist' ? v.init.items.length : null;
        if (n == null) this.fail('type', 'initialisation invalide du tableau « ' + v.name + ' »', v.loc);
        t = arrOf(t.of, n);
      }
      if (t.k === 'void') this.fail('type', 'variable « ' + v.name + ' » de type void', v.loc);
      if (t.k === 'struct' && !t.fields) this.fail('type', 'variable « ' + v.name + ' » de type incomplet ' + typeName(t), v.loc);
      if (v.isStatic && !isGlobal) {
        let st = this.statics.get(v);
        if (!st) {
          const b = this.alloc(t.size, 'global', { name: v.name, loc: v.loc }); b.zero = true;
          st = { t, p: { b: b.id, o: 0 } }; this.statics.set(v, st);
          if (v.init) this.initAt(st.p, t, v.init, sc, v.loc);
        }
        sc.vars.set(v.name, st); return;
      }
      const b = this.alloc(t.size, isGlobal ? 'global' : 'stack', { name: v.name, loc: v.loc });
      if (isGlobal) b.zero = true; else sc.blocks.push(b);
      const p = { b: b.id, o: 0 };
      sc.vars.set(v.name, { t, p });
      if (v.init) {
        if (v.init.n === 'initlist' || (t.k === 'arr' && v.init.n === 'str')) b.zero = true;
        this.initAt(p, t, v.init, sc, v.loc);
      }
    }
    initAt(p, t, init, sc, loc) {
      if (t.k === 'arr') {
        if (init.n === 'str' && isInt(t.of) && t.of.size === 1) {
          if (init.v.length > t.n) this.fail('type', 'chaîne trop longue pour le tableau', init.loc);
          init.v.forEach((c, i) => this.writeScalar(ptrAdd(p, i), t.of, c > 127 ? c - 256 : c, init.loc));
          if (init.v.length < t.n) this.writeScalar(ptrAdd(p, init.v.length), t.of, 0, init.loc);
          return;
        }
        if (init.n !== 'initlist') this.fail('type', 'un tableau s\'initialise avec { ... }', init.loc);
        let idx = 0;
        for (const it of init.items) {
          if (it.desig && it.desig.index) idx = this.rv(it.desig.index, sc).v;
          if (idx >= t.n) this.fail('type', 'trop d\'éléments dans l\'initialisation du tableau (taille ' + t.n + ')', it.init.loc);
          this.initAt(ptrAdd(p, idx * t.of.size), t.of, it.init, sc, loc); idx++;
        }
        return;
      }
      if (t.k === 'struct') {
        if (init.n !== 'initlist') { const r = this.rv(init, sc); return this.store({ t, p }, r, init.loc); }
        let fi = 0;
        for (const it of init.items) {
          if (it.desig && it.desig.field) { fi = t.fields.findIndex((f) => f.name === it.desig.field); if (fi < 0) this.fail('type', typeName(t) + ' n\'a pas de champ « ' + it.desig.field + ' »', it.desig.tok.loc); }
          const f = t.fields[fi];
          if (!f) this.fail('type', 'trop de valeurs dans l\'initialisation de ' + typeName(t) + ' (' + t.fields.length + ' champs)', it.init.loc);
          this.initAt(ptrAdd(p, f.off), f.type, it.init, sc, loc);
          if (t.union) break; fi++;
        }
        return;
      }
      if (init.n === 'initlist') { if (init.items.length) this.initAt(p, t, init.items[0].init, sc, loc); return; }
      const r = this.rv(init, sc);
      this.store({ t, p }, r, init.loc);
    }

    run() {
      for (const g of this.prog.globals) this.declare(g, this.globalScope, true);
      const main = this.prog.funcs.get('main');
      if (!main) this.fail('type', 'pas de fonction main', null);
      let code = 0;
      try {
        const r = this.callUser(main, main.params.length ? [{ t: TY.int, v: 1 }, { t: ptrTo(ptrTo(TY.char)), v: NULLP }] : [], main.loc);
        code = r.v || 0;
      } catch (e) { if (e instanceof ExitSignal) code = e.code; else throw e; }
      return code;
    }
    leaks() {
      const out = [];
      for (const b of this.blocks.values()) if (b.kind === 'heap' && !b.freed) out.push({ size: b.size, loc: b.loc, fn: b.fn });
      return out;
    }
  }

  function isLvalNode(n) { return n.n === 'id' || n.n === 'index' || n.n === 'member' || n.n === 'arrow' || (n.n === 'unary' && n.op === '*'); }
  function ptrAdd(p, n) { if (p.f) return p; if (p.b === -1) return p; return { b: p.b, o: p.o + n }; }
  function truthy(r, m, loc) {
    if (r.t.k === 'ptr') { if (r.v.b === -1 && m) m.warn('condition sur un pointeur non initialisé', loc); return !!(r.v.f || r.v.b !== 0 || r.v.o !== 0); }
    if (r.t.k === 'struct') throw new CError('type', 'une structure ne peut pas servir de condition', loc);
    if (r.t.k === 'void') throw new CError('type', 'une expression void ne peut pas servir de condition', loc);
    return r.v !== 0;
  }
  function convInt(v, t) {
    v = Math.trunc(Number(v)); if (!isFinite(v)) v = 0;
    if (t === TY.bool) return v ? 1 : 0;
    switch (t.size) {
      case 1: return t.signed ? (v << 24) >> 24 : v & 255;
      case 2: return t.signed ? (v << 16) >> 16 : v & 65535;
      case 4: return t.signed ? v | 0 : v >>> 0;
      default: if (Math.abs(v) < 2 ** 53) return (!t.signed && v < 0) ? v + 2 ** 64 : v; return Number(t.signed ? BigInt.asIntN(64, BigInt(v)) : BigInt.asUintN(64, BigInt(v)));
    }
  }
  function promote(t) { return t.k === 'int' && t.size < 4 ? TY.int : t; }
  function arithType(a, b) {
    if (a.k === 'flt' || b.k === 'flt') return TY.double;
    a = promote(a); b = promote(b);
    if (a.size !== b.size) return a.size > b.size ? a : b;
    if (!a.signed) return a; if (!b.signed) return b; return a;
  }
  function ptrCompat(a, b) {
    const x = a.to, y = b.to;
    if (x.k === 'void' || y.k === 'void') return true;
    if (x === y) return true;
    if (x.k === 'ptr' && y.k === 'ptr') return ptrCompat(x, y);
    if (x.k === 'int' && y.k === 'int') return x.size === y.size && x.signed === y.signed;
    if (x.k === 'fn' && y.k === 'fn') return true;
    if (x.k === 'arr' && y.k === 'arr') return x.of === y.of;
    return false;
  }
  function exprStr(n) {
    switch (n.n) {
      case 'id': return n.name;
      case 'member': return exprStr(n.e) + '.' + n.f;
      case 'arrow': return exprStr(n.e) + '->' + n.f;
      case 'unary': return n.op + exprStr(n.e);
      case 'index': return exprStr(n.a) + '[…]';
      case 'call': return exprStr(n.fn) + '(…)';
      default: return '…';
    }
  }
  const COMMON = ['malloc', 'free', 'printf', 'NULL', 'strlen', 'memset', 'memcpy'];
  function hint(name) {
    const low = name.toLowerCase();
    for (const c of COMMON) if (c.toLowerCase() === low && c !== name) return ' (vouliez-vous dire « ' + c + ' » ?)';
    return '';
  }

  /* ---------------- builtins ---------------- */
  function makeBuiltins(m) {
    const B = {};
    const def = (name, ret, params, variadic, impl) => { B[name] = { builtin: true, name, type: fnType(ret, params && params.map((t) => ({ type: t })), variadic), impl }; };
    const VP = ptrTo(TY.void), CP = ptrTo(TY.char);
    const argc = (name, args, n, loc) => { if (args.length !== n) m.fail('type', '« ' + name + ' » attend ' + n + ' argument(s), ' + args.length + ' donné(s)', loc); };
    const asPtr = (a, name, i, loc) => { if (isPtr(a.t)) return a.v; if (isInt(a.t) && a.v === 0) return NULLP; m.fail('type', 'argument ' + i + ' de « ' + name + ' » : pointeur attendu, ' + typeName(a.t) + ' donné', loc); };
    const asInt = (a, name, i, loc) => { if (isArith(a.t)) return Math.trunc(a.v); m.fail('type', 'argument ' + i + ' de « ' + name + ' » : entier attendu, ' + typeName(a.t) + ' donné', loc); };
    const cstr = (p, loc) => {
      const bytes = [];
      for (let i = 0; ; i++) {
        const q = ptrAdd(p, i); const b = m.check(q, 1, loc, false);
        if (q.o >= b.size) m.fail('memory', 'chaîne non terminée par \\0', loc);
        const c = m.readScalar(q, TY.uchar, loc); if (c === 0) break; bytes.push(c);
        if (bytes.length > 100000) m.fail('memory', 'chaîne non terminée par \\0', loc);
      }
      return bytes;
    };
    const decode = (bytes) => { try { return new TextDecoder().decode(new Uint8Array(bytes)); } catch (e) { return String.fromCharCode(...bytes); } };
    const write = (s) => { m.out += s; if (m.out.length > 200000) m.fail('limit', 'Sortie trop longue (plus de 200 000 caractères) : boucle d\'affichage infinie ?', null); if (m.io.write) m.io.write(s); };
    const malloc = (n, loc, fn, zero) => {
      if (n < 0 || n > 64 * 1024 * 1024) m.fail('memory', fn + ' : taille invalide (' + n + ')', loc);
      const b = m.alloc(n, 'heap', { loc, fn }); m.allocCount = (m.allocCount || 0) + 1; if (zero) b.zero = true;
      return { b: b.id, o: 0 };
    };
    def('malloc', VP, [TY.ulong], false, (a, loc) => { argc('malloc', a, 1, loc); return { t: VP, v: malloc(asInt(a[0], 'malloc', 1, loc), loc, 'malloc') }; });
    def('calloc', VP, [TY.ulong, TY.ulong], false, (a, loc) => { argc('calloc', a, 2, loc); return { t: VP, v: malloc(asInt(a[0], 'calloc', 1, loc) * asInt(a[1], 'calloc', 2, loc), loc, 'calloc', true) }; });
    const free = (p, loc, name) => {
      if (p.b === 0 && !p.f) return;
      if (p.f) m.fail('memory', name + '() d\'un pointeur de fonction', loc);
      if (p.b === -1) m.fail('memory', name + '() d\'un pointeur non initialisé', loc);
      const b = m.blocks.get(p.b);
      if (!b) m.fail('memory', name + '() d\'une adresse invalide', loc);
      if (b.kind !== 'heap') m.fail('memory', name + '() invalide : ' + m.blkDesc(b) + ' n\'a pas été allouée par malloc', loc);
      if (b.freed) m.fail('memory', 'Double free : ce bloc (alloué ' + where(b.loc) + ') a déjà été libéré ' + where(b.freedLoc), loc);
      if (p.o !== 0) m.fail('memory', name + '() invalide : le pointeur vise l\'intérieur d\'un bloc (offset ' + p.o + '), pas son début', loc);
      b.freed = true; b.freedLoc = loc;
    };
    def('free', TY.void, [VP], false, (a, loc) => { argc('free', a, 1, loc); free(asPtr(a[0], 'free', 1, loc), loc, 'free'); return { t: TY.void }; });
    def('realloc', VP, [VP, TY.ulong], false, (a, loc) => {
      argc('realloc', a, 2, loc); const p = asPtr(a[0], 'realloc', 1, loc), n = asInt(a[1], 'realloc', 2, loc);
      const np = malloc(n, loc, 'realloc');
      if (p.b !== 0) { const ob = m.check(p, 0, loc, false); m.copyBytes(np, p, Math.min(n, ob.size), loc); free(p, loc, 'realloc'); }
      return { t: VP, v: np };
    });
    def('memset', VP, [VP, TY.int, TY.ulong], false, (a, loc) => {
      argc('memset', a, 3, loc); const p = asPtr(a[0], 'memset', 1, loc), c = asInt(a[1], 'memset', 2, loc) & 255, n = asInt(a[2], 'memset', 3, loc);
      if (n === 0) return { t: VP, v: p };
      const b = m.check(p, n, loc, true); m.clearRange(b, p.o, n);
      for (let i = 0; i < n; i++) b.cells.set(p.o + i, { size: 1, v: c, k: 'i' });
      return { t: VP, v: p };
    });
    const cpy = (name) => (a, loc) => { argc(name, a, 3, loc); const d = asPtr(a[0], name, 1, loc), s = asPtr(a[1], name, 2, loc), n = asInt(a[2], name, 3, loc); if (n) m.copyBytes(d, s, n, loc); return { t: VP, v: d }; };
    def('memcpy', VP, [VP, VP, TY.ulong], false, cpy('memcpy'));
    def('memmove', VP, [VP, VP, TY.ulong], false, cpy('memmove'));
    def('strlen', TY.ulong, [CP], false, (a, loc) => { argc('strlen', a, 1, loc); return { t: TY.ulong, v: cstr(asPtr(a[0], 'strlen', 1, loc), loc).length }; });
    const cmp = (x, y, n) => { for (let i = 0; i < n; i++) { const a = x[i] ?? 0, b = y[i] ?? 0; if (a !== b) return a - b; if (a === 0) return 0; } return 0; };
    def('strcmp', TY.int, [CP, CP], false, (a, loc) => { argc('strcmp', a, 2, loc); const x = cstr(asPtr(a[0], 'strcmp', 1, loc), loc), y = cstr(asPtr(a[1], 'strcmp', 2, loc), loc); return { t: TY.int, v: cmp(x, y, Math.max(x.length, y.length) + 1) }; });
    def('strncmp', TY.int, [CP, CP, TY.ulong], false, (a, loc) => { argc('strncmp', a, 3, loc); const x = cstr(asPtr(a[0], 'strncmp', 1, loc), loc), y = cstr(asPtr(a[1], 'strncmp', 2, loc), loc); return { t: TY.int, v: cmp(x, y, asInt(a[2], 'strncmp', 3, loc)) }; });
    const putBytes = (p, bytes, loc) => { bytes.forEach((c, i) => m.writeScalar(ptrAdd(p, i), TY.uchar, c, loc)); m.writeScalar(ptrAdd(p, bytes.length), TY.uchar, 0, loc); };
    def('strcpy', CP, [CP, CP], false, (a, loc) => { argc('strcpy', a, 2, loc); const d = asPtr(a[0], 'strcpy', 1, loc); putBytes(d, cstr(asPtr(a[1], 'strcpy', 2, loc), loc), loc); return { t: CP, v: d }; });
    def('strdup', CP, [CP], false, (a, loc) => { argc('strdup', a, 1, loc); const s = cstr(asPtr(a[0], 'strdup', 1, loc), loc); const p = malloc(s.length + 1, loc, 'strdup'); putBytes(p, s, loc); return { t: CP, v: p }; });
    def('abs', TY.int, [TY.int], false, (a, loc) => ({ t: TY.int, v: Math.abs(asInt(a[0], 'abs', 1, loc)) }));
    def('exit', TY.void, [TY.int], false, (a, loc) => { throw new ExitSignal(asInt(a[0], 'exit', 1, loc)); });
    def('abort', TY.void, [], false, (a, loc) => { m.fail('runtime', 'abort() appelé', loc); });
    def('assert', TY.void, [TY.int], false, (a, loc, node) => { if (!truthy(a[0], m, loc)) m.fail('runtime', 'Assertion échouée : assert(' + exprStr(node.args[0]) + ')', loc); return { t: TY.void }; });
    def('putchar', TY.int, [TY.int], false, (a, loc) => { const c = asInt(a[0], 'putchar', 1, loc) & 255; write(decode([c])); return { t: TY.int, v: c }; });
    def('puts', TY.int, [CP], false, (a, loc) => { write(decode(cstr(asPtr(a[0], 'puts', 1, loc), loc)) + '\n'); return { t: TY.int, v: 1 }; });
    def('write', TY.long, [TY.int, VP, TY.ulong], false, (a, loc) => { argc('write', a, 3, loc); const p = asPtr(a[1], 'write', 2, loc), n = asInt(a[2], 'write', 3, loc); const by = []; for (let i = 0; i < n; i++) by.push(m.readScalar(ptrAdd(p, i), TY.uchar, loc)); write(decode(by)); return { t: TY.long, v: n }; });
    def('isdigit', TY.int, [TY.int], false, (a) => ({ t: TY.int, v: a[0].v >= 48 && a[0].v <= 57 ? 1 : 0 }));
    def('isalpha', TY.int, [TY.int], false, (a) => ({ t: TY.int, v: /[A-Za-z]/.test(String.fromCharCode(a[0].v)) ? 1 : 0 }));
    def('toupper', TY.int, [TY.int], false, (a) => ({ t: TY.int, v: a[0].v >= 97 && a[0].v <= 122 ? a[0].v - 32 : a[0].v }));
    def('tolower', TY.int, [TY.int], false, (a) => ({ t: TY.int, v: a[0].v >= 65 && a[0].v <= 90 ? a[0].v + 32 : a[0].v }));

    const fmt = (fa, loc, name) => {
      const f = decode(cstr(asPtr(fa[0], name, 1, loc), loc)); let ai = 1, out = '';
      for (let i = 0; i < f.length; i++) {
        if (f[i] !== '%') { out += f[i]; continue; }
        const mm = /^%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?(hh|h|ll|l|z|j|t)?([diuxXcspfeEgG%])/.exec(f.slice(i));
        if (!mm) m.fail('runtime', name + ' : format « ' + f.slice(i, i + 3) + ' » non pris en charge', loc);
        i += mm[0].length - 1;
        const flags = mm[1]; let width = mm[2], prec = mm[3]; const conv = mm[5];
        if (conv === '%') { out += '%'; continue; }
        if (width === '*') width = fa[ai++].v; if (prec === '*') prec = fa[ai++].v;
        width = width ? +width : 0; prec = prec !== undefined ? +prec : undefined;
        const a = fa[ai++];
        if (!a) m.fail('runtime', name + ' : il manque un argument pour %' + conv, loc);
        let s;
        const intArg = () => { if (!isArith(a.t)) { if (isPtr(a.t)) m.warn(name + ' : %' + conv + ' attend un entier, un pointeur est donné (utilisez %p)', loc); return isPtr(a.t) ? m.ptrToInt(a.v) : 0; } if (a.t.k === 'flt') m.warn(name + ' : %' + conv + ' attend un entier, un flottant est donné', loc); return Math.trunc(a.v); };
        switch (conv) {
          case 'd': case 'i': { let v = intArg(); if (!mm[4] || mm[4] === 'h' || mm[4] === 'hh') v = mm[4] === 'hh' ? (v << 24) >> 24 : mm[4] === 'h' ? (v << 16) >> 16 : v | 0; s = String(v); if (v >= 0 && flags.includes('+')) s = '+' + s; else if (v >= 0 && flags.includes(' ')) s = ' ' + s; break; }
          case 'u': { let v = intArg(); s = String(mm[4] === 'l' || mm[4] === 'll' || mm[4] === 'z' ? (v < 0 ? BigInt.asUintN(64, BigInt(v)) : v) : v >>> 0); break; }
          case 'x': case 'X': { let v = intArg(); s = (mm[4] === 'l' || mm[4] === 'll' || mm[4] === 'z') ? BigInt.asUintN(64, BigInt(v)).toString(16) : (v >>> 0).toString(16); if (conv === 'X') s = s.toUpperCase(); if (flags.includes('#') && v) s = '0x' + s; break; }
          case 'c': s = decode([intArg() & 255]); break;
          case 's': { if (!isPtr(a.t)) m.fail('type', name + ' : %s attend une chaîne (char *), ' + typeName(a.t) + ' donné', loc); if (a.v.b === 0) s = '(null)'; else { s = decode(cstr(a.v, loc)); if (prec !== undefined) s = s.slice(0, prec); } break; }
          case 'p': { if (!isPtr(a.t)) m.warn(name + ' : %p attend un pointeur', loc); const v = isPtr(a.t) ? m.ptrToInt(a.v) : a.v; s = v ? '0x' + v.toString(16) : '(nil)'; break; }
          case 'f': case 'e': case 'E': case 'g': case 'G': {
            if (!isArith(a.t)) m.fail('type', name + ' : %' + conv + ' attend un nombre', loc);
            const v = Number(a.v), pr = prec === undefined ? 6 : prec;
            s = conv === 'f' ? v.toFixed(pr) : conv.toLowerCase() === 'e' ? v.toExponential(pr).replace(/e([+-])(\d)$/, 'e$10$2') : String(+v.toPrecision(pr || 1));
            if (conv === 'E' || conv === 'G') s = s.toUpperCase(); break;
          }
        }
        if (prec !== undefined && 'diuxX'.includes(conv)) { const neg = s[0] === '-'; let d = neg ? s.slice(1) : s; while (d.length < prec) d = '0' + d; s = (neg ? '-' : '') + d; }
        if (s.length < width) {
          if (flags.includes('-')) s = s.padEnd(width);
          else if (flags.includes('0') && 'diuxXfeEgG'.includes(conv) && prec === undefined) { const neg = /^[-+ ]/.test(s) ? s[0] : ''; s = neg + s.slice(neg.length).padStart(width - neg.length, '0'); }
          else s = s.padStart(width);
        }
        out += s;
      }
      if (ai < fa.length) m.warn(name + ' : trop d\'arguments pour le format', loc);
      return out;
    };
    def('printf', TY.int, [CP], true, (a, loc) => { if (!a.length) m.fail('type', 'printf sans format', loc); const s = fmt(a, loc, 'printf'); write(s); return { t: TY.int, v: s.length }; });
    def('sprintf', TY.int, [CP, CP], true, (a, loc) => { const d = asPtr(a[0], 'sprintf', 1, loc); const s = fmt(a.slice(1), loc, 'sprintf'); putBytes(d, [...new TextEncoder().encode(s)], loc); return { t: TY.int, v: s.length }; });
    def('snprintf', TY.int, [CP, TY.ulong, CP], true, (a, loc) => { const d = asPtr(a[0], 'snprintf', 1, loc), n = asInt(a[1], 'snprintf', 2, loc); const s = fmt(a.slice(2), loc, 'snprintf'); if (n > 0) putBytes(d, [...new TextEncoder().encode(s)].slice(0, n - 1), loc); return { t: TY.int, v: s.length }; });

    /* notebook test helpers */
    const rec = (c) => { if (m.io.check) m.io.check(c); };
    def('check', TY.void, [TY.int, CP], false, (a, loc) => { argc('check', a, 2, loc); rec({ ok: truthy(a[0], m, loc), label: decode(cstr(asPtr(a[1], 'check', 2, loc), loc)), loc }); return { t: TY.void }; });
    def('check_int', TY.void, [TY.long, TY.long, CP], false, (a, loc) => { argc('check_int', a, 3, loc); const g = asInt(a[0], 'check_int', 1, loc), e = asInt(a[1], 'check_int', 2, loc); rec({ ok: g === e, label: decode(cstr(asPtr(a[2], 'check_int', 3, loc), loc)), got: String(g), expected: String(e), loc }); return { t: TY.void }; });
    def('check_ptr', TY.void, [VP, VP, CP], false, (a, loc) => { argc('check_ptr', a, 3, loc); const g = asPtr(a[0], 'check_ptr', 1, loc), e = asPtr(a[1], 'check_ptr', 2, loc); const gs = m.ptrToInt(g), es = m.ptrToInt(e); const show = (p, n) => p.b === -1 ? 'non initialisé' : n ? '0x' + n.toString(16) : 'NULL'; rec({ ok: gs === es, label: decode(cstr(asPtr(a[2], 'check_ptr', 3, loc), loc)), got: show(g, gs), expected: show(e, es), loc }); return { t: TY.void }; });
    def('check_str', TY.void, [CP, CP, CP], false, (a, loc) => { argc('check_str', a, 3, loc); const gp = asPtr(a[0], 'check_str', 1, loc); const g = gp.b === 0 ? null : decode(cstr(gp, loc)); const e = decode(cstr(asPtr(a[1], 'check_str', 2, loc), loc)); rec({ ok: g === e, label: decode(cstr(asPtr(a[2], 'check_str', 3, loc), loc)), got: g === null ? 'NULL' : JSON.stringify(g), expected: JSON.stringify(e), loc }); return { t: TY.void }; });
    def('alloc_count', TY.int, [], false, () => ({ t: TY.int, v: m.allocCount || 0 }));
    def('heap_blocks', TY.int, [], false, () => ({ t: TY.int, v: m.leaks().length }));
    return B;
  }

  /* ---------------- public API ---------------- */
  function run(segments, io) {
    io = io || {};
    const res = { stdout: '', checks: [], error: null, warnings: [], leaks: [], exitCode: null, steps: 0 };
    const userCheck = io.check;
    let m = null;
    try {
      const toks = preprocess(segments);
      const prog = new Parser(toks).parseProgram();
      m = new Machine(prog, { ...io, check: (c) => { res.checks.push(c); if (userCheck) userCheck(c); } });
      res.exitCode = m.run();
      res.leaks = m.leaks();
    } catch (e) {
      if (e instanceof CError) res.error = { kind: e.kind, msg: e.message, loc: e.loc, trace: e.trace || [] };
      else res.error = { kind: 'internal', msg: 'Erreur interne de l\'interpréteur : ' + (e && e.message), loc: null, stack: e && e.stack };
    }
    if (m) { res.stdout = m.out; res.warnings = m.warnings; res.steps = m.steps; }
    return res;
  }

  const api = { run, CError, version: '0.1.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MiniC = api;
})(typeof window !== 'undefined' ? window : globalThis);
