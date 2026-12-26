// Automatic comments.
//
// Each comment in the comment bank can carry a rule: "use when the score is at least X%",
// or "use when the student was absent". The highest rule the score reaches wins.
// Marks entry and report cards both use this file, so they always agree.

export type RemarkTarget = "Subject" | "ClassTeacher";

export interface RemarkRule {
    text: string;
    type: string; // "Subject" | "ClassTeacher" | "General"
    autoFrom?: number | null;
    autoAbsent?: boolean;
}

export interface SubjectScore {
    total: number;
    /** null when nothing has been entered yet */
    obtained: number | null;
    absent: boolean;
}

/** Rules for this target first, then General ones, so a specific rule wins a tie. */
function rulesFor(rules: RemarkRule[], target: RemarkTarget): RemarkRule[] {
    return [
        ...rules.filter((r) => r.type === target),
        ...rules.filter((r) => r.type === "General"),
    ];
}

function forPercentage(rules: RemarkRule[], target: RemarkTarget, percentage: number): string {
    let best: RemarkRule | null = null;
    for (const rule of rulesFor(rules, target)) {
        if (typeof rule.autoFrom !== "number" || rule.autoAbsent) continue;
        if (percentage < rule.autoFrom) continue;
        if (!best || rule.autoFrom > (best.autoFrom as number)) best = rule;
    }
    return best?.text ?? "";
}

function forAbsent(rules: RemarkRule[], target: RemarkTarget): string {
    return rulesFor(rules, target).find((r) => r.autoAbsent)?.text ?? "";
}

export function autoSubjectRemark(rules: RemarkRule[], score: SubjectScore): string {
    if (score.absent) return forAbsent(rules, "Subject");
    if (score.obtained === null || score.total <= 0) return "";
    return forPercentage(rules, "Subject", (score.obtained / score.total) * 100);
}

/**
 * Based on the overall percentage. Stays empty until every subject has a mark or an absence,
 * so a half-entered sheet never produces a misleading comment. Exams a student missed are left
 * out of the percentage here, so the comment reflects the papers they actually sat.
 */
export function autoClassRemark(rules: RemarkRule[], scores: SubjectScore[]): string {
    if (scores.length === 0) return "";
    if (scores.some((s) => !s.absent && s.obtained === null)) return "";

    if (scores.some((s) => s.absent)) {
        const text = forAbsent(rules, "ClassTeacher");
        if (text) return text;
    }

    const sat = scores.filter((s) => !s.absent);
    const total = sat.reduce((sum, s) => sum + s.total, 0);
    if (total <= 0) return "";
    const obtained = sat.reduce((sum, s) => sum + (s.obtained ?? 0), 0);
    return forPercentage(rules, "ClassTeacher", (obtained / total) * 100);
}

/**
 * A comment counts as hand-written if it was saved that way, or if it was saved before
 * automatic comments existed (no flag) and has text. Those are never overwritten.
 */
export function isManualRemark(flag: boolean | null | undefined, text: string | null | undefined): boolean {
    if (typeof flag === "boolean") return flag;
    return Boolean(text && text.trim());
}

/** Used when an admin starts from an empty comment bank. Every entry can be edited afterwards. */
export const SUGGESTED_REMARKS: RemarkRule[] = [
    { type: "Subject", autoFrom: 90, text: "Excellent work, keep it up." },
    { type: "Subject", autoFrom: 80, text: "Very good progress." },
    { type: "Subject", autoFrom: 70, text: "Good work, aim higher." },
    { type: "Subject", autoFrom: 60, text: "Satisfactory, needs more practice." },
    { type: "Subject", autoFrom: 50, text: "Fair, needs regular revision." },
    { type: "Subject", autoFrom: 35, text: "Needs more effort and practice." },
    { type: "Subject", autoFrom: 0, text: "Needs extra support in this subject." },
    { type: "Subject", autoAbsent: true, text: "Absent for this exam." },
    { type: "ClassTeacher", autoFrom: 90, text: "Outstanding performance. Keep up the excellent work." },
    { type: "ClassTeacher", autoFrom: 80, text: "Very good performance. Keep it up." },
    { type: "ClassTeacher", autoFrom: 70, text: "Good performance. Can achieve even more with steady effort." },
    { type: "ClassTeacher", autoFrom: 60, text: "Satisfactory performance. More practice will help." },
    { type: "ClassTeacher", autoFrom: 50, text: "Fair performance. Needs regular study at home." },
    { type: "ClassTeacher", autoFrom: 35, text: "Needs to work harder and revise regularly." },
    { type: "ClassTeacher", autoFrom: 0, text: "Needs close support from teachers and parents." },
    { type: "ClassTeacher", autoAbsent: true, text: "Was absent for one or more exams." },
];
