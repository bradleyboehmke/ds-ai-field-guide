// The distance Explainer (paths/ml/widgets/distance-explainer.js) against pandas and
// scikit-learn. distance-explainer.cases.json holds the code strips the Explainer shows
// for its presets and for homes a reader dragged. tests/widgets/distance_reference.py
// runs them as written, after the Preprocessing with Pipelines lesson's own cells, and
// records the homes, the scaler's mean_ and scale_, each candidate's gaps and squares,
// the distances and what the lines print in distance-explainer.expected.json.
// scripts/build_widget_data.py writes the Explainer's data line from it. After changing
// a case, regenerate both with `make widget-fixtures`.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/ml/widgets/distance-explainer.js");
const cases = require("./distance-explainer.cases.json");
const expected = require("./distance-explainer.expected.json");

const pairs = cases.map((c, i) => [c, expected[i]]);
const presets = pairs.filter(([c]) => c.kind === "preset");
const edits = pairs.filter(([c]) => c.kind === "edit");

// A case's state: the preset's homes, with the case's moves applied.
function stateOf(c) {
  const key = Object.keys(W.PRESETS).find((k) => W.PRESETS[k].set === c.set && W.PRESETS[k].units === c.units);
  const s = W.preset(key);
  const labels = W.DATA.scaling[c.set].labels;
  for (const [label, x, y] of c.moves || []) s.values[labels.indexOf(label)] = [x, y];
  return s;
}

test("every preset is recorded, and its state is the recorded homes and scaler", () => {
  assert.deepEqual(presets.map(([c]) => c.key).sort(), Object.keys(W.PRESETS).sort());
  for (const [c, r] of presets) {
    assert.deepEqual(W.PRESETS[c.key], { set: c.set, units: c.units }, c.key);
    const s = W.preset(c.key), d = W.DATA.scaling[c.set];
    assert.deepEqual(s.values, r.values, c.key);
    assert.deepEqual(d.mean, r.mean, c.key);
    assert.deepEqual(d.scale, r.scale, c.key);
    assert.equal(W.edited(s), false, c.key);
  }
});

test("the lesson's numbers: 15.13 and 33.53 raw, 0.60 and 0.41 scaled, and the nearest home flips", () => {
  const raw = W.preset("raw"), scaled = W.preset("scaled");
  assert.deepEqual(W.legs(raw).map((l) => l.squares), [[4, 225], [1024, 100]]);
  assert.deepEqual(W.legs(raw).map((l) => W.npRound(l.distance, 2)), [15.13, 33.53]);
  assert.deepEqual(W.legs(scaled).map((l) => W.npRound(l.distance, 2)), [0.6, 0.41]);
  assert.equal(W.nearest(raw).label, 3);
  assert.equal(W.nearest(scaled).label, 4);
  // The standard deviations the lesson quotes: 277 square feet and 25 feet.
  assert.deepEqual(W.DATA.scaling.homes.scale.map(Math.round), [277, 25]);
});

test("the Lot Area homes: raw, the lot square swamps the distance; scaled, the nearest home flips", () => {
  const raw = W.preset("lot-area"), scaled = W.preset("lot-area-scaled");
  assert.equal(W.nearest(raw).label, 438);
  assert.equal(W.nearest(scaled).label, 1413);
  assert.deepEqual(W.biggest(raw), { label: 1413, column: "Lot Area", area: 1995 ** 2 });
  assert.equal(W.biggest(scaled).column, "Gr Liv Area");
  assert.equal(W.DATA.scaling.ames.nTrain, 2344);
});

for (const [c, r] of pairs) {
  const name = c.key || c.name;
  test(`${c.kind} ${name} (${c.units}): gaps, squares and distances match pandas`, () => {
    const s = stateOf(c);
    assert.deepEqual(s.values, r.values);
    assert.equal(W.edited(s), c.kind === "edit");
    const l = W.legs(s);
    l.forEach((leg, i) => {
      // Computed by the same operations pandas runs, so exactly equal.
      assert.deepEqual(leg.gaps, r.gaps[i], `gaps, candidate ${i}`);
      assert.deepEqual(leg.squares, r.squares[i], `squares, candidate ${i}`);
      assert.equal(leg.distance, r.distances[i], `distance, candidate ${i}`);
      // The equation the canvas draws: the two leg squares sum to the squared distance.
      assert.ok(Math.abs(leg.squares[0] + leg.squares[1] - leg.distance ** 2) <= 1e-9 * Math.max(1, leg.distance ** 2));
    });
  });
  test(`${c.kind} ${name} (${c.units}): the code strip and what it prints`, () => {
    const s = stateOf(c);
    assert.deepEqual(W.code(s), c.code);
    assert.deepEqual(W.printed(s), r.printed);
    // The formatter alone, from the distances, gives pandas' print too.
    const labels = W.DATA.scaling[c.set].labels.slice(1);
    assert.deepEqual(W.series(labels, r.distances.map((v) => W.npRound(v, 2))), r.printed);
  });
}

test("npRound rounds half to even after scaling, as NumPy does", () => {
  assert.equal(W.npRound(0.125, 2), 0.12);
  assert.equal(W.npRound(0.375, 2), 0.38);
  assert.equal(W.npRound(15.132745950421556, 2), 15.13);
  assert.equal(W.npRound(1995, 2), 1995);
});

test("the live text restates the distances, the nearest home and the biggest square", () => {
  assert.equal(W.live(W.preset("raw")),
    "Raw units: home 3 is 15.13 away (squares 4 + 225), home 4 is 33.53 away (squares 1,024 + 100). Home 3 is nearest. Biggest square: home 4's living_area gap, 1,024.");
  assert.equal(W.live(W.preset("scaled")),
    "Standard deviations: home 3 is 0.60 away (squares 0.00 + 0.36), home 4 is 0.41 away (squares 0.01 + 0.16). Home 4 is nearest. Biggest square: home 3's lot_frontage gap, 0.36.");
  assert.equal(W.live(W.preset("lot-area")),
    "Raw units: home 438 is 374.46 away (squares 139,129 + 1,089), home 1413 is 1,995.00 away (squares 9 + 3,980,025). Home 438 is nearest. Biggest square: home 1413's Lot Area gap, 3,980,025.");
  assert.equal(W.live(W.preset("lot-area-scaled")),
    "Standard deviations: home 438 is 0.74 away (squares 0.55 + 0.00), home 1413 is 0.25 away (squares 0.00 + 0.06). Home 1413 is nearest. Biggest square: home 438's Gr Liv Area gap, 0.55.");
  const tie = W.preset("raw");
  tie.values[2] = [894, 95];
  assert.match(W.live(tie), /Homes 3 and 4 are equally near\./);
});
