function shouldBe(actual, expected) {
    if (!Object.is(actual, expected))
        throw new Error(`Expected ${String(expected)} but got ${String(actual)}`);
}

// Has the default inline capacity of 6, whatever the caller adds to it.
function createEmptyObject() {
    return new Object;
}
noInline(createEmptyObject);

// Covers inline-only objects, each out-of-line capacity, and objects too large to be copied inline.
for (let count of [6, 7, 11, 15, 32, 33]) {
    let clone = new Function("object", `return { ...object }; // ${count}`);
    noInline(clone);

    let values = [1, 1.5, "string", undefined, null, { }, -0, NaN, 10n ** 30n, true];
    let source = createEmptyObject();
    for (let i = 0; i < count; ++i)
        source["p" + i] = values[i % values.length];

    let results = [];
    for (let i = 0; i < testLoopCount; ++i) {
        source.p0 = i;
        results[i % 4] = clone(source);
    }

    for (let result of results) {
        shouldBe(Object.getPrototypeOf(result), Object.prototype);
        shouldBe(Reflect.ownKeys(result).join(), Reflect.ownKeys(source).join());
        shouldBe(results[result.p0 % 4], result);
        for (let i = 1; i < count; ++i) {
            shouldBe(result["p" + i], values[i % values.length]);
            result["p" + i] = "replaced";
            shouldBe(source["p" + i], values[i % values.length]);
        }
    }
}

for (let deleted of ["b", "g", "h"]) {
    let clone = new Function("object", `return { ...object, added: 42 }; // ${deleted}`);
    noInline(clone);

    let source = createEmptyObject();
    for (let key of "abcdefgh")
        source[key] = key;
    delete source[deleted];

    let result;
    for (let i = 0; i < testLoopCount; ++i)
        result = clone(source);
    shouldBe(JSON.stringify(result), JSON.stringify(source).replace("}", `,"added":42}`));
}
