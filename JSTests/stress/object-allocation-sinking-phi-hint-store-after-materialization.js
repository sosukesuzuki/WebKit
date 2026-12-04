function shouldBe(actual, expected) {
    if (actual !== expected)
        throw new Error("expected " + expected + " but got " + actual);
}

function escape(object) { }
noInline(escape);

function test(a, b, read) {
    const outer = { p: "v" };
    const inner = { x: 1 };
    if (!a)
        return;
    if (b) {
        escape(inner);
        outer.p = inner;
    } else {
        escape(inner);
        outer.p = inner;
    }
    if (read)
        return outer.p;
}
noInline(test);

for (let i = 0; i < testLoopCount; ++i)
    test(i % 7 !== 3, i % 2 === 0, false);

// These read the field after an OSR exit.
shouldBe(test(true, true, true).x, 1);
shouldBe(test(true, false, true).x, 1);
