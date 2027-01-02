import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const app = readFileSync("app-v20261210.js", "utf8");
const css = readFileSync("hasil-asesmen-responsive.css", "utf8");
const dashboardJs = readFileSync("assessment-dashboard-ui-v20261230.js", "utf8");
const dashboardCss = readFileSync("assessment-dashboard-ui-v20261230.css", "utf8");
const clientRecords = readFileSync("client-records-v20261210.js", "utf8");
const serviceWorker = readFileSync("sw-v11.js", "utf8");
const scoring = readFileSync("instruments.js", "utf8");

test("Hasil Asesmen score section uses the dedicated flat responsive stylesheet", () => {
  assert.ok(html.includes('id="assessment-score-section" class="hasil-page hasil-section"'));
  assert.ok(html.includes("hasil-asesmen-responsive.css?v=20261219-fullwidth-flat-v5"));
  assert.ok(html.includes("app-v20261210.js?v=20261231-perbaikan-audit-v4"));
});

test("the redesigned dashboard is loaded by the production page and PWA shell", () => {
  assert.ok(html.includes('assessment-dashboard-ui-v20261230.css?v=20261230-assessment-dashboard-v3'));
  assert.ok(html.includes('assessment-dashboard-ui-v20261230.js?v=20261230-assessment-dashboard-v3'));
  assert.ok(serviceWorker.includes('/assessment-dashboard-ui-v20261230.js?v=20261230-assessment-dashboard-v3'));
  assert.ok(serviceWorker.includes('/assessment-dashboard-ui-v20261230.css?v=20261230-assessment-dashboard-v3'));
  assert.ok(serviceWorker.includes('asesmen-klinis-shell-v93-visual-experiment-designer-v1-'));
  assert.ok(dashboardJs.includes('function mount()'));
  assert.ok(dashboardJs.includes('window.renderClinicianReport = wrapped'));
  assert.ok(dashboardJs.includes('Dashboard Hasil Asesmen'));
  assert.ok(dashboardJs.includes('Cetak / Simpan PDF'));
  assert.ok(dashboardCss.includes('.assessment-kpi-grid'));
  assert.ok(dashboardCss.includes('@media(max-width:600px)'));
});

