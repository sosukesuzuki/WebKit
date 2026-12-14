function shouldBe(actual, expected) {
    if (!Object.is(actual, expected))
        throw new Error(`expected ${String(expected)} but got ${String(actual)}`);
}

// Each shape is checked against the same expression written with `if` statements. That side never needs optimizing.
function and(a, b) {
    const result = () => {
        const left = a();
        if (left)
            return b();
        return left;
    };
    noDFG(result);
    return result;
}

function or(a, b) {
    const result = () => {
        const left = a();
        if (left)
            return left;
        return b();
    };
    noDFG(result);
    return result;
}
noDFG(and);
noDFG(or);

const shapes = [
    ["(a && b) || c", (a, b, c, d) => or(and(a, b), c)],
    ["(a || b) && c", (a, b, c, d) => and(or(a, b), c)],
    ["a && b && c && d", (a, b, c, d) => and(and(and(a, b), c), d)],
    ["((a && b) || c) && d", (a, b, c, d) => and(or(and(a, b), c), d)],
    ["(a && (b || c)) || d", (a, b, c, d) => or(and(a, or(b, c)), d)],
    ["(a && b) || (c && d)", (a, b, c, d) => or(and(a, b), and(c, d))],
    ["(!a && b) || !c", (a, b, c, d) => or(and(() => !a(), b), () => !c())],
    ["((a && b) ?? c) || d", (a, b, c, d) => or(() => and(a, b)() ?? c(), d)],
    ["((a ? b : c) && d) || a", (a, b, c, d) => or(and(() => a() ? b() : c(), d), a)],
    ["((a, b) && c) || d", (a, b, c, d) => or(and(() => { a(); return b(); }, c), d)],
    ["(false && a) || b", (a, b, c, d) => b],
    ["(1 || a) && b", (a, b, c, d) => b],
];

const values = [1, "", undefined, false];

let trace = "";
function v(name, value) {
    trace += name;
    return value;
}

for (const [source, build] of shapes) {
    noDFG(build);
    const traced = source.replace(/\b[abcd]\b/g, name => `v("${name}", ${name})`);
    const value = new Function("v", "a", "b", "c", "d", `return ${traced};`);
    // Here the result overwrites a variable that the expression itself reads.
    const intoOperand = new Function("a", "b", "c", "d", `a = ${source}; return a;`);
    noDFG(intoOperand);

    for (const a of values) {
        for (const b of values) {
            for (const c of values) {
                for (const d of [0, "d"]) {
                    trace = "";
                    const expected = build(() => v("a", a), () => v("b", b), () => v("c", c), () => v("d", d))();
                    const expectedTrace = trace;
                    trace = "";
                    shouldBe(value(v, a, b, c, d), expected);
                    shouldBe(trace, expectedTrace);
                    shouldBe(intoOperand(a, b, c, d), expected);
                }
            }
        }
    }
}

// Private names are loaded once in straight-line code, so a load that was skipped must not be reused.
class C {
    #a;
    #b;
    #c;
    constructor(a, b, c) {
        this.#a = a;
        this.#b = b;
        this.#c = c;
    }
    andOr() { return (this.#a && this.#b) || (this.#b, this.#c); }
    orAnd() { return (this.#a || this.#b) && (this.#b, this.#c); }
    chain() { return this.#a && this.#b && this.#c; }
    static brand(o) { return (#a in o && o.#b) || (#c in o && o.#c) || "none"; }
}
for (const a of values) {
    for (const b of values) {
        for (const c of values) {
            const object = new C(a, b, c);
            shouldBe(object.andOr(), or(and(() => a, () => b), () => c)());
            shouldBe(object.orAnd(), and(or(() => a, () => b), () => c)());
            shouldBe(object.chain(), and(and(() => a, () => b), () => c)());
            shouldBe(C.brand(object), or(or(() => b, () => c), () => "none")());
        }
    }
}
shouldBe(C.brand({}), "none");

function* generator(a) {
    return (a && (yield 1)) || (yield 2);
}
{
    const iterator = generator(true);
    shouldBe(iterator.next().value, 1);
    shouldBe(iterator.next(0).value, 2);
    shouldBe(iterator.next("end").value, "end");
    shouldBe(generator(false).next().value, 2);
}

function tail(n) {
    "use strict";
    return (n > 0 && n < 1e6) && tail(n - 1) || "done";
}
shouldBe(tail(100), "done");

// A call in the left operand is not a tail call, even where the whole expression is in tail position.
{
    let calls = 0;
    const call = () => { ++calls; return "wrong"; };
    const andOr = a => { "use strict"; return ((call(), a) && 1) || 2; };
    const orAnd = a => { "use strict"; return (!call() || a) && 2; };
    shouldBe(andOr(true), 1);
    shouldBe(andOr(false), 2);
    shouldBe(orAnd(true), 2);
    shouldBe(orAnd(0), 0);
    shouldBe(calls, 4);
}

// The result is always a string here, and the JIT tiers must agree when that stops being true.
function append(s, last) {
    return "<" + ((last === -1 && s) || "none");
}
noInline(append);
for (let i = 0; i < testLoopCount; ++i)
    shouldBe(append("x", i & 1 ? -1 : i), i & 1 ? "<x" : "<none");
shouldBe(append(0, -1), "<none");
shouldBe(append(42, -1), "<42");
shouldBe(append(true, -1), "<true");
