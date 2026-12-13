const assert = require("node:assert/strict")
global.window = {}
require("../site/data/lab.js")
require("../site/lab.js")
const {pairedErrors} = window.Lab
const models = window.LabData.models
const base = models["Annual persistence"]
assert.deepEqual(pairedErrors(base.annual, base.annual), {gain:0, lo:0, hi:0})
assert.deepEqual(pairedErrors([1,3,5,4],[2,4,6,5]), {gain:1, lo:1, hi:1})
for (const model of Object.values(models)) {
  const stats = pairedErrors(model.annual, base.annual)
  assert.deepEqual(stats, pairedErrors(model.annual, base.annual))
  assert.ok(Math.abs(stats.gain - (base.mae - model.mae)) < 0.00002)
  assert.ok(Number.isFinite(stats.lo) && Number.isFinite(stats.hi) && stats.lo <= stats.hi)
}
console.log("OK: paired annual error differences and deterministic resampling")
