import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const skillPath = ".ai/skills/psychiatry-clinical-analysis/SKILL.md";
const domainPath = ".ai/context/domains/psychiatry-clinical-analysis.md";
const skill = fs.readFileSync(skillPath, "utf8");
const domain = fs.readFileSync(domainPath, "utf8");
const worker = fs.readFileSync("worker.js", "utf8");
const skillsManifest = JSON.parse(fs.readFileSync(".ai/manifests/skills.json", "utf8"));
const knowledgeManifest = JSON.parse(fs.readFileSync(".ai/manifests/knowledge.json", "utf8"));
const installManifest = JSON.parse(fs.readFileSync(".ai/manifests/install.json", "utf8"));
const assetsIgnore = fs.readFileSync(".assetsignore", "utf8").split(/\r?\n/);

test("psychiatry analysis skill is registered exactly once and points to an existing file", () => {
  const matches = skillsManifest.skills.filter(item => item.name === "psychiatry-clinical-analysis");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].path, skillPath);
  assert.equal(fs.existsSync(matches[0].path), true);
  assert.equal(new Set(skillsManifest.skills.map(item => item.id)).size, skillsManifest.skills.length);
});

test("psychiatry domain context is discoverable through the knowledge manifest", () => {
  const registeredDomain = knowledgeManifest.context.find(item => item.path === domainPath);
  assert.ok(registeredDomain, "psychiatry domain file must be registered directly");
  assert.equal(registeredDomain.load, "domain");
  assert.match(domain, /Psychiatry & Clinical Laboratory/);
  assert.match(domain, /not automatically a psychiatric diagnosis/);
});

test("DSM-5-TR material is permission-gated and not reproduced as criteria", () => {
  assert.match(skill, /written permission/i);
  assert.match(skill, /must not be copied into source code, prompts, embeddings/i);
  assert.match(domain, /APA's published copyright policy/i);
  assert.doesNotMatch(skill, /DSM diagnostic criteria:\s*[\s\S]{0,500}Criterion A/i);
});

test("ICD references require release, linearization, API version, and language provenance", () => {
  assert.match(skill, /release ID/i);
  assert.match(skill, /linearization/i);
  assert.match(skill, /language/i);
  assert.match(domain, /API-Version: v2/);
  assert.match(skill, /ICD-10-CM/);
});

test("AI analysis remains provisional and cannot finalize diagnosis or prescribe", () => {
  assert.match(skill, /Never issue a definitive psychiatric diagnosis/i);
  assert.match(skill, /Draft, do not finalize/i);
  assert.match(skill, /Do not recommend starting, stopping, or changing medication/i);
  assert.match(skill, /human review is mandatory/i);
});

test("clinical consent, provider approval, audit, and preview gates remain mandatory", () => {
  assert.match(skill, /strict clinical AI gate/i);
  assert.match(skill, /provider approval/i);
  assert.match(skill, /audit HMAC/i);
  assert.match(domain, /clinical_runtime_integration.*false/);
  assert.equal(installManifest.repository_runtime.clinical_runtime_integration, false);
  assert.doesNotMatch(worker, /psychiatry-clinical-analysis/);
});

test("agent-only psychiatry guidance remains excluded from public Worker assets", () => {
  assert.ok(assetsIgnore.includes(".ai/"));
  assert.match(domain, /explicitly excluded from Worker static assets/i);
});

test("psychiatry skill is part of the All-the-medicine dynamic inventory", () => {
  const entry = skillsManifest.plugin_skills.find(item => item.name === "psychiatry-clinical-analysis");
  assert.ok(entry, "psychiatry skill must be loaded by the All-the-medicine inventory");
  assert.equal(entry.path, skillPath);
  assert.equal(entry.loadCondition, "on-psychiatry-analysis");
  const compiled = fs.readFileSync("skills/all-the-medicine/references/all-skills-compiled.md", "utf8");
  const index = JSON.parse(fs.readFileSync("skills/all-the-medicine/references/skill-index.json", "utf8"));
  assert.match(compiled, /BEGIN SKILL: psychiatry-clinical-analysis/);
  assert.ok(index.skills.some(item => item.name === "psychiatry-clinical-analysis"));
});
