import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateOverview, compoundResult, statistics, formatDate, getSeries, formatValue, defaultOverviewSelection } from "../lib/pfas/calculations";
import type { Sample, Measurement } from "../lib/pfas/types";
const m = (code: string, value: number | null, detected = value !== null): Measurement => ({ id: code, value, detected, unit: "ng/L", analytes: {id:code,code,full_name:code,display_order:1} });
const sample = (measurements: Measurement[]): Sample => ({id:"s1",sample_code:"test",collected_on:"2026-04-10",measurements});
test("overview sums selected detections without substituting ND",()=>{
  const s=sample([m("PFBA",2),m("PFOA",4),m("PFOS",null)]);
  assert.equal(calculateOverview(s,["PFBA","PFOA","PFOS"]).value,6);
  assert.equal(calculateOverview(s,["PFBA","PFOS"]).value,2);
});
test("an incomplete overview never masquerades as a complete sum",()=>{
  const r=calculateOverview(sample([m("PFBA",1.3),m("PFHxA",null)]),["PFBA","PFHxA","PFOS"]);
  assert.equal(r.status,"incomplete");assert.equal(r.available,2);assert.equal(r.value,null);
});
test("all ND, no results, and no selection remain distinct",()=>{
  const s=sample([m("PFBA",null)]);
  assert.equal(calculateOverview(s,["PFBA"]).status,"nd");
  assert.equal(calculateOverview(s,["PFOS"]).status,"missing");
  assert.equal(calculateOverview(s,[]).status,"unselected");
});
test("individual missing and ND results remain distinct",()=>{
  const s=sample([m("PFBA",null)]);
  assert.equal(compoundResult(s,"PFBA").status,"nd");
  assert.equal(compoundResult(s,"PFOS").status,"missing");
});
test("detected-only statistics exclude ND and missing",()=>{
  const results=[2,4,null].map(v=>compoundResult(sample([m("PFBA",v)]),"PFBA"));
  assert.deepEqual(statistics(results),{count:2,min:2,average:3,max:4});
});
test("a detected zero is retained",()=>{
  assert.equal(calculateOverview(sample([m("PFBA",0)]),["PFBA"]).status,"detected");
  assert.equal(statistics([compoundResult(sample([m("PFBA",0)]),"PFBA")]).min,0);
});
test("invalid numeric values never reach calculations",()=>{
  for(const value of [Infinity,NaN,-1]) assert.equal(compoundResult(sample([m("PFBA",value)]),"PFBA").status,"missing");
});
test("date-only labels do not shift in America/Chicago",()=>{
  process.env.TZ="America/Chicago";assert.equal(formatDate("2026-04-10"),"Apr 10, 2026");
});
test("latest sample stays latest even when its compound result is missing",()=>{
  const a=sample([m("PFBA",2)]),b={...sample([]),id:"s2",collected_on:"2026-05-10"};
  const rows=getSeries([b,a],"PFBA",[]);assert.equal(rows.at(-1)?.status,"missing");
});
test("tiny detected values are not displayed as zero",()=>assert.notEqual(formatValue(0.00000003),"0"));

test("automatic overview uses shared results, including ND, instead of the full catalog", () => {
  const samples = [
    sample([m("PFBA", 2), m("PFOA", null), m("PFOS", 8)]),
    {...sample([m("PFBA", 3), m("PFOA", 4)]), id: "s2", collected_on: "2026-05-10"},
  ];
  const selection = defaultOverviewSelection(samples, ["PFOS", "PFOA", "PFBA", "PFNS"]);
  assert.deepEqual(selection, {codes: ["PFOA", "PFBA"], basis: "shared"});
  assert.deepEqual(getSeries(samples, "overview", selection.codes).map(r => r.value), [2, 7]);
});

test("empty samples remain missing without wiping out the measured default", () => {
  const samples = [sample([]), {...sample([m("PFBA", 0)]), id: "s2"}];
  const selection = defaultOverviewSelection(samples, ["PFBA"]);
  assert.deepEqual(selection.codes, ["PFBA"]);
  assert.deepEqual(samples.map(s => calculateOverview(s, selection.codes).status), ["missing", "detected"]);
});

test("disjoint histories fall back to the latest measured sample, regardless of API order", () => {
  const older = {...sample([m("PFBA", 2)]), collected_on: "2026-01-01"};
  const newer = {...sample([m("PFOS", 3)]), collected_on: "2026-02-01"};
  const empty = {...sample([]), collected_on: "2026-03-01"};
  for (const samples of [[newer, empty, older], [older, newer, empty]]) {
    const selection = defaultOverviewSelection(samples, ["PFBA", "PFOS"]);
    assert.deepEqual(selection, {codes: ["PFOS"], basis: "latest"});
    assert.equal(calculateOverview(newer, selection.codes).value, 3);
    assert.equal(calculateOverview(older, selection.codes).status, "missing");
    assert.equal(calculateOverview(empty, selection.codes).status, "missing");
  }
});

test("automatic defaults exclude invalid, unknown, and wrong-unit results", () => {
  const s = sample([
    m("negative", -1), m("infinite", Infinity), m("nan", NaN),
    m("bad-detection", null, true), m("bad-nd", 1, false),
    {...m("wrong-unit", 2), unit: "mg/L"}, {...m("unknown", 2), analytes: null},
    m("not-in-catalog", 2), m("PFBA", 0), m("PFOS", null),
  ]);
  assert.deepEqual(defaultOverviewSelection([s], [
    "negative", "infinite", "nan", "bad-detection", "bad-nd", "wrong-unit", "unknown", "PFBA", "PFOS", "PFBA",
  ]), {codes: ["PFBA", "PFOS"], basis: "shared"});
});

test("no data and empty catalog produce an explicit empty default", () => {
  assert.deepEqual(defaultOverviewSelection([], ["PFBA"]), {codes: [], basis: "none"});
  assert.deepEqual(defaultOverviewSelection([sample([])], ["PFBA"]), {codes: [], basis: "none"});
  assert.deepEqual(defaultOverviewSelection([sample([m("PFBA", 2)])], []), {codes: [], basis: "none"});
});

test("all-nondetect data stays ND rather than manufacturing graph points", () => {
  const samples = [sample([m("PFBA", null)]), sample([m("PFBA", null)])];
  const selection = defaultOverviewSelection(samples, ["PFBA", "PFOS"]);
  assert.deepEqual(selection.codes, ["PFBA"]);
  assert.ok(getSeries(samples, "overview", selection.codes).every(r => r.status === "nd" && r.value === null));
});

test("fallback date ties use the same sample-code ordering as the history", () => {
  const a = {...sample([m("PFBA", 2)]), sample_code: "a"};
  const b = {...sample([m("PFOS", 3)]), sample_code: "b"};
  const selection = defaultOverviewSelection([b, a], ["PFBA", "PFOS"]);
  assert.deepEqual(selection.codes, ["PFOS"]);
  assert.equal(getSeries([b, a], "overview", selection.codes).at(-1)?.value, 3);
});
