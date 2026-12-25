function inlineCapacity(object) {
    return /\(\d+\/(\d+), /.exec(describe(object))[1];
}

for (let literal of ["{ }", "{ x: 1 }"]) {
    let alone = new Function(`return ${literal};`);
    let beforeSpread = new Function("source", `if (!source) return ${literal}; return { ...source, a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8 };`);
    if (inlineCapacity(beforeSpread()) !== inlineCapacity(alone()))
        throw new Error(`The spread changed the inline capacity of ${describe(beforeSpread())}`);
}

// Stores to a variable that may hold either object still count for the literal.
for (let initializer of ["{ x: 1 }; if (source) o = { ...source }", "!source ? { x: 1 } : { ...source }"]) {
    let create = new Function("source", `let o = ${initializer}; o.a = 1; o.b = 2; o.c = 3; o.d = 4; o.e = 5; return o;`);
    if (inlineCapacity(create()) < 6)
        throw new Error(`The spread shrank the inline capacity of ${describe(create())}`);
}
