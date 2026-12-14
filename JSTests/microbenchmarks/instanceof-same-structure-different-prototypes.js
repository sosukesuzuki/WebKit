//@ $skipModes << :lockdown if $buildType == "debug"

class A { }
class B { }
class C { }

// The same structure is tested against a different prototype each time.
function test(value, constructors) {
    let result = 0;
    for (let i = 0; i < constructors.length; ++i) {
        if (value instanceof constructors[i])
            result += i + 1;
    }
    return result;
}
noInline(test);

const constructors = [A, B, C];
const value = new B;
for (let i = 0; i < 1e6; ++i) {
    if (test(value, constructors) !== 2)
        throw new Error("bad result");
}
