// The width of a jump in a generator is decided before the code that saves and restores registers is inserted at each
// yield. Check jumps whose offsets grow past what their instructions can hold, and those that only get close to it.

function shouldBe(actual, expected, message) {
    if (actual !== expected)
        throw new Error(message + ": expected " + expected + " but got " + actual);
}

// Emits exactly `bytes` bytes: "t = u" is a 3-byte op_mov, and "t = u < v" is a 4-byte op_less.
// An op_mov replaces a preceding one to the same register, so alternate the destination.
function filler(bytes) {
    let lessCount = bytes % 3;
    let movCount = (bytes - 4 * lessCount) / 3;
    return "t = u < v; ".repeat(lessCount) + "s = u; t = u; ".repeat(movCount >> 1) + "s = u; ".repeat(movCount & 1);
}

const GeneratorFunction = (function*() { }).constructor;

function run(generator) {
    let result = "";
    for (let step = generator.next(); ; step = generator.next(step.value + 1)) {
        result += step.value + ",";
        if (step.done)
            return result;
    }
}

// Parameters, body, and then pairs of arguments and the expected values. @ is the filler.
const kinds = {
    forward: ["a", "if (a) { r += yield 1; @ r += yield 2; } return r + u + v;", [[true], "1,2,8,"], [[false], "3,"]],
    forwardElse: ["a", "if (a) { r += yield 1; } else { @ r += yield 2; } return r + u + v;", [[true], "1,5,"], [[false], "2,6,"]],
    backward: ["n", "let i = 0; do { @ r += yield i; } while (++i < n); return r + u + v;", [[0], "0,4,"], [[3], "0,1,2,9,"]],
    // The target labels of op_jneq_ptr and op_iterator_close_check are followed by a metadata ID.
    call: ["f, a", "r = f.call(yield 1, a, yield 2); @ return r + u + v;",
        [[(x, y) => x + y, 1], "1,2,7,"], [[{ call(x, y, z) { return x + y + z; } }, 1], "1,2,9,"]],
    forOf: ["iterable", "for (let x of iterable) { if (x === 2) { @ r += yield x; break; } r += yield x; } return r + u + v;",
        [[[1, 2, 3]], "1,2,8,"], [[[1]], "1,5,"], [[new Set([1, 2, 3])], "1,2,8,"]],
};

function test(name, bytes) {
    let [parameters, body, ...cases] = kinds[name];
    let g = GeneratorFunction(parameters, "let r = 0, s = 0, t = 0, u = 1, v = 2; " + body.replaceAll("@", () => filler(bytes)));
    for (let [args, expected] of cases)
        shouldBe(run(g(...args)), expected, name + " with " + bytes + " bytes of filler");
}

for (let name in kinds) {
    for (let bytes = 20; bytes <= 130; bytes += 3)
        test(name, bytes);
}

for (let name of ["forward", "backward"]) {
    for (let bytes = 32768 - 120; bytes <= 32768; bytes += 8)
        test(name, bytes);
}
