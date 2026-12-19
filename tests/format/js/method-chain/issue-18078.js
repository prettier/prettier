for (let [l, n] of Object.entries(e)) {
  let [r, I, a] = n,
    [s, o] = r.split(/ /),
    d = Object.assign({ method: s, url: o }, I);
  (f3.has(t) || f3.set(t, new Map()),
    f3.get(t).set(l, { scope: t, methodName: l, endpointDefaults: d, decorations: a }));
}

function getAssistantMessage(t) {
  return { role: "assistant", content: t.tool_calls.filter(AA).map((e) => ({ type: "tool_use", id: e.id, name: e.function.name, input: JSON.parse(e.function.arguments) })) };
}

function a() {
  return t.path(I).post(Object.assign(Object.assign({}, Bg(l)), { contentType: "application/json", headers: Object.assign({ accept: "application/json" }, (r = l.requestOptions) === null || r === void 0 ? void 0 : r.headers), body: $kt(e) }));
}

function assert(pet) {
  expect(pet).to.have.property("OwnerAddress").that.deep.equals({ AddressLine1: "Alexanderstrasse", AddressLine2: "", PostalCode: "10999", Region: "Berlin", City: "Berlin", Country: "DE" });
}
