// Jump offsets are 16-bit in narrow instructions, and longer ones are stored out of line.
// Put every kind of jump at distances around 2^7, one byte at a time, and some of them around 2^15.

function shouldBe(actual, expected, message) {
    if (actual !== expected)
        throw new Error(message + ": expected " + expected + " but got " + actual);
}

// Emits exactly `bytes` bytes: "t = u" is a 3-byte op_mov, and "t = u < v" is a 4-byte op_less.
// An op_mov replaces a preceding one to the same register, so alternate the destination.
function filler(bytes, separator) {
    let lessCount = bytes % 3;
    let movCount = (bytes - 4 * lessCount) / 3;
    return ("t = u < v" + separator).repeat(lessCount) + ("s = u" + separator + "t = u" + separator).repeat(movCount >> 1) + ("s = u" + separator).repeat(movCount & 1);
}

// Replaces @ with a filler of statements, and # with a filler of expressions.
function build(constructor, parameters, body, bytes) {
    body = body.replaceAll("@", () => filler(bytes, "; ")).replaceAll("#", () => filler(bytes, ", "));
    return constructor(parameters, "let r = 0, s = 0, t = 0, u = 1, v = 2; " + body);
}

// Parameters, body, and then pairs of arguments and the expected result.
const kinds = {
    jfalse: ["a", "if (a) { @ r = 1; } return r;", [[true], 1], [[false], 0], [["a"], 1], [[""], 0]],
    jtrue: ["a", "if (!a) { @ r = 1; } return r;", [[true], 0], [[false], 1], [["a"], 0], [[""], 1]],
    jmp: ["a", "if (a) r = 1; else { @ r = 2; } return r;", [[true], 1], [[false], 2]],
    less: ["a, b", "if (a < b) { @ r = 1; } return r;", [[1, 2], 1], [[2, 1], 0], [[1.5, 2.5], 1], [["b", "a"], 0]],
    lesseq: ["a, b", "if (a <= b) { @ r = 1; } return r;", [[1, 1], 1], [[2, 1], 0], [[1.5, 2.5], 1], [["b", "a"], 0]],
    greater: ["a, b", "if (a > b) { @ r = 1; } return r;", [[1, 2], 0], [[2, 1], 1], [[1.5, 2.5], 0], [["b", "a"], 1]],
    greatereq: ["a, b", "if (a >= b) { @ r = 1; } return r;", [[1, 2], 0], [[1, 1], 1], [[1.5, 2.5], 0], [["b", "a"], 1]],
    unsignedLess: ["a, b", "if ((a >>> 0) < (b >>> 0)) { @ r = 1; } return r;", [[1, 2], 1], [[-1, 1], 0]],
    equal: ["a, b", "if (a == b) { @ r = 1; } return r;", [[1, 1], 1], [[1, 2], 0], [["1", 1], 1], [["1", 2], 0]],
    notEqual: ["a, b", "if (a != b) { @ r = 1; } return r;", [[1, 1], 0], [[1, 2], 1], [["1", 1], 0], [["1", 2], 1]],
    strictEqual: ["a, b", "if (a === b) { @ r = 1; } return r;", [[1, 1], 1], [[1, 2], 0], [["ab", "ab"], 1], [[1.5, 2.5], 0]],
    strictNotEqual: ["a, b", "if (a !== b) { @ r = 1; } return r;", [[1, 1], 0], [[1, 2], 1], [["ab", "ab"], 0], [[1.5, 2.5], 1]],
    isNull: ["a", "if (a == null) { @ r = 1; } return r;", [[null], 1], [[undefined], 1], [[0], 0], [[{ }], 0]],
    isNotNull: ["a", "if (a != null) { @ r = 1; } return r;", [[null], 0], [[undefined], 0], [[0], 1], [[{ }], 1]],
    nullishCoalescing: ["a", "return a ?? (# 4);", [[null], 4], [[undefined], 4], [[0], 0]],
    optionalChaining: ["a", "return a?.[(# 'p')];", [[null], undefined], [[{ p: 3 }], 3]],
    // The target labels of op_jneq_ptr and op_iterator_close_check are followed by a metadata ID.
    call: ["f, a", "return f.call((# null), a);", [[x => x + 1, 1], 2], [[{ call(_, x) { return x + 2; } }, 1], 3]],
    apply: ["f, a", "return f.apply((# null), [a]);", [[x => x + 1, 1], 2], [[{ apply(_, x) { return x[0] + 2; } }, 1], 3]],
    forOf: ["iterable", "for (let x of iterable) { if (x === 2) { @ break; } r += x; } return r;",
        [[[1, 2, 3]], 1], [[[1, 3]], 4], [[new Set([1, 2, 3])], 1], [["ab"], "0ab"]],
    forIn: ["o", "for (let k in o) { if (o.hasOwnProperty(k)) { @ r += o[k]; } } return r;",
        [[{ a: 1, b: 2 }], 3], [[{ __proto__: { a: 1 }, b: 2 }], 2]],
    doWhile: ["n", "do { @ ++r; } while (r < n); return r;", [[0], 1], [[3], 3]],
    loop: ["n", "for (let i = 0; i < n; ++i) { if (i === 1) continue; @ ++r; } return r;", [[0], 0], [[1], 1], [[3], 2]],
    switchCase: ["a", "switch (a) { case 0: @ r = 1; break; case 1: r = 2; break; case 2: r = 3; break; default: r = 4; } return r;",
        [[0], 1], [[1], 2], [[2], 3], [[3], 4]],
    tryFinally: ["a", "try { if (a) return 1; @ r = 2; } finally { ++r; } return r;", [[true], 1], [[false], 3]],
};

function test(name, bytes) {
    let [parameters, body, ...cases] = kinds[name];
    let f = build(Function, parameters, body, bytes);
    for (let [args, expected] of cases)
        shouldBe(f(...args), expected, name + " with " + bytes + " bytes of filler");
}

for (let name in kinds) {
    for (let bytes = 95; bytes <= 130; ++bytes)
        test(name, bytes);
}

for (let name of ["jfalse", "jmp", "call", "doWhile"]) {
    for (let bytes = 32768 - 35; bytes <= 32768; bytes += 5)
        test(name, bytes);
}
