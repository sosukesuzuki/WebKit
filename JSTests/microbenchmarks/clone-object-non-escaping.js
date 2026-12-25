function area({ width, height, scale }) {
    return width * height * scale;
}

function test(options, scale) {
    return area({ ...options, scale });
}
noInline(test);

let options = { width: 2, height: 3, scale: 1, label: "label" };
let sum = 0;
for (let i = 0; i < 1e6; ++i)
    sum += test(options, i & 7);

if (sum !== 21e6)
    throw new Error("Bad result: " + sum);
