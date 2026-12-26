"use server";

import dbConnect from "@/lib/db";
import { byClass, byStudentName } from "@/lib/sort";
import { autoClassRemark, autoSubjectRemark, isManualRemark, type RemarkRule, type SubjectScore } from "@/lib/remarks";
import ExamModel from "@/models/Exam";
import ResultModel from "@/models/Result";
import StudentModel from "@/models/Student";
import ClassModel from "@/models/Class";
import GradeModel from "@/models/Grade";
import RemarkModel from "@/models/Remark";

export async function getClassesWithExams(academicYear?: string) {
    try {
        await dbConnect();
        
        const query: any = {};
        if (academicYear) {
            query.academicYear = academicYear;
        }

        const classes = (await ClassModel.find(query).lean()).sort(byClass);
        return JSON.parse(JSON.stringify(classes));
    } catch (error) {
        return [];
    }
}

export async function getExamsForClass(classId: string) {
    try {
        await dbConnect();
        // find exams where classes.classId matches
        const exams = await ExamModel.find({ "classes.classId": classId }).sort({ startDate: -1 });
        return JSON.parse(JSON.stringify(exams));
    } catch (error) {
        return [];
    }
}

export async function generateClassReportSafe(examId: string, classId: string): Promise<any> {
    try {
        await dbConnect();

        // 1. Fetch Exam (Raw)
        const exam: any = await ExamModel.findById(examId).lean();
        if (!exam) return { error: "Exam not found" };

        const classConfig = exam.classes.find((c: any) => c.classId.toString() === classId);
        if (!classConfig) return { error: "Class not found in exam" };

        const subjects = classConfig.subjects;

        // 2. Fetch Students (Raw)
        const students: any[] = await StudentModel.find({ classId }).lean();
        students.sort(byStudentName);

        // 3. Fetch Results (Raw)
        const studentIds = students.map((s: any) => s._id.toString());
        const results: any[] = await ResultModel.find({ examId, studentId: { $in: studentIds } }).lean();

        // 4. Fetch Grades (Raw)
        const grades: any[] = await GradeModel.find({}).sort({ minPercentage: -1 }).lean();

        // Comment rules, for students whose comments are automatic
        const remarkRules = (await RemarkModel.find({}).sort({ createdAt: 1 }).lean()) as unknown as RemarkRule[];

        // Helper to calculate grade
        const getGrade = (percentage: number) => {
            // Grades are sorted highest first, so this is the highest grade whose starting percentage is reached.
            // The upper limit is not checked: 79.5 belongs to 70-79 instead of falling between two grades.
            return grades.find((g: any) => percentage >= g.minPercentage) || { name: "F", gradePoint: 0 };
        };

        // 5. Construct Report Data Manually
        const reportData = students.map((student: any) => {
            const result = results.find((r: any) => r.studentId.toString() === student._id.toString());

            let totalObtained = 0;
            let maxTotal = 0;
            let isFailed = false;
            let isAbsent = false;
            const scores: SubjectScore[] = [];

            const subjectMarks = subjects.map((sub: any) => {
                const markEntry = result?.marks?.find((m: any) => m.subject === sub.name);
                const obtained = markEntry?.obtained || 0;
                const total = sub.totalMarks;

                const absent = Boolean(markEntry?.absent);
                const score: SubjectScore = { total, absent, obtained: markEntry ? obtained : null };
                scores.push(score);
                if (absent) isAbsent = true;

                // Check for fail conditions (e.g. < 35% or custom logic if needed)
                // An absence is not a fail: it is reported separately.
                let isSubjectFail = false;
                if (!absent && (obtained / total) * 100 < 35) {
                    isFailed = true;
                    isSubjectFail = true;
                }

                totalObtained += obtained;
                maxTotal += total;

                const percentage = total > 0 ? (obtained / total) * 100 : 0;
                const grade = getGrade(percentage);

                return {
                    subject: String(sub.name),
                    obtained: Number(obtained),
                    total: Number(total),
                    percentage: percentage.toFixed(1),
                    grade: absent ? "AB" : String(grade.name),
                    absent,
                    remarks: isManualRemark(markEntry?.remarkManual, markEntry?.remarks)
                        ? String(markEntry?.remarks || "")
                        : autoSubjectRemark(remarkRules, score),
                    isFail: isSubjectFail
                };
            });

            const overallPercentage = maxTotal > 0 ? (totalObtained / maxTotal) * 100 : 0;
            const overallGrade = getGrade(overallPercentage);

            // Determine result status
            // If any subject is failed, the overall result is FAILED? Or just based on total %?
            // User requirement was "Rank only passed students", implying a pass/fail distinction exists.
            // Using a simple 35% rule for now as default.
            // Missed an exam but failed nothing they sat: "ABSENT", not "FAILED". Only PASSED students are ranked.
            const resultStatus = isFailed ? "FAILED" : isAbsent ? "ABSENT" : overallPercentage >= 35 ? "PASSED" : "FAILED";

            return {
                student: {
                    _id: student._id.toString(),
                    name: String(student.name),
                    rollNo: String(student.rollNo),
                    admissionNo: student.admissionNo ? String(student.admissionNo) : "",
                },
                results: subjectMarks,
                summary: {
                    totalObtained: Number(totalObtained),
                    maxTotal: Number(maxTotal),
                    percentage: overallPercentage.toFixed(2),
                    grade: String(overallGrade.name),
                    gradePoint: Number(overallGrade.gradePoint || 0),
                    result: resultStatus,
                    rank: 0, // Placeholder
                    classTeacherRemark: isManualRemark(result?.classTeacherRemarkManual, result?.classTeacherRemark)
                        ? String(result?.classTeacherRemark || "")
                        : autoClassRemark(remarkRules, scores),
                    principalRemark: result?.principalRemark ? String(result.principalRemark) : ""
                }
            };
        });

        // 6. Calculate Ranks (ONLY FOR PASSED STUDENTS)
        const passedStudents = reportData.filter(d => d.summary.result === "PASSED");
        passedStudents.sort((a, b) => parseFloat(b.summary.percentage) - parseFloat(a.summary.percentage));

        passedStudents.forEach((d, index) => {
            d.summary.rank = index + 1;
        });

        // FAILED students get minimal rank (e.g. 0 or nothing)

        // 7. reportData is already A to Z by name, because students were sorted above

        // 8. Final Manual Object Construction
        const safePayload = {
            examName: String(exam.name || ""),
            academicYear: String(exam.academicYear || ""),
            date: exam.startDate ? new Date(exam.startDate).toISOString() : "",
            gradingTable: grades.map((g: any) => ({
                name: String(g.name),
                minPercentage: Number(g.minPercentage),
                maxPercentage: Number(g.maxPercentage),
                description: String(g.description || "")
            })),
            reportData: reportData
        };

        return safePayload;

    } catch (error) {
        console.error("Report Generation Error:", error);
        return { error: "Failed to generate report" };
    }
}
