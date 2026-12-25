function test(object, array, rare) {
    let sum = 0;
    let saved = null;
    for (let i = 0; i < 1000; ++i) {
        if (i === rare)
            saved = { ...object };
        sum = (sum + object.x + object.y + object.inner.z + array[i & 7]) | 0;
    }
    return saved ? saved : sum;
}
noInline(test);

let object = { x: 1, y: 2, inner: { z: 3 } };
let array = [1, 2, 3, 4, 5, 6, 7, 8];
for (let i = 0; i < 2e4; ++i) {
    let result = test(object, array, -1);
    if (result !== 10500)
        throw new Error("Bad result: " + result);
}
