function shouldBe(actual, expected) {
    if (actual !== expected)
        throw new Error("expected " + expected + " but got " + actual);
}

function objectField(a, store, read) {
    const outer = { p: "v" };
    const inner = { x: 1 };
    if (a) {
        if (store)
            outer.p = inner;
        inner.x;
    }
    if (read)
        return outer.p;
}
noInline(objectField);

function closureVariable(a, store, read) {
    let p = "v";
    const get = () => p;
    const inner = { x: 1 };
    if (a) {
        if (store)
            p = inner;
        inner.x;
    }
    if (read)
        return get();
}
noInline(closureVariable);

function arrayElement(a, store, read) {
    const outer = ["v", a];
    const inner = { x: 1 };
    if (a) {
        if (store)
            outer[0] = inner;
        inner.x;
    }
    if (read)
        return outer[0];
}
noInline(arrayElement);

for (const test of [objectField, closureVariable, arrayElement]) {
    for (let i = 0; i < testLoopCount; ++i)
        test(i % 7 !== 3, i % 2 === 0, false);

    // These read the field after an OSR exit.
    shouldBe(test(true, false, true), "v");
    shouldBe(test(true, true, true).x, 1);

    for (let i = 0; i < testLoopCount; ++i) {
        const a = i % 7 !== 3;
        const store = i % 2 === 0;
        const result = test(a, store, true);
        if (a && store)
            shouldBe(result.x, 1);
        else
            shouldBe(result, "v");
    }
}
