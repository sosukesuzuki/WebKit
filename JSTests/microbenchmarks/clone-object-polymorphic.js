function test(object) {
    return { ...object };
}
noInline(test);

let objects = [{ a: 1, b: 2 }, { b: 1, a: 2, d: 3 }, { a: 3 }, { f: 1, g: 2, h: 3, a: 4 }];
let sum = 0;
for (let i = 0; i < 1e6; ++i)
    sum += test(objects[i & 3]).a;

if (sum !== 2.5e6)
    throw new Error("Bad result: " + sum);
