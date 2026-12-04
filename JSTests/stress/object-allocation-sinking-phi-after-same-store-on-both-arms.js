function shouldBe(actual, expected) {
    if (actual !== expected)
        throw new Error("expected " + expected + " but got " + actual);
}

// The inner merge point needs no Phi for outer.p, but the outer one does.
function overString(a, b) {
    const outer = { p: "v" };
    const inner = { x: 1 };
    if (a) {
        if (b)
            outer.p = inner;
        else
            outer.p = inner;
        inner.x;
    }
    return outer.p;
}
noInline(overString);

function overObject(a, b) {
    const first = { x: 2 };
    const outer = { p: first };
    const inner = { x: 1 };
    if (a) {
        if (b)
            outer.p = inner;
        else
            outer.p = inner;
        inner.x;
    }
    return outer.p;
}
noInline(overObject);

for (let i = 0; i < testLoopCount; ++i) {
    const a = i % 7 !== 3;
    const b = i % 2 === 0;
    const result = overString(a, b);
    if (a)
        shouldBe(result.x, 1);
    else
        shouldBe(result, "v");
    shouldBe(overObject(a, b).x, a ? 1 : 2);
}
