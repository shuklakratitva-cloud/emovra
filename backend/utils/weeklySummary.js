import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import VolunteerApplication from "../models/VolunteerApplication.js";
import VolunteerCheckin from "../models/VolunteerCheckin.js";
import AppSetting from "../models/AppSetting.js";
import { sendEmail } from "./mailer.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Numbers for the last 7 days of volunteer work. */
export async function buildWeeklySummary(now = new Date()) {
  const since = new Date(now.getTime() - WEEK_MS);
  const [tickets, waitingApps, openTalks, onShiftNow] = await Promise.all([
    Ticket.find({ createdAt: { $gte: since } })
      .select("riskLevel status acceptedBy acceptedAt createdAt rating reports audit.action audit.actor")
      .lean(),
    VolunteerApplication.countDocuments({ status: "PENDING" }),
    VolunteerCheckin.countDocuments({ feeling: "talk", handled: false }),
    User.countDocuments({
      role: { $in: ["volunteer", "admin"] },
      "volunteer.onShift": true,
      "volunteer.shiftSince": { $gt: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
    }),
  ]);

  const s = {
    from: since, to: now,
    total: tickets.length,
    red: tickets.filter((t) => t.riskLevel === "RED").length,
    finished: tickets.filter((t) => t.status === "SENT").length,
    passedOn: tickets.filter((t) => t.status === "ESCALATED").length,
    expired: tickets.filter((t) => t.status === "EXPIRED").length,
    stillOpen: tickets.filter((t) => t.status === "OPEN").length,
    up: tickets.filter((t) => t.rating === "up").length,
    down: tickets.filter((t) => t.rating === "down").length,
    reports: tickets.reduce((n, t) => n + (t.reports?.length || 0), 0),
    blocked: tickets.reduce((n, t) => n + (t.audit || []).filter((a) => a.action === "MESSAGE_BLOCKED").length, 0),
    activeVolunteers: new Set(
      tickets.flatMap((t) => (t.audit || []).filter((a) => a.action === "ACCEPT" && a.actor).map((a) => String(a.actor)))
    ).size,
    waitingApps, openTalks, onShiftNow,
    avgMinutesToTake: null,
  };
  const waits = tickets
    .filter((t) => t.acceptedAt)
    .map((t) => (new Date(t.acceptedAt) - new Date(t.createdAt)) / 60000)
    .filter((m) => m >= 0);
  if (waits.length) s.avgMinutesToTake = Math.round((waits.reduce((a, b) => a + b, 0) / waits.length) * 10) / 10;
  return s;
}

export function summaryText(s) {
  const d = (x) => new Date(x).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const lines = [
    `Emovra volunteers — week of ${d(s.from)} to ${d(s.to)}`,
    "",
    `Tickets in: ${s.total} (${s.red} RED)`,
    `Finished by volunteers: ${s.finished}`,
    `Passed to the team: ${s.passedOn}`,
    `Expired with no one taking them: ${s.expired}`,
    `Still waiting right now: ${s.stillOpen}`,
    `Average time until a volunteer took a ticket: ${s.avgMinutesToTake == null ? "—" : s.avgMinutesToTake + " min"}`,
    "",
    `Students said: 👍 ${s.up}  👎 ${s.down}`,
    `Reports against volunteers: ${s.reports}`,
    `Messages blocked by the safety filter: ${s.blocked}`,
    "",
    `Volunteers who took at least one ticket: ${s.activeVolunteers}`,
    `On shift right now: ${s.onShiftNow}`,
    `Applications waiting for review: ${s.waitingApps}`,
    `Volunteers who asked to talk and are still waiting: ${s.openTalks}`,
    "",
  ];
  const flags = [];
  if (s.expired > 0) flags.push(`${s.expired} ticket(s) expired — more volunteers on shift would help.`);
  if (s.reports > 0) flags.push(`${s.reports} report(s) — check "Reports" in the admin panel.`);
  if (s.openTalks > 0) flags.push(`${s.openTalks} volunteer(s) asked to talk — please reach out.`);
  if (s.waitingApps > 0) flags.push(`${s.waitingApps} application(s) waiting for review.`);
  lines.push(flags.length ? "Needs your attention:\n- " + flags.join("\n- ") : "Nothing needs your attention. 🌿");
  lines.push("", "Admin panel: https://emovra.pages.dev/admin");
  return lines.join("\n");
}

export async function sendWeeklySummary(to, now = new Date()) {
  const s = await buildWeeklySummary(now);
  return sendEmail({ to, subject: "Emovra volunteers — your weekly summary", text: summaryText(s) });
}

/**
 * Called every hour. Sends once a week, on Monday after 9:00 IST, to
 * ADMIN_SUMMARY_EMAIL (or ESCALATION_EMAIL). Does nothing if neither is set.
 */
export async function maybeSendWeeklySummary(now = new Date()) {
  const to = process.env.ADMIN_SUMMARY_EMAIL || process.env.ESCALATION_EMAIL;
  if (!to) return false;
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  if (ist.getUTCDay() !== 1 || ist.getUTCHours() < 9) return false;
  const last = await AppSetting.findOne({ key: "weeklySummaryLastSent" }).lean();
  if (last?.value && now - new Date(last.value) < 6 * 24 * 60 * 60 * 1000) return false;
  // Claim the week first so two instances can't both send.
  await AppSetting.updateOne({ key: "weeklySummaryLastSent" }, { $set: { value: now } }, { upsert: true });
  return sendWeeklySummary(to, now);
}
