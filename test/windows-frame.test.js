const test = require("node:test"),
  assert = require("node:assert/strict");
const { missingMonitor } = require("../app/windows-frame");
test("Windows fallback requires an unambiguous missing display", () => {
  const displays = [{ id: 7 }, { id: 9 }],
    source = { display_id: "9" };
  const missing = (sources, id = 7) => missingMonitor(displays, sources, id);
  assert.equal(missing([source]), true);
  for (const sources of [
    [],
    [{}],
    [source, source],
    [{ display_id: "42" }],
    [{ display_id: "7" }],
  ])
    assert.equal(missing(sources), false);
  assert.equal(missing([source], 42), false);
  assert.equal(missing([source], 9), false);
});
