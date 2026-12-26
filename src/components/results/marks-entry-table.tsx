"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExcelMarksUpload } from "@/components/results/excel-marks-upload";
import { RemarkEditor } from "@/components/results/remark-editor";
import { saveExamMarks } from "@/lib/actions/result";
import { isAbsentText, type MarksChanges } from "@/lib/marks";
import { autoClassRemark, autoSubjectRemark, type RemarkRule, type SubjectScore } from "@/lib/remarks";
import { cn } from "@/lib/utils";

interface Subject {
    _id: string;
    name: string;
    totalMarks: number;
}

interface MarksEntryTableProps {
    exam: any;
    sheet: any[];
    subjects: Subject[];
    remarksList: (RemarkRule & { _id: string })[];
}

/** What the teacher typed ("" = not entered, "AB" = absent), and their own comment if they wrote one. */
interface Cell {
    mark: string;
    manual: string | null;
}
interface StudentEntry {
    subjects: Record<string, Cell>;
    classManual: string | null;
}
type Entries = Record<string, StudentEntry>;

const EMPTY: Readonly<Cell> = Object.freeze({ mark: "", manual: null });

function fromSheet(sheet: any[], subjects: Subject[]): Entries {
    return Object.fromEntries(
        sheet.map((student) => [
            student.studentId,
            {
                subjects: Object.fromEntries(
                    subjects.map((sub) => {
                        const saved = student.marks[sub.name];
                        if (!saved) return [sub.name, EMPTY];
                        return [
                            sub.name,
                            {
                                mark: saved.absent ? "AB" : String(saved.obtained),
                                manual: saved.remarkManual ? saved.remarks : null,
                            },
                        ];
                    })
                ),
                classManual: student.classTeacherRemarkManual ? student.classTeacherRemark : null,
            },
        ])
    );
}

function isInvalid(mark: string, total: number) {
    if (mark === "" || mark === "AB") return false;
    const n = Number(mark);
    return !Number.isFinite(n) || n < 0 || n > total;
}

function toScore(cell: Cell, total: number): SubjectScore {
    const absent = cell.mark === "AB";
    const entered = cell.mark !== "" && !absent && !isInvalid(cell.mark, total);
    return { total, absent, obtained: entered ? Number(cell.mark) : null };
}

const sameCell = (a: Cell, b: Cell) => a.mark === b.mark && a.manual === b.manual;