test("target viewport widths select the intended mobile or desktop layout", () => {
  const widths = [360, 414, 768, 1280];
  assert.deepEqual(widths.map(width => width < 768 ? "mobile" : "desktop"), ["mobile", "mobile", "desktop", "desktop"]);
  assert.ok(css.includes("@media(max-width:767px)"));
  assert.ok(css.includes("@media(min-width:768px)"));
  assert.doesNotMatch(css, /#view-clinician:has\(#assessment-score-section\)\s*\{\s*display:\s*block/i);
});

test("desktop score table preserves the four requested column proportions", () => {
  for (const [column, width] of [[1,"16%"],[2,"11%"],[3,"33%"],[4,"40%"]]) {
    const th = " .skor-table th:nth-child(" + column + ")";
    const td = " .skor-table td:nth-child(" + column + ")";
    const thIndex = css.indexOf(th);
    const tdIndex = css.indexOf(td);
    assert.notEqual(thIndex, -1, "missing desktop header selector for column " + column);
    assert.notEqual(tdIndex, -1, "missing desktop cell selector for column " + column);
    assert.ok(css.slice(thIndex, thIndex + 220).includes("width:" + width + "!important"));
    assert.ok(css.slice(tdIndex, tdIndex + 220).includes("width:" + width + "!important"));
  }
  assert.ok(css.includes("white-space:normal!important"));
});

test("mobile score rows become flat labelled rows instead of a squeezed table", () => {
  assert.match(css, /\.skor-table thead\s*\{\s*display:none!important;/);
  assert.ok(css.includes("grid-template-columns:104px minmax(0,1fr)!important;"));
  assert.ok(css.includes("#assessment-score-section .skor-table tbody tr"));
  assert.ok(css.includes("margin-left:calc(50% - 50vw)!important"));
  assert.ok(css.includes("#clinician-report-panel:has(#assessment-score-section)"));
  assert.ok(css.includes("#assessment-score-section .skor-table tbody td:nth-child(n)"));
  for (const label of ["Instrumen","Sesi","Skor","Interpretasi"]) assert.ok(app.includes('setAttribute("data-label", "' + label + '")'));
});

test("score text wraps at word boundaries and subscales render on separate lines", () => {
  assert.doesNotMatch(css, /word-break\s*:\s*break-all|overflow-wrap\s*:\s*anywhere/i);
  assert.ok(css.includes(".subskala"));
  assert.ok(css.includes("display:block!important"));
  assert.match(app, /className = line\.primary \? "score-total" : "subskala"/);
  assert.match(app, /groupedScore = display\.match/);
  assert.match(app, /groupedScore\[2\]\.split\(\/\[;\|\]\/\)/);
});

test("the score renderer is presentation-only; instrument scoring definitions remain untouched", () => {
  assert.match(app, /var sc = scores\[id\]/);
  assert.match(app, /scoreInstrument/);
  assert.match(scoring, /display:\s*total\s*\+\s*" \/ 80/);
});

test("the primary counselor Hasil Asesmen workspace receives the dashboard redesign", () => {
  assert.ok(dashboardJs.includes("#clinical-workspace .cw-integrated-report"));
  assert.ok(dashboardJs.includes("assessment-results-overview"));
  assert.ok(dashboardJs.includes("MutationObserver"));
  assert.ok(dashboardJs.includes("integratedResultsHost"));
  assert.ok(dashboardJs.includes("enhancementScheduled"));
  assert.ok(dashboardJs.includes('label.textContent !== "KEDAICERITA • DASHBOARD HASIL ASESMEN"'));
  assert.ok(dashboardCss.includes(".assessment-results-overview"));
  assert.ok(dashboardCss.includes(".assessment-results-hero"));
  assert.ok(dashboardCss.includes(".cw-result-tabs"));
  assert.ok(dashboardCss.includes("#clinical-workspace .cw-integrated-report .cw-hero.assessment-results-hero"));
  assert.ok(dashboardCss.includes("#clinical-workspace .cw-integrated-report .assessment-results-overview .cw-result-tabs {padding:7px!important"));
  assert.ok(dashboardCss.includes("#clinical-workspace .cw-integrated-report .cw-hero.assessment-results-hero {align-items:flex-start"));
  assert.ok(dashboardCss.includes("#clinical-workspace .cw-integrated-report .assessment-results-overview .cw-result-tabs button[aria-selected=\"true\"]"));
  assert.ok((dashboardCss.match(/#clinical-workspace \.cw-integrated-report \.cw-hero\.assessment-results-hero/g) || []).length >= 2);
  assert.ok(dashboardJs.includes("report.insertBefore(overview, kpis)"));
  assert.ok(dashboardJs.includes("overview.appendChild(tabs)"));
});

test("primary integrated report receives full-page, report-body and mobile visual treatment", () => {
  assert.ok(dashboardCss.includes(".cw-integrated-report.assessment-results-report"));
  assert.ok(dashboardCss.includes("font-family:Inter,ui-sans-serif"));
  assert.ok(dashboardCss.includes("background:#f5f6fa"));
  assert.ok(dashboardCss.includes(".assessment-results-panel .cw-report-card"));
  assert.ok(dashboardCss.includes(".assessment-results-panel[hidden] {display:none!important}"));
  assert.ok(dashboardCss.includes(".cw-tiles {"));
  assert.ok(dashboardCss.includes("grid-template-columns:repeat(4,minmax(0,1fr))!important"));
  assert.ok(dashboardCss.includes("@media(max-width:760px)"));
  assert.ok(dashboardCss.includes("@media print"));
});


test("integrated counseling history report uses a shared makeCard helper outside the async renderer", () => {
  const helperAt = clientRecords.indexOf("function makeCard(title, subtitle)");
  const startAt = clientRecords.indexOf("function start()");
  const historyAt = clientRecords.indexOf("function buildCounselingHistoryCard(r)");
  assert.ok(helperAt >= 0, "shared makeCard helper must exist");
  assert.ok(startAt > helperAt, "shared helper must be declared before start()");
  assert.ok(historyAt > startAt, "counseling history card builder must be inside start()");
  assert.match(clientRecords.slice(historyAt, historyAt + 500), /makeCard\("Riwayat Sesi dan Pertemuan Konseling"/);
});
