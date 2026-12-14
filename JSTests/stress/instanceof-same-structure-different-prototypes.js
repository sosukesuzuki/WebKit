//@ requireOptions("--useConcurrentJIT=false")

function shouldBe(actual, expected, message) {
    if (actual !== expected)
        throw new Error(`${message}: expected ${expected} but got ${actual}`);
}

function checkCompiles(func, limit, message) {
    // numberOfDFGCompiles returns a huge number when the DFG is disabled.
    const compiles = numberOfDFGCompiles(func);
    if (compiles < 1000000 && compiles > limit)
        throw new Error(`${message} keeps recompiling: ${compiles}`);
}

class A { }
class B { }
class C extends B { }

// One structure, several prototypes: hits and misses share the structure.
{
    function test(value, constructor) { return value instanceof constructor; }
    noInline(test);

    const c = new C;
    for (let i = 0; i < testLoopCount; ++i) {
        shouldBe(test(c, A), false, "c instanceof A");
        shouldBe(test(c, B), true, "c instanceof B");
        shouldBe(test(c, C), true, "c instanceof C");
    }

    checkCompiles(test, 2, "instanceof with a single structure and many prototypes");
}

// The prototype changes after the code was optimized for one prototype. The results must stay correct.
{
    function test(value, constructor) { return value instanceof constructor; }
    noInline(test);

    const b = new B;
    const c = new C;
    for (let i = 0; i < testLoopCount; ++i) {
        shouldBe(test(b, B), true, "b instanceof B");
        shouldBe(test(c, B), true, "c instanceof B");
    }
    for (let i = 0; i < testLoopCount; ++i) {
        shouldBe(test(b, C), false, "b instanceof C");
        shouldBe(test(c, C), true, "c instanceof C");
        shouldBe(test(b, A), false, "b instanceof A");
    }

    checkCompiles(test, 3, "instanceof whose prototype changed");
}

// A single prototype still works, including for primitives.
{
    function test(value, constructor) { return value instanceof constructor; }
    noInline(test);

    const values = [new A, new B, new C, 42, "string", null, undefined];
    const expected = [false, true, true, false, false, false, false];
    for (let i = 0; i < testLoopCount; ++i) {
        for (let j = 0; j < values.length; ++j)
            shouldBe(test(values[j], B), expected[j], "values[" + j + "] instanceof B");
    }
}
