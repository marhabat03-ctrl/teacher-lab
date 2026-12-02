import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { studentRows } from "@/lib/admin-queries";
import { COMPETENCIES, STAGE_LABELS } from "@/lib/constants";

function csv(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // prevent CSV formula injection
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\n");
}

export const GET = handle(async (req: NextRequest) => {
  const user = await assertUser("teacher", "admin");
  const type = req.nextUrl.searchParams.get("type") ?? "students";
  const students = await studentRows(user);
  const ids = students.map((s) => s.id);
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? "";
  const group = (id: string) => students.find((s) => s.id === id)?.group ?? "";
  let data: (string | number | null)[][];

  switch (type) {
    case "students":
      data = [["Студент", "Email", "Топ", "XP", "Лекциялар", "Өтілген тапсырмалар", "Симуляциялар", "Симуляция орт. балл", "Кейстер", "Бастапқы диагностика", "Соңғы диагностика"],
        ...students.map((s) => [s.name, s.email, s.group, s.xp, s.lectures, s.passed, s.simulations, s.avgSim, s.cases, s.initial, s.final])];
      break;
    case "attempts": {
      const [attempts, assignments] = await Promise.all([ids.length ? db.select("assignment_attempts", { where: { user_id: ids, status: "submitted" } }) : [], db.select("assignments")]);
      data = [["Студент", "Топ", "Тапсырма", "Балл (%)", "Өтті", "XP", "Күні"], ...attempts.map((a) => [name(a.user_id), group(a.user_id), assignments.find((x) => x.id === a.assignment_id)?.title ?? "", a.score, a.passed ? "иә" : "жоқ", a.xp_awarded, a.submitted_at])];
      break;
    }
    case "simulations": {
      const [evals, sessions, scenarios] = await Promise.all([ids.length ? db.select("simulation_evaluations", { where: { user_id: ids } }) : [], db.select("simulation_sessions"), db.select("simulation_scenarios")]);
      const keys = ["communication", "ethics", "knowledge", "emotional", "problem_solving", "argumentation", "decision"];
      data = [["Студент", "Топ", "Сценарий", ...keys, "Жалпы", "Режим", "Күні"], ...evals.map((e) => {
        const s = sessions.find((x) => x.id === e.session_id);
        return [name(e.user_id), group(e.user_id), scenarios.find((x) => x.id === s?.scenario_id)?.title ?? "", ...keys.map((k) => e.scores[k] ?? null), e.total, e.mode, e.created_at];
      })];
      break;
    }
    case "diagnostics": {
      const results = ids.length ? await db.select("diagnostic_results", { where: { user_id: ids } }) : [];
      data = [["Студент", "Топ", "Кезең", ...COMPETENCIES.map((c) => c.label), "Жалпы", "Күні"], ...results.map((r) => [name(r.user_id), group(r.user_id), STAGE_LABELS[r.stage], ...COMPETENCIES.map((c) => r.competency_scores[c.key] ?? null), r.total, r.created_at])];
      break;
    }
    case "cases": {
      const [subs, cases] = await Promise.all([ids.length ? db.select("case_submissions", { where: { user_id: ids } }) : [], db.select("case_studies")]);
      data = [["Студент", "Топ", "Жағдаят", "Балл (%)", "Оқытушы пікірі", "Күні"], ...subs.map((s) => [name(s.user_id), group(s.user_id), cases.find((c) => c.id === s.case_id)?.title ?? "", s.score, s.teacher_feedback, s.created_at])];
      break;
    }
    default:
      return jsonError("Белгісіз есеп түрі.", 400);
  }
  return new NextResponse(csv(data), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="teacher-lab-${type}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
});
