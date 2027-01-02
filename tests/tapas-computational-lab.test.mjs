import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const lab=require("../tapas-computational-lab.js");
const html=await readFile(new URL("../tapas-computational-lab.html",import.meta.url),"utf8");
const css=await readFile(new URL("../tapas-computational-lab.css",import.meta.url),"utf8");
const engines=await readFile(new URL("../psychiatry-engines.js",import.meta.url),"utf8");
const sw=await readFile(new URL("../sw-v11.js",import.meta.url),"utf8");
const workflow=await readFile(new URL("../.github/workflows/main.yml",import.meta.url),"utf8");
const readme=await readFile(new URL("../README.md",import.meta.url),"utf8");

test("TAPAS-inspired learning demo is discoverable from Psychiatry Engines and offline shell",()=>{
  assert.match(engines,/id: "computational-psychiatry"/);
  assert.match(engines,/tapas-computational-lab\.html/);
  assert.match(html,/tapas-computational-lab\.js\?v=20270102-tapas-cpi-v1/);
  assert.match(html,/tapas-computational-lab\.css\?v=20270102-tapas-cpi-v1/);
  assert.match(sw,/tapas-computational-lab\.html/);
  assert.match(sw,/tapas-computational-lab\.js\?v=20270102-tapas-cpi-v1/);
  assert.match(workflow,/tapas-computational-lab\.js/);
  assert.match(readme,/TAPAS Computational Psychiatry/);
});
test("model computes bounded beliefs, prediction errors, surprise and volatility proxy",()=>{
  const result=lab.fitVolatilityAwareModel([1,1,0,0,1]);
  assert.equal(result.observationCount,5);
  assert.equal(result.rows.length,5);
  assert.ok(result.rows.every(row=>row.prediction>0&&row.prediction<1));
  assert.ok(result.rows.every(row=>row.posteriorBelief>0&&row.posteriorBelief<1));
  assert.ok(result.rows.every(row=>row.volatilityProxy>=0&&row.volatilityProxy<=1));
  assert.equal(result.rows[0].predictionError,.5);
  assert.ok(result.meanSurprise>0);
  assert.ok(result.brierScore>=0&&result.brierScore<=1);
  assert.equal(result.modelStatus,"educational-surrogate-not-tapas-hgf");
});
test("input validation rejects empty, oversized, non-binary and invalid parameter input",()=>{
  assert.throws(()=>lab.fitVolatilityAwareModel([]),/1–200/);
  assert.throws(()=>lab.fitVolatilityAwareModel(Array(201).fill(1)),/1–200/);
  assert.throws(()=>lab.fitVolatilityAwareModel([1,2,0]),/0 atau 1/);
  assert.throws(()=>lab.fitVolatilityAwareModel([1],{baseLearningRate:0}),/0.01–0.8/);
  assert.throws(()=>lab.fitVolatilityAwareModel([1],{initialBelief:1}),/di antara 0 dan 1/);
  assert.throws(()=>lab.fitVolatilityAwareModel([1],{volatilitySensitivity:2}),/0–1/);
});
test("model comparison uses distinct, documented parameter profiles",()=>{
  const result=lab.compareProfiles([1,1,1,0,0,0,1,0]);
  assert.ok(result.cautious.rows[0].learningRate<result.adaptive.rows[0].learningRate);
  assert.notEqual(result.cautious.finalBelief,result.adaptive.finalBelief);
});
test("module remains local-only, non-diagnostic and explicit about not implementing TAPAS HGF",()=>{
  assert.match(html,/bukan implementasi resmi TAPAS\/HGF/i);
  assert.match(html,/tidak menghasilkan diagnosis atau prediksi klinis/i);
  assert.match(html,/tidak ada API, AI, Worker, KV, rekam klien/i);
  assert.match(html,/tidak identik dengan Hierarchical Gaussian Filter/i);
  assert.doesNotMatch(lab.fitVolatilityAwareModel.toString(),/fetch\s*\(/);
});
test("page styles preserve mobile and reduced-motion support",()=>{
  assert.match(css,/@media\(max-width:680px\)/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/:focus-visible/);
});

test("synthetic scenarios are deterministic, binary, and visibly distinct",()=>{
  for(const key of ["stable","reversal","volatile"]){
    assert.ok(Object.isFrozen(lab.PROFILES[key]));
    assert.ok(lab.PROFILES[key].length>=20);
    assert.ok(lab.PROFILES[key].every(value=>value===0||value===1));
  }
  assert.notDeepEqual(lab.PROFILES.stable,lab.PROFILES.reversal);
  assert.notDeepEqual(lab.PROFILES.reversal,lab.PROFILES.volatile);
});
test("no browser persistence or remote transport is introduced",()=>{
  const source=lab.mount.toString();
  assert.doesNotMatch(source,/localStorage|sessionStorage|indexedDB|fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon/);
});
