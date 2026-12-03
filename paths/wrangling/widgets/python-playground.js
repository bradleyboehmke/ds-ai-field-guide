// Python playground, for the Python Basics, Reading Error Messages and Data
// Structures lessons.
//
// Markup:
//   <div class="python-playground"
//        data-setup="temps = [79, 83, 81, 89, 78]"
//        data-try="len(temps)|sum(temps)|temps[0]|temps.append(85)"
//        data-show="vars"></div>
//
// data-show="vars" (optional) adds a Variables panel: every name, its value and
// its type, with the names the last line changed marked. Python Basics uses it
// to show variables as labels that move.
//
// The setup line runs first, as if it were an earlier notebook cell. The learner
// then types one line of Python, or clicks a "Try" button to fill one in, and runs
// it. Each run is logged like a notebook cell: its In [n] number, anything it
// prints, the value of the line (nothing for None, as in Jupyter), Python's real
// error message, and what each variable now holds if the line changed it.
// Variables keep their changes until Reset, the way they do in a notebook.
//
// It isn't Python. It's a small interpreter for the part of Python this stage
// uses: numbers, strings, True/False/None, lists, tuples and dictionaries;
// indexing and slicing; + - * / // %; comparisons and `in`; len, sum, max, min,
// sorted, list, tuple, round, abs, print, type, int, float and str; the list,
// tuple, dict and a few str methods; assignment, unpacking, += and del. Anything
// else gets a note to try it in a notebook. run() is exported for testing against
// real Python.
(function () {
  // ---------- values ----------
  // int: JS number. float: Float. str: string. bool: boolean. None: null.
  // list, tuple, dict and dict views: objects with a `t` tag.
  function Float(v) { this.v = v; }
  function PyError(type, msg) { this.type = type; this.msg = msg; }
  function Unsupported(msg) { this.msg = msg; }
  const err = function (type, msg) { return new PyError(type, msg); };
  const mkList = function (a) { return { t: "list", a: a }; };
  const mkTuple = function (a) { return { t: "tuple", a: a }; };
  const mkDict = function (pairs) { return { t: "dict", p: pairs }; };

  function typeName(v) {
    if (v === null) return "NoneType";
    if (typeof v === "boolean") return "bool";
    if (typeof v === "number") return "int";
    if (v instanceof Float) return "float";
    if (typeof v === "string") return "str";
    return v.t;
  }
  const isNum = function (v) { return typeof v === "number" || typeof v === "boolean" || v instanceof Float; };
  const numVal = function (v) { return v instanceof Float ? v.v : Number(v); };
  const isSeq = function (v) { return v && (v.t === "list" || v.t === "tuple"); };

  function floatRepr(x) {
    if (Number.isNaN(x)) return "nan";
    if (!Number.isFinite(x)) return x > 0 ? "inf" : "-inf";
    if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
    return String(x).replace(/e([+-])(\d)$/, "e$10$2");
  }
  function strRepr(s) {
    const q = s.indexOf("'") >= 0 && s.indexOf('"') < 0 ? '"' : "'";
    let body = s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n");
    if (q === "'") body = body.replace(/'/g, "\\'");
    return q + body + q;
  }
  function repr(v) {
    if (v === null) return "None";
    if (v === true) return "True";
    if (v === false) return "False";
    if (typeof v === "number") return String(v);
    if (v instanceof Float) return floatRepr(v.v);
    if (typeof v === "string") return strRepr(v);
    if (v.t === "list") return "[" + v.a.map(repr).join(", ") + "]";
    if (v.t === "tuple") return v.a.length === 1 ? "(" + repr(v.a[0]) + ",)" : "(" + v.a.map(repr).join(", ") + ")";
    if (v.t === "dict") return "{" + v.p.map(function (kv) { return repr(kv[0]) + ": " + repr(kv[1]); }).join(", ") + "}";
    if (v.t === "dict_keys" || v.t === "dict_values" || v.t === "dict_items") return v.t + "([" + v.a.map(repr).join(", ") + "])";
    if (v.t === "type") return "<class '" + v.name + "'>";
    return String(v);
  }
  const str = function (v) { return typeof v === "string" ? v : repr(v); };

  function eq(a, b) {
    if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
    if (typeof a === "string" || typeof b === "string" || a === null || b === null) return a === b;
    if (a.t !== b.t) return false;
    if (a.t === "dict") return a.p.length === b.p.length && a.p.every(function (kv) { const j = findKey(b, kv[0]); return j >= 0 && eq(b.p[j][1], kv[1]); });
    if (!a.a || a.a.length !== b.a.length) return false;
    return a.a.every(function (x, i) { return eq(x, b.a[i]); });
  }
  function less(a, b, op) {
    if (isNum(a) && isNum(b)) return numVal(a) < numVal(b);
    if (typeof a === "string" && typeof b === "string") return a < b;
    if (isSeq(a) && isSeq(b) && a.t === b.t) {
      for (let i = 0; i < Math.min(a.a.length, b.a.length); i++) {
        if (!eq(a.a[i], b.a[i])) return less(a.a[i], b.a[i], op);
      }
      return a.a.length < b.a.length;
    }
    throw err("TypeError", "'" + op + "' not supported between instances of '" + typeName(a) + "' and '" + typeName(b) + "'");
  }
  function compare(op, a, b) {
    switch (op) {
      case "==": return eq(a, b);
      case "!=": return !eq(a, b);
      case "<": return less(a, b, "<");
      case ">": return less(b, a, ">");
      case "<=": return !less(b, a, "<=");
      case ">=": return !less(a, b, ">=");
      case "in": return contains(b, a);
      case "not in": return !contains(b, a);
    }
  }
  function hashable(k) {
    if (k && (k.t === "list" || k.t === "dict")) throw err("TypeError", "unhashable type: '" + k.t + "'");
  }
  function findKey(d, k) {
    hashable(k);
    for (let i = 0; i < d.p.length; i++) if (eq(d.p[i][0], k)) return i;
    return -1;
  }
  function contains(c, x) {
    if (typeof c === "string") {
      if (typeof x !== "string") throw err("TypeError", "'in <string>' requires string as left operand, not " + typeName(x));
      return c.indexOf(x) >= 0;
    }
    if (c && c.t === "dict") return findKey(c, x) >= 0;
    return iterate(c).some(function (y) { return eq(x, y); });
  }
  function iterate(v) {
    if (typeof v === "string") return v.split("");
    if (v && v.a) return v.a.slice();
    if (v && v.t === "dict") return v.p.map(function (kv) { return kv[0]; });
    throw err("TypeError", "'" + typeName(v) + "' object is not iterable");
  }
  function numResult(x, floaty) { return floaty ? new Float(x) : x; }

  function arith(op, a, b) {
    if (isNum(a) && isNum(b)) {
      const x = numVal(a), y = numVal(b), floaty = a instanceof Float || b instanceof Float;
      if (op === "+") return numResult(x + y, floaty);
      if (op === "-") return numResult(x - y, floaty);
      if (op === "*") return numResult(x * y, floaty);
      if (op === "/") { if (y === 0) throw err("ZeroDivisionError", floaty ? "float division by zero" : "division by zero"); return new Float(x / y); }
      if (y === 0) throw err("ZeroDivisionError", !floaty ? (op === "//" ? "integer division or modulo by zero" : "integer modulo by zero") : op === "//" ? "float floor division by zero" : "float modulo");
      if (op === "//") return numResult(Math.floor(x / y), floaty);
      if (op === "%") return numResult(x - y * Math.floor(x / y), floaty);
    }
    if (op === "+") {
      if (typeof a === "string") { if (typeof b === "string") return a + b; throw err("TypeError", 'can only concatenate str (not "' + typeName(b) + '") to str'); }
      if (isSeq(a)) {
        if (b && b.t === a.t) return { t: a.t, a: a.a.concat(b.a) };
        throw err("TypeError", "can only concatenate " + a.t + ' (not "' + typeName(b) + '") to ' + a.t);
      }
    }
    if (op === "*") {
      const seq = typeof a === "string" || isSeq(a) ? a : b, n = seq === a ? b : a;
      if ((typeof seq === "string" || isSeq(seq)) && (typeof n === "number" || typeof n === "boolean")) {
        const k = Math.max(0, Number(n));
        if (typeof seq === "string") return seq.repeat(k);
        let out = [];
        for (let i = 0; i < k; i++) out = out.concat(seq.a);
        return { t: seq.t, a: out };
      }
      if (typeof seq === "string" || isSeq(seq)) throw err("TypeError", "can't multiply sequence by non-int of type '" + typeName(n) + "'");
    }
    throw err("TypeError", "unsupported operand type(s) for " + op + ": '" + typeName(a) + "' and '" + typeName(b) + "'");
  }

  // ---------- indexing ----------
  function intIndex(v) { return typeof v === "number" || typeof v === "boolean" ? Number(v) : null; }
  function seqName(v) { return v.t === "list" ? "list" : v.t === "tuple" ? "tuple" : "str"; }
  function sliceOf(v, s) {
    const items = typeof v === "string" ? v.split("") : v.a, n = items.length;
    function part(x, def) {
      if (x === undefined || x === null) return def;
      const i = intIndex(x);
      if (i === null) throw err("TypeError", "slice indices must be integers or None or have an __index__ method");
      return i;
    }
    const step = part(s.step, 1);
    if (step === 0) throw err("ValueError", "slice step cannot be zero");
    let start = part(s.start, step > 0 ? 0 : n - 1), stop = part(s.stop, step > 0 ? n : -n - 1);
    function clamp(i, lo, hi) { if (i < 0) i += n; return Math.max(lo, Math.min(i, hi)); }
    start = s.start == null ? start : clamp(start, step > 0 ? 0 : -1, step > 0 ? n : n - 1);
    stop = s.stop == null ? (step > 0 ? n : -1) : clamp(stop, step > 0 ? 0 : -1, step > 0 ? n : n - 1);
    const out = [];
    for (let i = start; step > 0 ? i < stop : i > stop; i += step) out.push(items[i]);
    return typeof v === "string" ? out.join("") : { t: v.t, a: out };
  }
  function getItem(v, k) {
    if (v && v.t === "dict") {
      const j = findKey(v, k);
      if (j < 0) throw err("KeyError", repr(k));
      return v.p[j][1];
    }
    if (typeof v === "string" || isSeq(v)) {
      if (k && k.t === "slice") return sliceOf(v, k);
      const i = intIndex(k);
      if (i === null) {
        if (typeof v === "string") throw err("TypeError", "string indices must be integers, not '" + typeName(k) + "'");
        throw err("TypeError", v.t + " indices must be integers or slices, not " + typeName(k));
      }
      const items = typeof v === "string" ? v : v.a, j = i < 0 ? i + items.length : i;
      if (j < 0 || j >= items.length) throw err("IndexError", (typeof v === "string" ? "string" : v.t) + " index out of range");
      return items[j];
    }
    throw err("TypeError", "'" + typeName(v) + "' object is not subscriptable");
  }
  function setItem(v, k, x) {
    if (v && v.t === "dict") { const j = findKey(v, k); if (j < 0) v.p.push([k, x]); else v.p[j][1] = x; return; }
    if (v && v.t === "list") {
      if (k && k.t === "slice") throw new Unsupported("Assigning to a slice isn't in this playground.");
      const i = intIndex(k);
      if (i === null) throw err("TypeError", "list indices must be integers or slices, not " + typeName(k));
      const j = i < 0 ? i + v.a.length : i;
      if (j < 0 || j >= v.a.length) throw err("IndexError", "list assignment index out of range");
      v.a[j] = x; return;
    }
    throw err("TypeError", "'" + typeName(v) + "' object does not support item assignment");
  }
  function delItem(v, k) {
    if (v && v.t === "dict") { const j = findKey(v, k); if (j < 0) throw err("KeyError", repr(k)); v.p.splice(j, 1); return; }
    if (v && v.t === "list") {
      const i = intIndex(k);
      if (i === null) throw err("TypeError", "list indices must be integers or slices, not " + typeName(k));
      const j = i < 0 ? i + v.a.length : i;
      if (j < 0 || j >= v.a.length) throw err("IndexError", "list assignment index out of range");
      v.a.splice(j, 1); return;
    }
    throw err("TypeError", "'" + typeName(v) + "' object doesn't support item deletion");
  }

  // ---------- functions and methods ----------
  function maxMin(name, args) {
    if (!args.length) throw err("TypeError", name + " expected at least 1 argument, got 0");
    const items = args.length === 1 ? iterate(args[0]) : args;
    if (!items.length) throw err("ValueError", name + "() iterable argument is empty");
    return items.reduce(function (best, x) { return (name === "max" ? less(best, x, ">") : less(x, best, "<")) ? x : best; });
  }
  function sortItems(items, reverse) {
    // A stable insertion sort that compares the way Python does, so mixed types raise.
    const out = items.slice();
    for (let i = 1; i < out.length; i++) {
      const x = out[i];
      let j = i - 1;
      while (j >= 0 && less(x, out[j], "<")) { out[j + 1] = out[j]; j--; }
      out[j + 1] = x;
    }
    return reverse ? out.reverse() : out;
  }
  function needArgs(label, args, lo, hi) {
    if (args.length >= lo && args.length <= hi) return;
    if (lo === 1 && hi === 1) throw err("TypeError", label + "() takes exactly one argument (" + args.length + " given)");
    if (lo === 0 && hi === 0) throw err("TypeError", label + "() takes no arguments (" + args.length + " given)");
    throw err("TypeError", label + " expected " + (args.length < lo ? lo : hi) + " argument" + ((args.length < lo ? lo : hi) === 1 ? "" : "s") + ", got " + args.length);
  }
  function kwReverse(kw, label) {
    Object.keys(kw).forEach(function (k) { if (k !== "reverse") throw new Unsupported(label + "(" + k + "=...) isn't in this playground."); });
    return kw.reverse === undefined ? false : truthy(kw.reverse);
  }
  function truthy(v) {
    if (v === null || v === false || v === 0 || v === "") return false;
    if (v instanceof Float) return v.v !== 0;
    if (v.a) return v.a.length > 0;
    if (v.p) return v.p.length > 0;
    return true;
  }
  function bigCheck(x) {
    if (!Number.isSafeInteger(x)) throw new Unsupported("Whole numbers that big aren't in this playground.");
    return x;
  }
  function roundHalfEven(x, n) {
    const f = Math.pow(10, n), y = x * f, r = Math.round(y);
    return (Math.abs(y % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r) / f;
  }

  const BUILTINS = {
    len: function (args) {
      needArgs("len", args, 1, 1);
      const v = args[0];
      if (typeof v === "string") return v.length;
      if (v && v.a) return v.a.length;
      if (v && v.p) return v.p.length;
      throw err("TypeError", "object of type '" + typeName(v) + "' has no len()");
    },
    sum: function (args) {
      if (!args.length) throw err("TypeError", "sum() takes at least 1 positional argument (0 given)");
      return iterate(args[0]).reduce(function (t, x) { return arith("+", t, x); }, args.length > 1 ? args[1] : 0);
    },
    max: function (args) { return maxMin("max", args); },
    min: function (args) { return maxMin("min", args); },
    sorted: function (args, kw) { needArgs("sorted", args, 1, 1); return mkList(sortItems(iterate(args[0]), kwReverse(kw, "sorted"))); },
    list: function (args) { needArgs("list", args, 0, 1); return mkList(args.length ? iterate(args[0]) : []); },
    tuple: function (args) { needArgs("tuple", args, 0, 1); return mkTuple(args.length ? iterate(args[0]) : []); },
    abs: function (args) { needArgs("abs", args, 1, 1); if (!isNum(args[0])) throw err("TypeError", "bad operand type for abs(): '" + typeName(args[0]) + "'"); return numResult(Math.abs(numVal(args[0])), args[0] instanceof Float); },
    round: function (args) {
      if (!args.length || !isNum(args[0])) throw err("TypeError", "type " + typeName(args[0]) + " doesn't define __round__ method");
      if (args.length === 1) return roundHalfEven(numVal(args[0]), 0);
      return numResult(roundHalfEven(numVal(args[0]), numVal(args[1])), args[0] instanceof Float);
    },
    type: function (args) { needArgs("type", args, 1, 1); return { t: "type", name: typeName(args[0]) }; },
    // Conversions, base 10 only. Text is stripped of spaces first and may use
    // underscores between digits, as in Python; the error repeats the text unstripped.
    int: function (args) {
      if (args.length > 1) throw new Unsupported("int() with a base isn't in this playground.");
      if (!args.length) return 0;
      const v = args[0];
      if (typeof v === "boolean") return v ? 1 : 0;
      if (typeof v === "number") return v;
      if (v instanceof Float) {
        if (Number.isNaN(v.v)) throw err("ValueError", "cannot convert float NaN to integer");
        if (!Number.isFinite(v.v)) throw err("OverflowError", "cannot convert float infinity to integer");
        return bigCheck(Math.trunc(v.v));
      }
      if (typeof v === "string") {
        const s = v.trim();
        if (!/^[+-]?\d(?:_?\d)*$/.test(s)) throw err("ValueError", "invalid literal for int() with base 10: " + strRepr(v));
        return bigCheck(Number(s.replace(/_/g, "")));
      }
      throw err("TypeError", "int() argument must be a string, a bytes-like object or a real number, not '" + typeName(v) + "'");
    },
    float: function (args) {
      if (args.length > 1) throw err("TypeError", "float expected at most 1 argument, got " + args.length);
      if (!args.length) return new Float(0);
      const v = args[0];
      if (isNum(v)) return new Float(numVal(v));
      if (typeof v === "string") {
        const s = v.trim();
        if (/^[+-]?(?:inf|infinity)$/i.test(s)) return new Float(s[0] === "-" ? -Infinity : Infinity);
        if (/^[+-]?nan$/i.test(s)) return new Float(NaN);
        if (!/^[+-]?(?:(?:\d(?:_?\d)*)?\.\d(?:_?\d)*|\d(?:_?\d)*\.?)(?:[eE][+-]?\d(?:_?\d)*)?$/.test(s)) throw err("ValueError", "could not convert string to float: " + strRepr(v));
        return new Float(Number(s.replace(/_/g, "")));
      }
      throw err("TypeError", "float() argument must be a string or a real number, not '" + typeName(v) + "'");
    },
    str: function (args) {
      if (args.length > 1) throw new Unsupported("str() with an encoding isn't in this playground.");
      return args.length ? str(args[0]) : "";
    },
    print: function (args, kw, out) { out.push(args.map(str).join(" ")); return null; }
  };

  function callMethod(obj, name, args, kw) {
    const t = typeName(obj);
    if (Object.keys(kw).length && !(t === "list" && name === "sort")) throw new Unsupported("Keyword arguments to ." + name + "() aren't in this playground.");
    const label = t + "." + name;
    if (t === "list") {
      const a = obj.a;
      switch (name) {
        case "append": needArgs(label, args, 1, 1); a.push(args[0]); return null;
        case "extend": needArgs(label, args, 1, 1); iterate(args[0]).forEach(function (x) { a.push(x); }); return null;
        case "insert": {
          if (args.length !== 2) throw err("TypeError", "insert expected 2 arguments, got " + args.length);
          let i = intIndex(args[0]);
          if (i === null) throw err("TypeError", "'" + typeName(args[0]) + "' object cannot be interpreted as an integer");
          if (i < 0) i = Math.max(0, i + a.length);
          a.splice(Math.min(i, a.length), 0, args[1]); return null;
        }
        case "remove": {
          needArgs(label, args, 1, 1);
          const j = a.findIndex(function (x) { return eq(x, args[0]); });
          if (j < 0) throw err("ValueError", "list.remove(x): x not in list");
          a.splice(j, 1); return null;
        }
        case "pop": {
          if (args.length > 1) throw err("TypeError", "pop expected at most 1 argument, got " + args.length);
          if (!a.length) throw err("IndexError", "pop from empty list");
          let i = args.length ? intIndex(args[0]) : a.length - 1;
          if (i === null) throw err("TypeError", "'" + typeName(args[0]) + "' object cannot be interpreted as an integer");
          if (i < 0) i += a.length;
          if (i < 0 || i >= a.length) throw err("IndexError", "pop index out of range");
          return a.splice(i, 1)[0];
        }
        case "sort": needArgs(label, args, 0, 0); obj.a = sortItems(a, kwReverse(kw, "sort")); return null;
        case "reverse": needArgs(label, args, 0, 0); a.reverse(); return null;
        case "clear": needArgs(label, args, 0, 0); a.length = 0; return null;
        case "copy": needArgs(label, args, 0, 0); return mkList(a.slice());
        case "count": needArgs(label, args, 1, 1); return a.filter(function (x) { return eq(x, args[0]); }).length;
        case "index": {
          needArgs("index", args, 1, 1);
          const j = a.findIndex(function (x) { return eq(x, args[0]); });
          if (j < 0) throw err("ValueError", repr(args[0]) + " is not in list");
          return j;
        }
      }
    } else if (t === "tuple") {
      const a = obj.a;
      if (name === "count") { needArgs(label, args, 1, 1); return a.filter(function (x) { return eq(x, args[0]); }).length; }
      if (name === "index") {
        needArgs("index", args, 1, 1);
        const j = a.findIndex(function (x) { return eq(x, args[0]); });
        if (j < 0) throw err("ValueError", "tuple.index(x): x not in tuple");
        return j;
      }
    } else if (t === "dict") {
      const p = obj.p;
      switch (name) {
        case "get": {
          if (!args.length || args.length > 2) throw err("TypeError", "get expected at least 1 argument, got " + args.length);
          const j = findKey(obj, args[0]);
          return j >= 0 ? p[j][1] : (args.length > 1 ? args[1] : null);
        }
        case "keys": needArgs(label, args, 0, 0); return { t: "dict_keys", a: p.map(function (kv) { return kv[0]; }) };
        case "values": needArgs(label, args, 0, 0); return { t: "dict_values", a: p.map(function (kv) { return kv[1]; }) };
        case "items": needArgs(label, args, 0, 0); return { t: "dict_items", a: p.map(function (kv) { return mkTuple([kv[0], kv[1]]); }) };
        case "pop": {
          if (!args.length || args.length > 2) throw err("TypeError", "pop expected at least 1 argument, got " + args.length);
          const j = findKey(obj, args[0]);
          if (j < 0) { if (args.length > 1) return args[1]; throw err("KeyError", repr(args[0])); }
          return p.splice(j, 1)[0][1];
        }
        case "update": {
          needArgs("update", args, 1, 1);
          if (!args[0] || args[0].t !== "dict") throw new Unsupported(".update() with something other than a dictionary isn't in this playground.");
          args[0].p.forEach(function (kv) { setItem(obj, kv[0], kv[1]); });
          return null;
        }
        case "copy": needArgs(label, args, 0, 0); return mkDict(p.map(function (kv) { return [kv[0], kv[1]]; }));
        case "clear": needArgs(label, args, 0, 0); p.length = 0; return null;
      }
    } else if (t === "str") {
      switch (name) {
        case "upper": return obj.toUpperCase();
        case "lower": return obj.toLowerCase();
        case "strip": return obj.trim();
        case "title": return obj.toLowerCase().replace(/(^|[^a-z])([a-z])/g, function (_, a, b) { return a + b.toUpperCase(); });
        case "replace": needArgs("replace", args, 2, 2); return obj.split(args[0]).join(args[1]);
        case "split": return mkList(args.length ? obj.split(args[0]) : obj.trim().split(/\s+/).filter(Boolean));
      }
    }
    throw err("AttributeError", "'" + t + "' object has no attribute '" + name + "'");
  }

  // ---------- tokenizer and parser ----------
  const KEYWORDS = ["in", "not", "del", "True", "False", "None", "and", "or", "is", "for", "if", "lambda", "def", "import", "while", "return"];
  function tokenize(src) {
    const toks = [];
    let i = 0;
    const re = /\s*(?:(\d+\.\d*|\.\d+|\d+)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|([A-Za-z_]\w*)|(==|!=|<=|>=|\/\/=|\/\/|\+=|-=|\*=|\/=|\*\*|[-+*\/%<>=()[\]{},:.;#]))/y;
    while (i < src.length) {
      if (/^\s*$/.test(src.slice(i))) break;
      re.lastIndex = i;
      const m = re.exec(src);
      if (!m) throw err("SyntaxError", "invalid syntax");
      i = re.lastIndex;
      if (m[1]) {
        // A number run into a name, like 2nd_price, is an "invalid decimal literal".
        // 1e5, 2j and 0x1f are real numbers this playground doesn't handle.
        const after = src.charAt(i);
        if (/[eEjJxXoObB]/.test(after)) throw new Unsupported("That kind of number isn't in this playground.");
        if (/[A-Za-z_]/.test(after)) throw err("SyntaxError", "invalid decimal literal");
        toks.push({ k: "num", v: m[1].indexOf(".") >= 0 ? new Float(parseFloat(m[1])) : parseInt(m[1], 10) });
      }
      else if (m[2]) {
        const q = m[2][0];
        toks.push({ k: "str", v: m[2].slice(1, -1).replace(/\\(.)/g, function (_, c) { return c === "n" ? "\n" : c === "t" ? "\t" : c; }) });
        if (q !== "'" && q !== '"') throw err("SyntaxError", "invalid syntax");
      } else if (m[3]) toks.push({ k: KEYWORDS.indexOf(m[3]) >= 0 ? m[3] : "name", v: m[3] });
      else if (m[4] === "#") break;
      else toks.push({ k: m[4], v: m[4] });
    }
    toks.push({ k: "end" });
    return toks;
  }

  function parse(src) {
    const toks = tokenize(src);
    // Python names an unclosed bracket before anything else.
    const open = [], pairs = { ")": "(", "]": "[", "}": "{" };
    toks.forEach(function (t) {
      if (t.k === "(" || t.k === "[" || t.k === "{") open.push(t.k);
      else if (pairs[t.k]) {
        if (open[open.length - 1] !== pairs[t.k]) throw err("SyntaxError", "unmatched '" + t.k + "'");
        open.pop();
      }
    });
    if (open.length) throw err("SyntaxError", "'" + open[open.length - 1] + "' was never closed");
    let pos = 0;
    const peek = function (o) { return toks[pos + (o || 0)]; };
    const next = function () { return toks[pos++]; };
    function expect(k) {
      if (peek().k !== k) {
        if (peek().k === "end") throw err("SyntaxError", "incomplete input");
        throw err("SyntaxError", "invalid syntax");
      }
      return next();
    }
    const UNSUPPORTED = { and: "and/or", or: "and/or", is: "is", for: "Loops", if: "if", lambda: "lambda", def: "def", import: "import", while: "Loops", return: "return" };
    function checkUnsupported() {
      const k = peek().k;
      if (UNSUPPORTED[k]) throw new Unsupported(UNSUPPORTED[k] + " isn't in this playground.");
      if (k === "**" || k === ";") throw new Unsupported("That isn't in this playground.");
    }

    function expr() {
      checkUnsupported();
      let left = sum();
      checkUnsupported();
      const k = peek().k;
      if (["==", "!=", "<", ">", "<=", ">=", "in"].indexOf(k) >= 0 || (k === "not" && peek(1).k === "in")) {
        let op = next().k;
        if (op === "not") { next(); op = "not in"; }
        const right = sum();
        checkUnsupported();
        if (["==", "!=", "<", ">", "<=", ">=", "in", "not"].indexOf(peek().k) >= 0) throw new Unsupported("Chained comparisons aren't in this playground.");
        left = { n: "cmp", op: op, a: left, b: right };
      }
      return left;
    }
    function sum() {
      let left = term();
      while (peek().k === "+" || peek().k === "-") { const op = next().k; left = { n: "bin", op: op, a: left, b: term() }; }
      return left;
    }
    function term() {
      let left = unary();
      while (["*", "/", "//", "%"].indexOf(peek().k) >= 0) { const op = next().k; left = { n: "bin", op: op, a: left, b: unary() }; }
      return left;
    }
    function unary() {
      if (peek().k === "-") { next(); return { n: "neg", a: unary() }; }
      if (peek().k === "+") { next(); return unary(); }
      if (peek().k === "not") { next(); return { n: "not", a: unary() }; }
      return postfix();
    }
    function args(close) {
      const pos_ = [], kw = {};
      while (peek().k !== close) {
        if (peek().k === "name" && peek(1).k === "=") { const k = next().v; next(); kw[k] = expr(); }
        else pos_.push(expr());
        if (peek().k === ",") next(); else break;
      }
      expect(close);
      return { pos: pos_, kw: kw };
    }
    function subscript() {
      let parts = [null, null, null], i = 0, isSlice = false;
      if (peek().k !== ":") parts[0] = expr();
      while (peek().k === ":") { isSlice = true; next(); i++; if (i > 2) throw err("SyntaxError", "invalid syntax"); if (peek().k !== ":" && peek().k !== "]") parts[i] = expr(); }
      expect("]");
      return isSlice ? { n: "slice", start: parts[0], stop: parts[1], step: parts[2] } : parts[0];
    }
    function postfix() {
      let node = atom();
      for (;;) {
        if (peek().k === "[") { next(); node = { n: "index", obj: node, key: subscript() }; }
        else if (peek().k === ".") {
          next();
          const name = expect("name").v;
          if (peek().k !== "(") throw new Unsupported("Attributes without () aren't in this playground.");
          next();
          node = { n: "method", obj: node, name: name, args: args(")") };
        } else if (peek().k === "(") {
          if (node.n !== "name") throw err("SyntaxError", "invalid syntax");
          next();
          node = { n: "call", name: node.v, args: args(")") };
        } else return node;
      }
    }
    function atom() {
      const t = peek();
      checkUnsupported();
      if (t.k === "num" || t.k === "str") { next(); return { n: "const", v: t.v }; }
      if (t.k === "True" || t.k === "False" || t.k === "None") { next(); return { n: "const", v: t.k === "None" ? null : t.k === "True" }; }
      if (t.k === "name") { next(); return { n: "name", v: t.v }; }
      if (t.k === "[") { next(); const a = args("]"); return { n: "list", items: a.pos }; }
      if (t.k === "(") {
        next();
        if (peek().k === ")") { next(); return { n: "tuple", items: [] }; }
        const first = expr();
        if (peek().k === ")") { next(); return first; }
        const items = [first];
        while (peek().k === ",") { next(); if (peek().k === ")") break; items.push(expr()); }
        expect(")");
        return { n: "tuple", items: items };
      }
      if (t.k === "{") {
        next();
        const pairs = [];
        while (peek().k !== "}") {
          const k = expr();
          if (peek().k !== ":") throw new Unsupported("Sets aren't in this playground.");
          next();
          pairs.push([k, expr()]);
          if (peek().k === ",") next(); else break;
        }
        expect("}");
        return { n: "dict", pairs: pairs };
      }
      if (t.k === "end") throw err("SyntaxError", "incomplete input");
      throw err("SyntaxError", "invalid syntax");
    }
    function exprList() {
      // A bare tuple: a, b or 1, 2.
      const first = expr();
      if (peek().k !== ",") return first;
      const items = [first];
      while (peek().k === ",") { next(); if (peek().k === "end" || peek().k === "=") break; items.push(expr()); }
      return { n: "tuple", items: items };
    }

    let stmt;
    if (peek().k === "del") {
      next();
      const target = postfix();
      if (target.n !== "index" && target.n !== "name") throw err("SyntaxError", "cannot delete expression");
      stmt = { n: "del", target: target };
    } else {
      const left = exprList();
      const k = peek().k;
      if (k === "=") {
        next();
        const targets = left.n === "tuple" ? left.items : [left];
        targets.forEach(function (tg) {
          if (tg.n === "name" || tg.n === "index") return;
          if (tg.n === "const" && (tg.v === null || typeof tg.v === "boolean")) throw err("SyntaxError", "cannot assign to " + repr(tg.v));
          const what = tg.n === "call" || tg.n === "method" ? "function call" : tg.n === "const" ? "literal" : "expression";
          throw err("SyntaxError", "cannot assign to " + what + " here. Maybe you meant '==' instead of '='?");
        });
        if (peek().k === "end") throw err("SyntaxError", "invalid syntax");
        stmt = { n: "assign", target: left, value: exprList() };
      } else if (["+=", "-=", "*=", "/=", "//="].indexOf(k) >= 0) {
        next();
        if (left.n !== "name" && left.n !== "index") throw err("SyntaxError", "'" + (left.n === "tuple" ? "tuple" : "expression") + "' is an illegal expression for augmented assignment");
        stmt = { n: "aug", op: k.slice(0, -1), target: left, value: exprList() };
      } else stmt = { n: "expr", e: left };
    }
    if (peek().k !== "end") { checkUnsupported(); throw err("SyntaxError", "invalid syntax"); }
    return stmt;
  }

  // ---------- evaluation ----------
  function evaluate(node, env, out) {
    switch (node.n) {
      case "const": return node.v;
      case "name":
        if (Object.prototype.hasOwnProperty.call(env, node.v)) return env[node.v];
        if (BUILTINS[node.v]) throw new Unsupported("Using " + node.v + " without () isn't in this playground.");
        throw err("NameError", "name '" + node.v + "' is not defined");
      case "list": return mkList(node.items.map(function (x) { return evaluate(x, env, out); }));
      case "tuple": return mkTuple(node.items.map(function (x) { return evaluate(x, env, out); }));
      case "dict": {
        const d = mkDict([]);
        node.pairs.forEach(function (kv) { const k = evaluate(kv[0], env, out); setItem(d, k, evaluate(kv[1], env, out)); });
        return d;
      }
      case "neg": {
        const v = evaluate(node.a, env, out);
        if (!isNum(v)) throw err("TypeError", "bad operand type for unary -: '" + typeName(v) + "'");
        return numResult(-numVal(v), v instanceof Float);
      }
      case "not": return !truthy(evaluate(node.a, env, out));
      case "bin": return arith(node.op, evaluate(node.a, env, out), evaluate(node.b, env, out));
      case "cmp": return compare(node.op, evaluate(node.a, env, out), evaluate(node.b, env, out));
      case "index": return getItem(evaluate(node.obj, env, out), evalKey(node.key, env, out));
      case "method": {
        const obj = evaluate(node.obj, env, out);
        return callMethod(obj, node.name, node.args.pos.map(function (x) { return evaluate(x, env, out); }), evalKw(node.args.kw, env, out));
      }
      case "call": {
        if (Object.prototype.hasOwnProperty.call(env, node.name)) throw err("TypeError", "'" + typeName(env[node.name]) + "' object is not callable");
        const f = BUILTINS[node.name];
        if (!f) {
          if (["dict", "range", "enumerate", "zip", "input", "open", "set", "map", "filter"].indexOf(node.name) >= 0) throw new Unsupported(node.name + "() isn't in this playground.");
          throw err("NameError", "name '" + node.name + "' is not defined");
        }
        const kw = evalKw(node.args.kw, env, out);
        if (Object.keys(kw).length && node.name !== "sorted") throw new Unsupported("Keyword arguments to " + node.name + "() aren't in this playground.");
        return f(node.args.pos.map(function (x) { return evaluate(x, env, out); }), kw, out);
      }
    }
    throw err("SyntaxError", "invalid syntax");
  }
  function evalKey(key, env, out) {
    if (key && key.n === "slice") {
      const part = function (x) { return x ? evaluate(x, env, out) : null; };
      return { t: "slice", start: part(key.start), stop: part(key.stop), step: part(key.step) };
    }
    return evaluate(key, env, out);
  }
  function evalKw(kw, env, out) {
    const o = {};
    Object.keys(kw).forEach(function (k) { o[k] = evaluate(kw[k], env, out); });
    return o;
  }
  function assign(target, value, env, out) {
    if (target.n === "name") { env[target.v] = value; return; }
    if (target.n === "index") { setItem(evaluate(target.obj, env, out), evalKey(target.key, env, out), value); return; }
    const items = iterate(value), n = target.items.length;
    if (items.length > n) throw err("ValueError", "too many values to unpack (expected " + n + ")");
    if (items.length < n) throw err("ValueError", "not enough values to unpack (expected " + n + ", got " + items.length + ")");
    target.items.forEach(function (t, i) { assign(t, items[i], env, out); });
  }

  // Runs one line. Returns {prints, value, error, unsupported}; value is the repr
  // of the line's value, or null when there is nothing to show.
  function exec(line, env) {
    const out = [];
    try {
      const s = parse(line);
      let value = null;
      if (s.n === "expr") { const v = evaluate(s.e, env, out); value = v === null ? null : repr(v); }
      else if (s.n === "assign") assign(s.target, evaluate(s.value, env, out), env, out);
      else if (s.n === "aug") {
        const cur = evaluate(s.target, env, out), v = evaluate(s.value, env, out);
        let res;
        if (s.op === "+" && cur && cur.t === "list") { iterate(v).forEach(function (x) { cur.a.push(x); }); res = cur; }
        else res = arith(s.op, cur, v);
        assign(s.target, res, env, out);
      } else if (s.n === "del") {
        if (s.target.n === "name") {
          if (!Object.prototype.hasOwnProperty.call(env, s.target.v)) throw err("NameError", "name '" + s.target.v + "' is not defined");
          delete env[s.target.v];
        } else delItem(evaluate(s.target.obj, env, out), evalKey(s.target.key, env, out));
      }
      return { prints: out, value: value, error: null };
    } catch (e) {
      if (e instanceof PyError) return { prints: out, value: null, error: e.type + ": " + e.msg };
      if (e instanceof Unsupported) return { prints: out, value: null, error: null, unsupported: e.msg };
      throw e;
    }
  }

  // Runs the setup lines, then each line in order. Returns each line's result
  // plus the variables' reprs and type names afterwards.
  function run(setup, lines) {
    const env = {};
    setup.forEach(function (l) { exec(l, env); });
    const results = lines.map(function (l) { return exec(l, env); });
    const vars = {}, types = {};
    Object.keys(env).forEach(function (k) { vars[k] = repr(env[k]); types[k] = typeName(env[k]); });
    return { results: results, vars: vars, types: types };
  }

  // ---------- widget ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function snapshot(env) {
    const s = {};
    Object.keys(env).forEach(function (k) { s[k] = repr(env[k]); });
    return s;
  }

  function build(root) {
    const setup = (root.dataset.setup || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    const tries = (root.dataset.try || "").split("|").map(function (l) { return l.trim(); }).filter(Boolean);
    let env, count;

    const head = el("div", "pp-setup");
    head.append(el("span", "pp-label", "Already run:"));
    const setupCode = el("pre", "pp-code");
    setupCode.append(el("code", null, setup.join("\n")));
    head.append(setupCode);

    const buttons = el("div", "pp-buttons");
    buttons.append(el("span", "pp-label", "Try:"));
    const form = el("form", "pp-form");
    const prompt = el("span", "pp-prompt", "In [ ]:");
    const input = el("input", "pp-input");
    input.type = "text";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("aria-label", "A line of Python to run");
    input.placeholder = "Type a line of Python, then press Enter";
    const runBtn = el("button", "pp-run", "Run");
    runBtn.type = "submit";
    const resetBtn = el("button", "pp-reset", "Reset");
    resetBtn.type = "button";
    form.append(prompt, input, runBtn, resetBtn);
    const log = el("div", "pp-log");
    log.setAttribute("aria-live", "polite");
    const showVars = root.dataset.show === "vars";
    const panel = el("div", "pp-vars");

    // The Variables panel: one row per name, marking the ones `changed` lists.
    function drawVars(changed, label) {
      panel.textContent = "";
      const head = el("div", "pp-vars-head");
      head.append(el("span", "pp-label", "Variables"));
      if (label) head.append(el("span", "pp-vars-key", label));
      panel.append(head);
      const names = Object.keys(env);
      if (!names.length) { panel.append(el("p", "pp-empty", "No variables.")); return; }
      const table = el("table", "pp-vars-table");
      const hr = el("tr");
      ["name", "value", "type"].forEach(function (h) { hr.append(el("th", null, h)); });
      table.append(hr);
      names.forEach(function (k) {
        const row = el("tr", changed.indexOf(k) >= 0 ? "pp-changed" : null);
        const name = el("td"); name.append(el("code", "pp-name", k));
        const value = el("td"); value.append(el("code", null, repr(env[k])));
        const type = el("td"); type.append(el("code", "pp-type", typeName(env[k])));
        row.append(name, value, type);
        table.append(row);
      });
      panel.append(table);
    }

    function reset() {
      env = {};
      setup.forEach(function (l) { exec(l, env); });
      count = 0;
      log.textContent = "";
      log.append(el("p", "pp-empty", "Nothing run yet. Pick a line above or type your own."));
      if (showVars) drawVars([], "");
    }

    function runLine(line) {
      line = line.trim();
      if (!line) return;
      const before = snapshot(env);
      const r = exec(line, env);
      const after = snapshot(env);
      if (count === 0) log.textContent = "";
      count++;
      const entry = el("div", "pp-entry");
      const inLine = el("div", "pp-in");
      inLine.append(el("span", "pp-prompt", "In [" + count + "]:"), el("code", null, line));
      entry.append(inLine);
      r.prints.forEach(function (p) { entry.append(el("pre", "pp-out", p)); });
      if (r.value !== null) entry.append(el("pre", "pp-out", r.value));
      if (r.error) entry.append(el("pre", "pp-out pp-err", r.error));
      if (r.unsupported) entry.append(el("p", "pp-note", r.unsupported + " This playground runs only simple lines like the buttons. Try it in your notebook."));
      const changed = Object.keys(after).filter(function (k) { return before[k] !== after[k]; });
      const removed = Object.keys(before).filter(function (k) { return !(k in after); });
      changed.forEach(function (k) {
        const p = el("p", "pp-state");
        p.append(el("code", null, k), document.createTextNode(" is now "), el("code", null, after[k]));
        entry.append(p);
      });
      removed.forEach(function (k) {
        const p = el("p", "pp-state");
        p.append(el("code", null, k), document.createTextNode(" no longer exists"));
        entry.append(p);
      });
      if (!r.prints.length && r.value === null && !r.error && !r.unsupported && !changed.length && !removed.length) entry.append(el("p", "pp-state", "No output."));
      log.append(entry);
      if (showVars) drawVars(changed, changed.length ? "marked: changed by In [" + count + "]" : "In [" + count + "] changed nothing");
      while (log.children.length > 8) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }

    tries.forEach(function (t) {
      const b = el("button", "pp-try", t);
      b.type = "button";
      b.addEventListener("click", function () { input.value = t; runLine(t); });
      buttons.append(b);
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); runLine(input.value); input.select(); });
    resetBtn.addEventListener("click", function () { reset(); input.value = ""; });

    if (showVars) root.append(head, panel, buttons, form, log);
    else root.append(head, buttons, form, log);
    reset();
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { run: run };
  // The script is loaded once, at the first playground, so wait for the page to
  // finish loading to find the ones further down.
  function init() { document.querySelectorAll(".python-playground").forEach(build); }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
