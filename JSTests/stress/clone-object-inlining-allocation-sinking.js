function shouldBe(actual, expected) {
    if (!Object.is(actual, expected))
        throw new Error(`Expected ${String(expected)} but got ${String(actual)}`);
}

function exitWhileSunk(source, value) {
    let first = { ...source };
    source.b = value;
    let second = { ...first, a: 10 };
    let sum = value + 1;
    if (typeof sum === "string")
        return [first, second];
    return first.a + second.a + second.c;
}
noInline(exitWhileSunk);

for (let i = 0; i < testLoopCount; ++i)
    shouldBe(exitWhileSunk({ a: 1, b: 2, c: 3 }, i), 14);
shouldBe(JSON.stringify(exitWhileSunk({ a: 1, b: 2, c: 3 }, "exit")), `[{"a":1,"b":2,"c":3},{"a":10,"b":2,"c":3}]`);

function escapeSometimes(source, shouldEscape) {
    let result = { ...source };
    result.self = result;
    return shouldEscape ? result : result.a;
}
noInline(escapeSometimes);

for (let i = 0; i < testLoopCount; ++i) {
    let result = escapeSometimes({ a: i, self: null, b: 0.5 }, !(i % 8));
    if (i % 8)
        shouldBe(result, i);
    else {
        shouldBe(result.a, i);
        shouldBe(result.self, result);
        shouldBe(result.b, 0.5);
    }
}

function exitWithButterfly(source, value) {
    let result = { ...source };
    let sum = value + 1;
    return typeof sum === "string" ? result : result.h;
}
noInline(exitWithButterfly);

let large = { };
for (let key of "abcdefgh")
    large[key] = key;
for (let i = 0; i < testLoopCount; ++i)
    shouldBe(exitWithButterfly(large, i), "h");
shouldBe(JSON.stringify(exitWithButterfly(large, "exit")), JSON.stringify(large));

function overwriteSource(state) {
    for (let i = 0; i < 4; ++i) {
        state = { ...state };
        state = { ...state, count: state.count + 1 };
    }
    return state;
}
noInline(overwriteSource);

for (let i = 0; i < testLoopCount; ++i) {
    let state = { count: i, name: "name" };
    let result = overwriteSource(state);
    shouldBe(result.count, i + 4);
    shouldBe(result.name, "name");
    shouldBe(state.count, i);
}
