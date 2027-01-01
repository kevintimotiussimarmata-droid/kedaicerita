/* KedaiCerita Hasil Asesmen dashboard UI. Presentation layer only; existing scoring and persistence stay authoritative. */
(function () {
  "use strict";
  var mounted = false;
  var originalRender = null;

  function byId(id) { return document.getElementById(id); }
  function countText(node) { return node ? node.querySelectorAll(":scope > *").length : 0; }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function metric(label, value, hint, tone) {
    var card = make("article", "assessment-kpi assessment-kpi-" + tone);
    card.appendChild(make("span", "assessment-kpi-label", label));
    card.appendChild(make("strong", "assessment-kpi-value", String(value)));
    card.appendChild(make("span", "assessment-kpi-hint", hint));
    return card;
  }
  function targetFor(name) {
    var map = {
      "Ringkasan": "assessment-score-section",
      "Skor Instrumen": "score-cards-grid",
      "Validitas": "response-validity-box",
      "Rekomendasi": "intervention-recommendations",
      "Laporan AI": "clinical-report-editor",
      "SOAP": "soap-subjective"
    };
    return byId(map[name]);
  }
  function buildNav() {
    var nav = make("nav", "assessment-dashboard-tabs");
    nav.setAttribute("aria-label", "Navigasi hasil asesmen");
    ["Ringkasan", "Skor Instrumen", "Validitas", "Rekomendasi", "Laporan AI", "SOAP"].forEach(function (name, index) {
      var button = make("button", "assessment-tab" + (index === 0 ? " is-active" : ""), name);
      button.type = "button";
      button.setAttribute("aria-current", index === 0 ? "page" : "false");
      button.addEventListener("click", function () {
        var target = targetFor(name);
        if (!target) {
          var status = byId("assessment-dashboard-status");
          if (status) status.textContent = "Bagian " + name + " belum tersedia pada tampilan ini. Gunakan menu utama dashboard untuk membukanya.";
          return;
        }
        nav.querySelectorAll(".assessment-tab").forEach(function (item) {
          item.classList.remove("is-active");
          item.setAttribute("aria-current", "false");
        });
        button.classList.add("is-active");
        button.setAttribute("aria-current", "page");
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        var status = byId("assessment-dashboard-status");
        if (status) status.textContent = "Menampilkan bagian " + name + ".";
      });
      nav.appendChild(button);
    });
    return nav;
  }
  function refreshMetrics() {
    var grid = byId("score-cards-grid");
    var section = byId("assessment-score-section");
    if (!grid || !section) return;
    var table = grid.querySelector(".skor-table");
    var scoreCount = table ? table.querySelectorAll("tbody tr").length : 0;
    var incompleteCount = Array.from(grid.children).filter(function (item) {
      return item.textContent && /Belum dapat dihitung/.test(item.textContent);
    }).length;
    var alerts = countText(byId("clinical-alerts"));
    var recommendations = countText(byId("intervention-recommendations"));
    var meta = byId("report-meta");
    var sessionMatch = meta && meta.textContent.match(/Sesi:\s*([^•-]+)/i);
    var session = sessionMatch ? sessionMatch[1].trim() : "Sesi aktif";
    var values = [scoreCount, incompleteCount, alerts, recommendations, session];
    var cards = section.querySelectorAll(".assessment-kpi-value");
    cards.forEach(function (card, index) { card.textContent = String(values[index] === undefined ? 0 : values[index]); });
    var status = byId("assessment-dashboard-status");
    if (status) status.textContent = scoreCount + " instrumen memiliki skor, " + incompleteCount + " instrumen belum lengkap.";
  }
  function mount() {
    var section = byId("assessment-score-section");
    var grid = byId("score-cards-grid");
    if (!section || !grid) return;
    var shell = byId("assessment-dashboard-shell");
    if (!shell) {
      shell = make("div", "assessment-dashboard-shell");
      shell.id = "assessment-dashboard-shell";
      var intro = make("div", "assessment-dashboard-heading");
      var heading = make("div", "assessment-dashboard-heading-copy");
      heading.appendChild(make("span", "assessment-dashboard-eyebrow", "KEDAICERITA • RUANG KLINIS"));
      heading.appendChild(make("h2", "", "Dashboard Hasil Asesmen"));
      heading.appendChild(make("p", "", "Ringkasan hasil, kualitas respons, dan tindak lanjut dalam satu tampilan terpadu."));
      intro.appendChild(heading);
      var print = make("button", "assessment-print-button", "Cetak / Simpan PDF");
      print.type = "button";
      print.addEventListener("click", function () { window.print(); });
      intro.appendChild(print);
      shell.appendChild(intro);
      var client = make("div", "assessment-client-strip");
      client.appendChild(make("span", "assessment-client-label", "Klien"));
      client.appendChild(make("strong", "assessment-client-name", "Memuat identitas klien…"));
      client.appendChild(make("span", "assessment-client-meta", ""));
      shell.appendChild(client);
      var kpis = make("div", "assessment-kpi-grid");
      kpis.appendChild(metric("Instrumen berskor", 0, "Skor tersedia pada sesi aktif", "violet"));
      kpis.appendChild(metric("Belum lengkap", 0, "Perlu dilengkapi sebelum interpretasi", "amber"));
      kpis.appendChild(metric("Catatan klinis", 0, "Peringatan yang perlu ditinjau", "rose"));
      kpis.appendChild(metric("Rekomendasi", 0, "Arah tindak lanjut yang tersedia", "teal"));
      kpis.appendChild(metric("Sesi aktif", "—", "Konteks asesmen saat ini", "blue"));
      shell.appendChild(kpis);
      shell.appendChild(buildNav());
      var status = make("p", "assessment-dashboard-status", "");
      status.id = "assessment-dashboard-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      shell.appendChild(status);
      grid.parentNode.insertBefore(shell, grid);
    }
    var clientName = byId("report-client-title");
    var clientMeta = byId("report-meta");
    var nameNode = shell.querySelector(".assessment-client-name");
    var metaNode = shell.querySelector(".assessment-client-meta");
    if (nameNode) nameNode.textContent = clientName ? clientName.textContent : "Klien belum dipilih";
    if (metaNode) metaNode.textContent = clientMeta ? clientMeta.textContent : "";
    refreshMetrics();
    mounted = true;
  }
  function install() {
    if (typeof window.renderClinicianReport === "function" && !window.renderClinicianReport.__assessmentDashboardWrapped) {
      originalRender = window.renderClinicianReport;
      var wrapped = function () {
        var result = originalRender.apply(this, arguments);
        window.requestAnimationFrame(mount);
        return result;
      };
      wrapped.__assessmentDashboardWrapped = true;
      window.renderClinicianReport = wrapped;
    }
    mount();
  }

  // The primary Hasil Asesmen menu mounts its client report in #clinical-workspace.
  // The score table above is a separate legacy summary; enhance the live report too.
  function enhanceIntegratedResults() {
    document.querySelectorAll("#clinical-workspace .cw-integrated-report").forEach(function (report) {
      var hero = report.querySelector(".cw-integrated-head.cw-hero");
      var kpis = report.querySelector(".cw-dashboard-kpis");
      var tabs = report.querySelector(".cw-result-tabs");
      if (!hero || !kpis || !tabs) return;

      hero.classList.add("assessment-results-hero");
      report.classList.add("assessment-results-report");
      var label = hero.querySelector(".cw-integrated-title > .cw-muted");
      if (label && label.textContent !== "KEDAICERITA • DASHBOARD HASIL ASESMEN") label.textContent = "KEDAICERITA • DASHBOARD HASIL ASESMEN";

      var overview = report.querySelector(".assessment-results-overview");
      if (!overview) {
        overview = make("section", "assessment-results-overview");
        overview.setAttribute("aria-label", "Dashboard ringkasan hasil asesmen");
        var heading = make("div", "assessment-results-overview-heading");
        heading.appendChild(make("span", "assessment-results-eyebrow", "RINGKASAN KLINIS"));
        heading.appendChild(make("h3", "", "Ikhtisar hasil klien"));
        heading.appendChild(make("p", "", "Ringkasan ini bersumber dari data klien yang dipilih. Tinjau setiap hasil dan konteksnya sebelum membuat keputusan klinis."));
        report.insertBefore(overview, kpis);
        overview.appendChild(heading);
      }
      if (kpis.parentElement !== overview) overview.appendChild(kpis);
      if (tabs.parentElement !== overview) overview.appendChild(tabs);
      kpis.classList.add("assessment-results-kpis");
      tabs.classList.add("assessment-results-tabs");
      report.querySelectorAll(".cw-result-panel").forEach(function (panel) {
        panel.classList.add("assessment-results-panel");
      });
    });
  }

  var observedWorkspace = null;
  var workspaceObserver = null;
  var enhancementScheduled = false;
  function scheduleIntegratedEnhancement() {
    if (enhancementScheduled) return;
    enhancementScheduled = true;
    window.requestAnimationFrame(function () {
      enhancementScheduled = false;
      enhanceIntegratedResults();
    });
  }
  function observeIntegratedWorkspace() {
    var workspace = byId("clinical-workspace");
    if (workspace && workspace !== observedWorkspace) {
      if (workspaceObserver) workspaceObserver.disconnect();
      observedWorkspace = workspace;
      workspaceObserver = new MutationObserver(scheduleIntegratedEnhancement);
      workspaceObserver.observe(workspace, { childList: true, subtree: true });
    }
    enhanceIntegratedResults();
  }
  var integratedResultsHost = byId("integrated-results-host");
  var appShellObserver = new MutationObserver(scheduleIntegratedEnhancement);
  if (integratedResultsHost) appShellObserver.observe(integratedResultsHost, { childList: true, subtree: true });
  document.addEventListener("clinical:results-rendered", observeIntegratedWorkspace);
  document.addEventListener("DOMContentLoaded", observeIntegratedWorkspace);
  observeIntegratedWorkspace();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
  window.addEventListener("load", install, { once: true });
  window.addEventListener("assessment:results-updated", mount);
})();