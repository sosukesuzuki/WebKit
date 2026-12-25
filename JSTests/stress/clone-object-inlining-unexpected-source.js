function shouldBe(actual, expected) {
    if (!Object.is(actual, expected))
        throw new Error(`Expected ${String(expected)} but got ${String(actual)}`);
}

function shouldBeCopyOf(result, source) {
    shouldBe(Object.getPrototypeOf(result), Object.prototype);
    shouldBe(Object.isExtensible(result), true);
    shouldBe(Stamp.has(result), false);

    source = Object(source);
    let keys = Reflect.ownKeys(source).filter((key) => Object.getOwnPropertyDescriptor(source, key).enumerable);
    let resultKeys = Reflect.ownKeys(result);
    shouldBe(resultKeys.length, keys.length);
    keys.forEach((key, index) => {
        shouldBe(resultKeys[index], key);
        let descriptor = Object.getOwnPropertyDescriptor(result, key);
        shouldBe(descriptor.value, source[key]);
        shouldBe(descriptor.writable && descriptor.enumerable && descriptor.configurable, true);
    });
}

class Stamp extends function (object) { return object; } {
    #field = 1;
    static has(object) { return #field in object; }
}

function create() {
    return { a: 1, b: 2 };
}

function clone(object) {
    return { ...object };
}
noInline(clone);

let sources = [
    undefined, null, 42, "ab", Symbol(), 1n, { }, { b: 1, a: 2 }, [1, 2],
    Object.assign(create(), { 0: "indexed" }),
    Object.assign(create(), { [Symbol()]: "symbol" }),
    Object.defineProperty(create(), "b", { enumerable: false }),
    Object.defineProperty(create(), "b", { writable: false }),
    Object.defineProperty(create(), "b", { get() { return 3; } }),
    Object.setPrototypeOf(create(), { inherited: 1 }),
    Object.setPrototypeOf(create(), null),
    Object.preventExtensions(create()),
    Object.freeze(create()),
    Object.getPrototypeOf(Object.create(create())),
    { ["__proto__"]: 1 },
    new Stamp(create()),
    new Proxy(create(), { }),
    createGlobalObject().eval("({ a: 1, b: 2 })"),
];

for (let i = 0; i < testLoopCount; ++i)
    shouldBe(clone(create()).b, 2);
for (let source of sources)
    shouldBeCopyOf(clone(source), source);

// Each source is also the first one that its site sees.
sources.forEach((source, index) => {
    let clone = new Function("object", `return { ...object }; // ${index}`);
    shouldBeCopyOf(clone(source), source);
    shouldBeCopyOf(clone(source), source);
});

function cloneInTry(object, counter) {
    let before = counter.value;
    try {
        object = { ...object };
    } catch {
        return object;
    }
    return counter.value - before;
}
noInline(cloneInTry);

let counter = { value: 0 };
let increments = { get a() { return ++counter.value; } };
let throws = { get a() { throw 1; } };
for (let i = 0; i < testLoopCount; ++i) {
    shouldBe(cloneInTry(increments, counter), 1);
    if (!(i % 100))
        shouldBe(cloneInTry(throws, counter), throws);
}

function cloneLate(object, shouldClone) {
    return shouldClone ? { ...object } : object;
}
noInline(cloneLate);

for (let shouldClone of [false, true]) {
    let source = create();
    for (let i = 0; i < testLoopCount; ++i) {
        let result = cloneLate(source, shouldClone);
        shouldBe(result !== source, shouldClone);
        shouldBe(result.b, 2);
    }
}

function cloneShortLivedStructure(object) {
    return { ...object };
}
noInline(cloneShortLivedStructure);

for (let i = 0; i < 4; ++i) {
    (function () {
        let source = { ["key" + i]: i };
        let result;
        for (let j = 0; j < testLoopCount / 4; ++j)
            result = cloneShortLivedStructure(source);
        shouldBeCopyOf(result, source);
    })();
    fullGC();
}
