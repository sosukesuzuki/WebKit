function test(state, count) {
    return { ...state, count };
}
noInline(test);

let state = { id: 1, name: "name", count: 0, enabled: true, parent: null };
for (let i = 0; i < 1e6; ++i)
    state = test(state, i);

if (state.id + state.count !== 1e6)
    throw new Error("Bad result: " + JSON.stringify(state));
