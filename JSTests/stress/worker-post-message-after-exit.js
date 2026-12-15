//@ runDefault
// Messages to a worker that has exited must be discarded, not queued.

asyncTestStart(1);

const count = 100;
const size = 1024 * 1024;

// With no onmessage handler, the worker exits by itself.
const worker = new Worker("1", { source: "string" });

setTimeout(() => {
    const before = MemoryFootprint().current;
    for (let i = 0; i < count; ++i) {
        const buffer = new ArrayBuffer(size);
        new Uint8Array(buffer).fill(1);
        worker.postMessage(buffer, [buffer]);
    }

    let attempts = 0;
    function check()
    {
        gc();
        if (MemoryFootprint().current - before < count * size / 2) {
            asyncTestPassed();
            return;
        }
        if (++attempts === 50)
            throw new Error("messages to an exited worker are retained");
        setTimeout(check, 100);
    }
    check();
}, 500);
