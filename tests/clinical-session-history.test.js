const test = require("node:test");
const assert = require("node:assert/strict");
const { buildClinicalSessionRevision } = require("../clinical-session-history.js");

test("counseling meeting metadata is normalized and persisted", () => {
  const result = buildClinicalSessionRevision(null, {
    label: "Pertemuan Konseling 1",
    date: "2026-12-30",
    meetingTime: "10:30",
    meetingType: "tindak-lanjut",
    meetingMode: "daring",
    location: "Video",
    durationMinutes: 45,
    attendanceStatus: "hadir",
    meetingNotes: "Meninjau perkembangan.",
    nextMeetingDate: "2027-01-06",
    nextMeetingPlan: "Evaluasi tindak lanjut."
  }, { user: "konselor-1", role: "counselor" }, 1, "2026-12-30T03:00:00.000Z");

  assert.equal(result.meetingTime, "10:30");
  assert.equal(result.meetingType, "tindak-lanjut");
  assert.equal(result.meetingMode, "daring");
  assert.equal(result.durationMinutes, 45);
  assert.equal(result.attendanceStatus, "hadir");
  assert.equal(result.nextMeetingDate, "2027-01-06");
  assert.equal(result.nextMeetingPlan, "Evaluasi tindak lanjut.");
});

test("invalid meeting metadata is rejected or safely bounded", () => {
  const result = buildClinicalSessionRevision(null, {
    meetingTime: "99:99",
    meetingType: "unexpected",
    meetingMode: "unknown",
    durationMinutes: 9999,
    attendanceStatus: "unknown",
    location: "x".repeat(500),
    nextMeetingDate: "tomorrow",
    nextMeetingPlan: "x".repeat(5000)
  }, { user: "konselor-1" }, 1, "2026-12-30T03:00:00.000Z");

  assert.equal(result.meetingTime, "");
  assert.equal(result.meetingType, "");
  assert.equal(result.meetingMode, "");
  assert.equal(result.durationMinutes, 0);
  assert.equal(result.attendanceStatus, "");
  assert.equal(result.location.length, 300);
  assert.equal(result.nextMeetingDate, "");
  assert.equal(result.nextMeetingPlan.length, 4000);
});

test("editing a session preserves prior meeting details in revision history", () => {
  const first = buildClinicalSessionRevision(null, {
    label: "Pertemuan awal", date: "2026-12-30", meetingType: "konseling-individu",
    meetingMode: "tatap-muka", durationMinutes: 60, attendanceStatus: "hadir",
    meetingNotes: "Catatan awal."
  }, { user: "konselor-1" }, 1, "2026-12-30T03:00:00.000Z");
  const second = buildClinicalSessionRevision(first, {
    label: "Pertemuan awal diperbarui", date: "2026-12-30", meetingNotes: "Catatan diperbaiki."
  }, { user: "konselor-2" }, 1, "2026-12-30T04:00:00.000Z");

  assert.equal(second.revision, 2);
  assert.equal(second.meetingMode, "tatap-muka");
  assert.equal(second.durationMinutes, 60);
  assert.equal(second.revisionHistory.length, 1);
  assert.equal(second.revisionHistory[0].snapshot.meetingNotes, "Catatan awal.");
});
