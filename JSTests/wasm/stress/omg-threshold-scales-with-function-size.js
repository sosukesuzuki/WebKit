//@ skip unless $isOMGPlatform
//@ runDefaultWasm("--useDollarVM=1", "--useConcurrentJIT=0")

// The BBQ->OMG threshold grows with the function size, even when the scaled threshold
// is only slightly above maximumExecutionCountsBetweenCheckpointsForUpperTiers.

function leb(value) {
    const bytes = [];
    do {
        let byte = value & 0x7f;
        value >>>= 7;
        if (value)
            byte |= 0x80;
        bytes.push(byte);
    } while (value);
    return bytes;
}

function section(id, bytes) {
    return [id, ...leb(bytes.length), ...bytes];
}

// All functions execute the same instructions, so every call charges the same amount. Only the dead padding differs.
function callsInBBQ(size) {
    const padding = new Array(size - 9).fill(0x01);
    // no locals; block; br 0; nop...; end; i32.const 0; drop; local.get 0; end
    const body = [0x00, 0x02, 0x40, 0x0c, 0x00, ...padding, 0x0b, 0x41, 0x00, 0x1a, 0x20, 0x00, 0x0b];
    const f = new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array([
        0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
        ...section(1, [1, 0x60, 1, 0x7f, 1, 0x7f]), // (i32) -> i32
        ...section(3, [1, 0]),
        ...section(7, [1, 1, 0x66, 0, 0]), // export "f"
        ...section(10, [1, ...leb(body.length), ...body]),
    ]))).exports.f;

    let calls = 0;
    for (let i = 0; i < 1e5; ++i) {
        f(i);
        const [bbq, omg] = $vm.wasmCalleeIDs(f);
        if (omg)
            return calls;
        if (bbq)
            ++calls;
    }
    throw new Error(`function of size ${size} did not tier up to OMG`);
}

// The scaled thresholds are 32421, 42045 and 54525.
const sizes = [256, 512, 1024];
const calls = sizes.map(callsInBBQ);
for (let i = 1; i < sizes.length; ++i) {
    const ratio = calls[i] / calls[i - 1];
    if (!(ratio > 1.25 && ratio < 1.35))
        throw new Error(`expected the threshold to grow by about 1.3x from size ${sizes[i - 1]} to ${sizes[i]}, but the calls in BBQ were ${calls.join(", ")}`);
}
