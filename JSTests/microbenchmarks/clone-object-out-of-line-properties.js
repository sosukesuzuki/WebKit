function test(object) {
    return { ...object };
}
noInline(test);

let object = { };
for (let key of "abcdefghijkl")
    object[key] = key;
let sum = 0;
for (let i = 0; i < 1e6; ++i)
    sum += test(object).l.length;

if (sum !== 1e6)
    throw new Error("Bad result: " + sum);