export function MarksEntryTable({ exam, sheet, subjects, remarksList }: MarksEntryTableProps) {
    const [saved, setSaved] = useState<Entries>(() => fromSheet(sheet, subjects));
    const [entries, setEntries] = useState<Entries>(saved);
    const [view, setView] = useState("all");
    const [saving, setSaving] = useState(false);

    // On a phone, one subject at a time is far easier than a wide table
    useEffect(() => {
        if (subjects.length > 1 && window.matchMedia("(max-width: 767px)").matches) setView(subjects[0].name);
    }, [subjects]);

    const visible = view === "all" ? subjects : subjects.filter((s) => s.name === view);
    const oneSubject = visible.length === 1;
    const showOverall = view === "all";

    const subjectOptions = useMemo(
        () => [...new Set(remarksList.filter((r) => r.type === "Subject" || r.type === "General").map((r) => r.text))],
        [remarksList]
    );
    const classOptions = useMemo(
        () => [...new Set(remarksList.filter((r) => r.type === "ClassTeacher" || r.type === "General").map((r) => r.text))],
        [remarksList]
    );
    const hasRules = remarksList.some((r) => typeof r.autoFrom === "number" || r.autoAbsent);

    const changes = useMemo(() => {
        const result: MarksChanges = {};
        for (const [id, entry] of Object.entries(entries)) {
            const before = saved[id];
            for (const sub of subjects) {
                const cell = entry.subjects[sub.name];
                if (sameCell(cell, before.subjects[sub.name])) continue;
                result[id] ??= {};
                (result[id].subjects ??= {})[sub.name] = {
                    value: cell.mark === "" ? null : cell.mark === "AB" ? "AB" : Number(cell.mark),
                    remark: cell.manual ?? "",
                    remarkManual: cell.manual !== null,
                };
            }
            if (entry.classManual !== before.classManual) {
                result[id] ??= {};
                result[id].classRemark = { text: entry.classManual ?? "", manual: entry.classManual !== null };
            }
        }
        return result;
    }, [entries, saved, subjects]);
    const dirty = Object.keys(changes).length > 0;

    // Warn before closing the tab with unsaved marks
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    function updateCell(studentId: string, subject: string, values: Partial<Cell>) {
        setEntries((prev) => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                subjects: {
                    ...prev[studentId].subjects,
                    [subject]: { ...prev[studentId].subjects[subject], ...values },
                },
            },
        }));
    }

    function handleMarkInput(studentId: string, subject: string, raw: string) {
        const text = raw.trim();
        // "a" or "ab" typed in the box means absent
        if (isAbsentText(text)) return updateCell(studentId, subject, { mark: "AB" });
        // Deleting from "AB" leaves "A", which should clear the box
        if (/[a-z]/i.test(text)) return updateCell(studentId, subject, { mark: "" });
        updateCell(studentId, subject, { mark: text });
    }

    /** Enter and the arrow keys move up and down the column, like a spreadsheet. */
    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) {
        const step = e.key === "Enter" || e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (e.key === "Backspace" && e.currentTarget.value === "AB") {
            e.preventDefault();
            updateCell(sheet[row].studentId, visible[col].name, { mark: "" });
            return;
        }
        if (!step) return;
        e.preventDefault();
        const next = document.getElementById(`mark-${row + step}-${col}`) as HTMLInputElement | null;
        next?.focus();
        next?.select();
    }

    function handleExcelUpload(rows: any[]) {
        const next: Entries = structuredClone(entries);
        const problems: string[] = [];
        let count = 0;

        rows.forEach((row) => {
            const student = next[row["Student ID"]];
            if (!student) return;
            if (String(row["Class Teacher Remark"] ?? "").trim()) student.classManual = String(row["Class Teacher Remark"]).trim();

            subjects.forEach((sub) => {
                const value = String(row[sub.name] ?? "").trim();
                const remark = String(row[`${sub.name} Remark`] ?? "").trim();
                // A fresh copy: empty cells share one object, so it must never be changed in place
                const cell = { ...student.subjects[sub.name] };
                student.subjects[sub.name] = cell;
                if (value) {
                    if (isAbsentText(value)) {
                        cell.mark = "AB";
                        count++;
                    } else if (isInvalid(value, sub.totalMarks)) {
                        problems.push(`${row["Student Name"] ?? "Student"}, ${sub.name}: "${value}"`);
                    } else {
                        cell.mark = String(Number(value));
                        count++;
                    }
                }
                if (remark) cell.manual = remark;
            });
        });

        setEntries(next);
        if (problems.length > 0) {
            toast.error(`${problems.length} ${problems.length === 1 ? "mark was" : "marks were"} skipped because the value is not valid`, {
                description: problems.slice(0, 5).join("; "),
                duration: 12000,
            });
        }
        toast.success(`${count} ${count === 1 ? "mark" : "marks"} read from Excel. Check them, then save.`);
    }

    function resetComments() {
        setEntries((prev) =>
            Object.fromEntries(
                Object.entries(prev).map(([id, entry]) => [
                    id,
                    {
                        classManual: showOverall ? null : entry.classManual,
                        subjects: Object.fromEntries(
                            Object.entries(entry.subjects).map(([name, cell]) => [
                                name,
                                visible.some((s) => s.name === name) ? { ...cell, manual: null } : cell,
                            ])
                        ),
                    },
                ])
            )
        );
    }

    async function handleSave() {
        const wrong = sheet
            .flatMap((s) => subjects.map((sub) => ({ s, sub })))
            .filter(({ s, sub }) => isInvalid(entries[s.studentId].subjects[sub.name].mark, sub.totalMarks));
        if (wrong.length > 0) {
            const { s, sub } = wrong[0];
            toast.error(`${s.name}: ${sub.name} must be from 0 to ${sub.totalMarks}`, {
                description: wrong.length > 1 ? `${wrong.length - 1} more to fix` : undefined,
            });
            return;
        }

        const snapshot = entries;
        setSaving(true);
        const result = await saveExamMarks(exam._id, exam.currentClassId._id, changes);
        setSaving(false);
        if (result.success) {
            setSaved(snapshot);
            toast.success("Marks saved");
        } else {
            toast.error(result.error);
        }
    }

    const manualCount = sheet.reduce((n, s) => {
        const entry = entries[s.studentId];
        const inSubjects = visible.filter((sub) => entry.subjects[sub.name].manual !== null).length;
        return n + inSubjects + (showOverall && entry.classManual !== null ? 1 : 0);
    }, 0);
    const filled = sheet.reduce(
        (n, s) => n + visible.filter((sub) => entries[s.studentId].subjects[sub.name].mark !== "").length,
        0
    );
    const expected = sheet.length * visible.length;

    if (sheet.length === 0) {
        return (
            <p className="rounded-lg border border-dashed bg-card px-5 py-12 text-center text-muted-foreground">
                This class has no students yet. Add them on the Students page.
            </p>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                {subjects.length > 1 ? (
                    <Select value={view} onValueChange={setView}>
                        <SelectTrigger aria-label="Subject" className="w-full sm:w-56">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All subjects</SelectItem>
                            {subjects.map((s) => (
                                <SelectItem key={s._id} value={s.name}>{s.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : <span />}
                <div className="flex flex-wrap gap-2">
                    {manualCount > 0 && hasRules && (
                        <Button variant="outline" onClick={resetComments}>
                            <Sparkles /> Make all comments automatic
                        </Button>
                    )}
                    <ExcelMarksUpload
                        subjects={subjects}
                        students={sheet.map((s) => ({ studentId: s.studentId, name: s.name, rollNo: s.rollNo }))}
                        onUpload={handleExcelUpload}
                    />
                </div>
            </div>

            <p className="text-sm text-muted-foreground">
                Type the mark, or press <span className="font-medium text-foreground">AB</span> if the student was absent.
                {hasRules
                    ? " Comments fill in by themselves. Click a comment to change it for one student."
                    : " Automatic comments are off until an administrator sets them up in Grades and comments."}
            </p>

            <section className="rounded-lg border bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/60 text-[13px] text-muted-foreground">
                            <tr className="border-b">
                                <th scope="col" className="hidden w-12 px-3 py-3 text-right font-medium sm:table-cell">No.</th>
                                <th scope="col" className="sticky left-0 z-10 bg-[#f4f7f5] px-3 py-3 text-left font-medium sm:min-w-52">Student</th>
                                {visible.map((sub) => (
                                    <th key={sub._id} scope="col" className={cn("border-l px-3 py-2 text-left font-medium", oneSubject ? "" : "w-48 min-w-48")}>
                                        <span className="block text-sm text-foreground">{sub.name}</span>
                                        out of {sub.totalMarks}
                                    </th>
                                ))}
                                {showOverall && (
                                    <>
                                        <th scope="col" className="border-l px-3 py-3 text-right font-medium">Total</th>
                                        <th scope="col" className="min-w-56 border-l px-3 py-3 text-left font-medium">Class teacher comment</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {sheet.map((student, row) => {
                                const entry = entries[student.studentId];
                                const scores = subjects.map((sub) => toScore(entry.subjects[sub.name], sub.totalMarks));
                                const obtained = scores.reduce((n, s) => n + (s.obtained ?? 0), 0);
                                const total = scores.reduce((n, s) => n + s.total, 0);
                                const complete = scores.every((s) => s.absent || s.obtained !== null);

                                return (
                                    <tr key={student.studentId}>
                                        <td className="hidden px-3 py-2 text-right text-muted-foreground sm:table-cell">{row + 1}</td>
                                        <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium">
                                            {student.name}
                                            <span className="block text-xs font-normal text-muted-foreground">Roll {student.rollNo}</span>
                                        </th>
                                        {visible.map((sub, col) => {
                                            const cell = entry.subjects[sub.name];
                                            const absent = cell.mark === "AB";
                                            const invalid = isInvalid(cell.mark, sub.totalMarks);
                                            return (
                                                <td key={sub._id} className={cn("border-l px-2 py-2 align-top", absent && "bg-warning-soft/60")}>
                                                    <div className={cn(oneSubject && "sm:flex sm:items-center sm:gap-3")}>
                                                        <div className="flex gap-1.5">
                                                            <input
                                                                id={`mark-${row}-${col}`}
                                                                inputMode="decimal"
                                                                autoComplete="off"
                                                                value={cell.mark}
                                                                placeholder="-"
                                                                aria-label={`${student.name}, ${sub.name}, mark out of ${sub.totalMarks}`}
                                                                aria-invalid={invalid}
                                                                onFocus={(e) => e.currentTarget.select()}
                                                                onChange={(e) => handleMarkInput(student.studentId, sub.name, e.target.value)}
                                                                onKeyDown={(e) => handleKeyDown(e, row, col)}
                                                                className={cn(
                                                                    "h-10 w-16 rounded-md border border-input bg-card px-2 text-right text-base outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/40 sm:h-9 sm:text-sm",
                                                                    absent && "border-warning/50 text-center font-medium text-warning",
                                                                    invalid && "border-destructive bg-destructive-soft text-destructive"
                                                                )}
                                                            />
                                                            <button
                                                                type="button"
                                                                tabIndex={-1}
                                                                aria-pressed={absent}
                                                                aria-label={`${student.name} was absent for ${sub.name}`}
                                                                title={absent ? "Remove absent" : "Mark absent"}
                                                                onClick={() => updateCell(student.studentId, sub.name, { mark: absent ? "" : "AB" })}
                                                                className={cn(
                                                                    "h-10 w-11 rounded-md border text-xs font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:h-9 sm:w-9",
                                                                    absent ? "border-warning bg-warning text-white" : "border-input text-muted-foreground hover:border-warning hover:text-warning"
                                                                )}
                                                            >
                                                                AB
                                                            </button>
                                                        </div>
                                                        {invalid ? (
                                                            <p className="px-1.5 py-1.5 text-xs text-destructive">Must be 0 to {sub.totalMarks}</p>
                                                        ) : (
                                                            (cell.mark !== "" || cell.manual !== null) && (
                                                                <RemarkEditor
                                                                    label={`${student.name}, ${sub.name}`}
                                                                    auto={autoSubjectRemark(remarksList, toScore(cell, sub.totalMarks))}
                                                                    manual={cell.manual}
                                                                    options={subjectOptions}
                                                                    onChange={(manual) => updateCell(student.studentId, sub.name, { manual })}
                                                                    className={cn("mt-1", oneSubject && "sm:mt-0 sm:flex-1 sm:text-sm")}
                                                                />
                                                            )
                                                        )}
                                                    </div>
                                                </td>
                                            );
                                        })}
                                        {showOverall && (
                                            <>
                                                <td className="border-l px-3 py-2 text-right align-top whitespace-nowrap">
                                                    <span className={cn("font-medium", !complete && "text-muted-foreground")}>{obtained} / {total}</span>
                                                    {complete && total > 0 && (
                                                        <span className="block text-xs text-muted-foreground">{((obtained / total) * 100).toFixed(1)}%</span>
                                                    )}
                                                </td>
                                                <td className="border-l px-2 py-2 align-top">
                                                    <RemarkEditor
                                                        label={`${student.name}, class teacher`}
                                                        auto={autoClassRemark(remarksList, scores)}
                                                        manual={entry.classManual}
                                                        options={classOptions}
                                                        emptyText={complete ? "Add comment" : "Appears when all marks are in"}
                                                        onChange={(classManual) =>
                                                            setEntries((prev) => ({ ...prev, [student.studentId]: { ...prev[student.studentId], classManual } }))
                                                        }
                                                    />
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t bg-card px-4 py-3 sm:mx-0 sm:rounded-lg sm:border sm:px-5">
                <p className="text-sm" aria-live="polite">
                    {filled} of {expected} entered
                    {dirty && <span className="ml-2 font-medium text-warning">Not saved yet</span>}
                </p>
                <Button onClick={handleSave} disabled={saving || !dirty} className="min-w-32">
                    {saving ? <Loader2 className="animate-spin" /> : <Save />} Save marks
                </Button>
            </div>
        </div>
    );
}
