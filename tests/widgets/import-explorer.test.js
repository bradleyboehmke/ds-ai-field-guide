// The import explorer (paths/wrangling/widgets/import-explorer.js) against real
// Python and pandas. Three fixtures, each re-recorded with `make widget-fixtures`:
//   import-paths.expected.json   os.path and pd.read_csv() for each working
//                                directory and path, in a copy of the folders.
//   import-dtypes.expected.json  what pd.read_csv() guesses for small CSVs, with
//                                and without dtype={column: str}.
//   import-sheets.expected.json  pd.read_excel() on data/products.xlsx for each
//                                sheet_name.
const assert = require("node:assert/strict");
const test = require("node:test");
const W = require("../../paths/wrangling/widgets/import-explorer.js");
const paths = require("./import-paths.expected.json");
const pathCases = require("./import-paths.cases.json");
const dtypeCases = require("./import-dtypes.cases.json");
const dtypes = require("./import-dtypes.expected.json");
const sheets = require("./import-sheets.expected.json");

test("paths: joining, absolute or not, and what read_csv gives", () => {
  for (const want of paths) {
    const got = W.resolvePath(want.cwd, want.path);
    const label = want.cwd + " + " + want.path;
    assert.equal(got.kind, "read", label);
    assert.equal(got.isabs, want.isabs, label);
    assert.equal(got.joined, want.joined, label);
    if (want.shape) assert.deepEqual(got.shape, want.shape, label);
    else assert.equal(got.error, want.error, label);
  }
});

test("paths: every working directory and preset is a case checked against Python", () => {
  for (const cwd of W.CWDS) assert.ok(pathCases.cwds.includes(cwd), cwd);
  for (const p of W.PATH_PRESETS) assert.ok(pathCases.paths.includes(p), p);
});

test("paths: the file a path finds is marked, or the folder it stopped in", () => {
  assert.equal(W.resolvePath("/Users/you/project/notebooks", "../data/planes.csv").found, "/Users/you/project/data/planes.csv");
  assert.equal(W.resolvePath("/Users/you/project/notebooks", "data/planes.csv").found, null);
  assert.equal(W.resolvePath("/Users/you/project/notebooks", "data/planes.csv").reached, "/Users/you/project/notebooks");
});

test("paths it can't run get a note, not an invented error", () => {
  for (const p of ["~/planes.csv", "C:\\Users\\you\\planes.csv", "https://example.com/planes.csv", "",
                   "Data/planes.csv", "notebooks/analysis.ipynb", "data//planes.csv "]) {
    assert.equal(W.resolvePath("/Users/you/project", p).kind, "unsupported", p);
  }
});

dtypeCases.forEach((c, i) => {
  test("dtypes: case " + i + " with str " + JSON.stringify(c.str), () => {
    const got = W.readCSV(c.csv, c.str);
    const want = dtypes[i];
    assert.equal(got.kind, "frame", JSON.stringify(got));
    assert.equal(got.dtypesRepr, want.dtypes);
    assert.deepEqual(got.shape, want.shape);
    assert.deepEqual(got.columns, want.columns);
  });
});

test("dtypes: every preset, as it loads, is a case checked against pandas", () => {
  for (const p of W.CSV_PRESETS) {
    assert.ok(dtypeCases.some((c) => c.csv === p.csv && JSON.stringify(c.str) === JSON.stringify(p.str)), p.label);
  }
});

test("dtypes: a cell is marked when pandas shows it differently from the file", () => {
  const got = W.readCSV(dtypeCases[0].csv, []);
  assert.deepEqual(got.differs.pid, [true, true, true, true]);
  assert.deepEqual(got.differs.year_built, [true, true, true, true]);
  assert.deepEqual(got.differs.price, [false, false, false, false]);
  assert.deepEqual(W.readCSV(dtypeCases[0].csv, ["pid"]).differs.pid, [false, false, false, false]);
});

test("CSVs it can't read get a note", () => {
  for (const csv of ['a,b\n"1,2",3', "a,b\n1,2,3", "a,b\n 1,2", "a,b\n1e3,2", "a,b\n12345678901234567890,1",
                     "a,a\n1,2", "a,\n1,2", "a,b\n1234567.5,1", "a,b\ninf,1", "a"]) {
    assert.equal(W.readCSV(csv, []).kind, "unsupported", csv);
  }
});

test("sheets: read_excel() with each sheet_name", () => {
  assert.deepEqual(W.SHEETS.map((s) => s.name), sheets.sheet_names);
  for (const want of sheets.results) {
    const got = W.readExcel(want.sheet_name);
    if (want.shape) assert.deepEqual(got.shape, want.shape, String(want.sheet_name));
    else assert.equal(got.error, want.error, String(want.sheet_name));
  }
});

test("sheets: the line shown matches the choice", () => {
  assert.equal(W.readExcel(null).code, "pd.read_excel('data/products.xlsx')");
  assert.equal(W.readExcel(1).code, "pd.read_excel('data/products.xlsx', sheet_name=1)");
  assert.equal(W.readExcel("products data").code, "pd.read_excel('data/products.xlsx', sheet_name='products data')");
  assert.equal(W.readExcel(null).sheet, 0);
  assert.equal(W.readExcel("Products data").sheet, null);
});
