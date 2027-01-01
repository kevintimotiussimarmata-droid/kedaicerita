const HISTORY_LIMIT = 100;

function safeText(value, max = 12000) {
  return typeof value === "string" ? value.slice(0, max) : "";
}
function cloneJson(value, fallback) {
  try { return JSON.parse(JSON.stringify(value === undefined ? fallback : value)); }
  catch (_) { return cloneJson(fallback, null); }
}

export function buildClinicalSessionRevision(previous, payload, actor, sessionNumber, now = new Date().toISOString()) {
  const prior = previous && typeof previous === "object" ? previous : null;
  const body = payload && typeof payload === "object" ? payload : {};
  const identity = actor && typeof actor === "object" ? actor : {};
  const previousRevision = prior && Number.isSafeInteger(Number(prior.revision)) && Number(prior.revision) > 0
    ? Number(prior.revision) : prior ? 1 : 0;
  const history = Array.isArray(prior && prior.revisionHistory) ? prior.revisionHistory.slice(-HISTORY_LIMIT) : [];

  if (prior) {
    history.push({
      revision: previousRevision,
      savedAt: safeText(prior.updatedAt || prior.createdAt || "", 80),
      savedBy: safeText(prior.updatedBy || prior.createdBy || "legacy", 120),
      savedByRole: safeText(prior.updatedByRole || "legacy", 40),
      savedByProfession: safeText(prior.updatedByProfession || "", 80),
      snapshot: {
        label: safeText(prior.label, 180),
        date: safeText(prior.date, 20),
        instruments: cloneJson(prior.instruments, {}),
        interviewHistory: safeText(prior.interviewHistory),
        interventionHistory: safeText(prior.interventionHistory),
        meetingType: safeText(prior.meetingType, 40),
        meetingMode: safeText(prior.meetingMode, 30),
        meetingTime: safeText(prior.meetingTime, 5),
        location: safeText(prior.location, 300),
        durationMinutes: Number(prior.durationMinutes) || 0,
        attendanceStatus: safeText(prior.attendanceStatus, 30),
        meetingNotes: safeText(prior.meetingNotes),
        nextMeetingDate: safeText(prior.nextMeetingDate, 10),
        nextMeetingPlan: safeText(prior.nextMeetingPlan, 4000),
        clinicalDraft: cloneJson(prior.clinicalDraft, { status: "DRAF_TINJAUAN_KONSELOR", soap: { S: "", O: "", A: "", P: "" } })
      }
    });
  }

  const soapInput = body.clinicalDraft && body.clinicalDraft.soap && typeof body.clinicalDraft.soap === "object"
    ? body.clinicalDraft.soap : {};
  const actorUser = safeText(identity.user || "profesional", 120);
  const actorRole = safeText(identity.role || "professional", 40);
  const actorProfession = safeText(identity.profession || "", 80);
  const createdAt = prior && prior.createdAt ? prior.createdAt : now;
  const createdBy = prior && prior.createdBy ? prior.createdBy : actorUser;

  return {
    sessionNumber,
    label: safeText(body.label || (prior && prior.label) || ("Sesi " + sessionNumber), 180),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || "")) ? body.date : ((prior && prior.date) || now.slice(0, 10)),
    instruments: body.instruments && typeof body.instruments === "object" && !Array.isArray(body.instruments)
      ? cloneJson(body.instruments, {}) : cloneJson(prior && prior.instruments, {}),
    interviewHistory: body.interviewHistory === undefined ? safeText(prior && prior.interviewHistory) : safeText(body.interviewHistory),
    interventionHistory: body.interventionHistory === undefined ? safeText(prior && prior.interventionHistory) : safeText(body.interventionHistory),
    meetingType: ["konseling-individu", "asesmen", "tindak-lanjut", "krisis", "lainnya"].includes(body.meetingType)
      ? body.meetingType : safeText(prior && prior.meetingType, 40),
    meetingMode: ["tatap-muka", "daring", "telepon", "lainnya"].includes(body.meetingMode)
      ? body.meetingMode : safeText(prior && prior.meetingMode, 30),
    meetingTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(body.meetingTime || ""))
      ? body.meetingTime : safeText(prior && prior.meetingTime, 5),
    location: body.location === undefined ? safeText(prior && prior.location, 300) : safeText(body.location, 300),
    durationMinutes: Number.isInteger(Number(body.durationMinutes)) && Number(body.durationMinutes) >= 0 && Number(body.durationMinutes) <= 600
      ? Number(body.durationMinutes) : Number(prior && prior.durationMinutes) || 0,
    attendanceStatus: ["hadir", "tidak-hadir", "dijadwalkan", "dibatalkan"].includes(body.attendanceStatus)
      ? body.attendanceStatus : safeText(prior && prior.attendanceStatus, 30),
    meetingNotes: body.meetingNotes === undefined ? safeText(prior && prior.meetingNotes) : safeText(body.meetingNotes),
    nextMeetingDate: /^\d{4}-\d{2}-\d{2}$/.test(String(body.nextMeetingDate || ""))
      ? body.nextMeetingDate : safeText(prior && prior.nextMeetingDate, 10),
    nextMeetingPlan: body.nextMeetingPlan === undefined ? safeText(prior && prior.nextMeetingPlan, 4000) : safeText(body.nextMeetingPlan, 4000),
    clinicalDraft: {
      status: body.clinicalDraft && body.clinicalDraft.status === "FINAL_REVIEWED" ? "FINAL_REVIEWED" : "DRAF_TINJAUAN_KONSELOR",
      soap: {
        S: safeText(soapInput.S),
        O: safeText(soapInput.O),
        A: safeText(soapInput.A),
        P: safeText(soapInput.P)
      }
    },
    revision: previousRevision + 1,
    revisionHistory: history.slice(-HISTORY_LIMIT),
    createdAt,
    createdBy,
    updatedAt: now,
    updatedBy: actorUser,
    updatedByRole: actorRole,
    updatedByProfession: actorProfession
  };
}
