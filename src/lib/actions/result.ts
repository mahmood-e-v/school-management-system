"use server";

import dbConnect from "@/lib/db";
import ResultModel from "@/models/Result";
import ExamModel from "@/models/Exam";
import StudentModel from "@/models/Student";
import { auth } from "@/auth";
import { isManualRemark } from "@/lib/remarks";
import type { MarksChanges } from "@/lib/marks";
import { revalidatePath } from "next/cache";

/**
 * Saves only the marks and comments that were changed, and leaves everything else as it is.
 * Two teachers can therefore enter different subjects for the same class at the same time.
 */
export async function saveExamMarks(examId: string, classId: string, changes: MarksChanges) {
    try {
        const session = await auth();
        if (!session?.user) return { error: "Your session has ended. Sign in again, then save." };

        await dbConnect();
        const exam: any = await ExamModel.findById(examId).lean();
        if (!exam) return { error: "Exam not found" };

        const classConfig = exam.classes.find((c: any) => c.classId.toString() === classId);
        if (!classConfig) return { error: "This class is not part of the exam" };
        const totals = new Map<string, number>(classConfig.subjects.map((s: any) => [s.name, s.totalMarks]));

        const students: any[] = await StudentModel.find({ classId, _id: { $in: Object.keys(changes) } })
            .select("name")
            .lean();
        const existing: any[] = await ResultModel.find({
            examId,
            studentId: { $in: students.map((s) => s._id) },
        }).lean();

        const bulkOps: any[] = [];

        for (const student of students) {
            const studentId = student._id.toString();
            const change = changes[studentId];
            const current = existing.find((r) => r.studentId.toString() === studentId);
            const marks = new Map<string, any>((current?.marks ?? []).map((m: any) => [m.subject, m]));

            for (const [subject, entry] of Object.entries(change.subjects ?? {})) {
                const total = totals.get(subject);
                if (total === undefined) return { error: `${subject} is no longer part of this exam. Reload the page.` };

                if (entry.value === null) {
                    marks.delete(subject);
                    continue;
                }
                const absent = entry.value === "AB";
                const obtained = absent ? 0 : Number(entry.value);
                if (!Number.isFinite(obtained) || obtained < 0 || obtained > total) {
                    return { error: `${student.name}: ${subject} must be from 0 to ${total}` };
                }
                marks.set(subject, {
                    subject,
                    obtained,
                    total,
                    absent,
                    // Automatic comments are worked out from the comment bank whenever they are shown
                    remarks: entry.remarkManual ? String(entry.remark ?? "").trim() : "",
                    remarkManual: Boolean(entry.remarkManual),
                });
            }

            const set: any = { marks: Array.from(marks.values()) };
            if (change.classRemark) {
                set.classTeacherRemark = change.classRemark.manual ? change.classRemark.text.trim() : "";
                set.classTeacherRemarkManual = change.classRemark.manual;
            } else if (current) {
                set.classTeacherRemarkManual = isManualRemark(current.classTeacherRemarkManual, current.classTeacherRemark);
            }

            bulkOps.push({
                updateOne: { filter: { examId, studentId: student._id }, update: { $set: set }, upsert: true },
            });
        }

        if (bulkOps.length > 0) await ResultModel.bulkWrite(bulkOps);

        revalidatePath(`/dashboard/exams/${examId}/marks`);
        return { success: true };
    } catch (error: any) {
        console.error("Failed to save marks:", error);
        return { error: `Marks were not saved: ${error.message || "unknown error"}` };
    }
}
