function quote(string, last) {
    return (last === -1 && "\"" + string + "\"") || "\"" + string.slice(last);
}

function append(strings, count) {
    let json = "";
    for (let i = 0; i < count; ++i)
        json += quote(strings[i & 7], -1);
    return json;
}
noInline(append);

const strings = ["ab", "cde", "fghi", "j", "klm", "no", "pqrst", "u"];
let length = 0;
for (let i = 0; i < 2e4; ++i)
    length += append(strings, 64).length;
if (length !== 2e4 * 8 * (21 + 16))
    throw new Error("bad length: " + length);
