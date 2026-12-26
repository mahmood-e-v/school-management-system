import { getExams } from "@/lib/actions/exam";
import { getClasses } from "@/lib/actions/class";
import { getSchoolSettings } from "@/lib/actions/school";
import { CreateExamWrapper } from "@/components/exams/create-exam-wrapper";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { DeleteExamButton } from "@/components/exams/delete-exam-button";
import { EditExamDialog } from "@/components/exams/edit-exam-dialog";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";

import { auth } from "@/auth";

export default async function ExamsPage() {
    const exams = await getExams();
    const classes = await getClasses();
    const settings = await getSchoolSettings();
    const session = await auth();
    const isAdmin = session?.user?.role === "admin";

    return (
        <>
            <PageHeader title="Exams and marks">
                {isAdmin && <CreateExamWrapper classes={classes} currentAcademicYear={settings.currentAcademicYear} />}
            </PageHeader>

            <div className="overflow-hidden rounded-lg border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Exam</TableHead>
                                <TableHead className="hidden md:table-cell">Classes</TableHead>
                                <TableHead className="hidden sm:table-cell">Date</TableHead>
                                <TableHead className="hidden md:table-cell">Subjects</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {exams.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                                        No exams have been created for this academic year.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                exams.map((exam: any) => (
                                    <TableRow key={exam._id}>
                                        <TableCell className="font-medium whitespace-normal">
                                            <div>{exam.name}</div>
                                            <div className="text-xs text-muted-foreground">{exam.academicYear}</div>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <div className="flex max-w-md flex-wrap gap-1 whitespace-normal">
                                                {exam.classes?.map((c: any) => (
                                                    <span key={c._id} className="rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                                                        {c.classId ? `${c.classId.name} ${c.classId.division}` : "Deleted class"}
                                                    </span>
                                                ))}
                                                {(!exam.classes || exam.classes.length === 0) && <span className="text-muted-foreground">-</span>}
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            <div className="text-sm">{new Date(exam.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
                                            {exam.endDate && <div className="text-xs text-muted-foreground">to {new Date(exam.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">{exam.classes?.[0]?.subjects?.length || 0}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center justify-end gap-1">
                                                <Button asChild size="sm" variant="secondary">
                                                    <Link href={`/dashboard/exams/${exam._id}/marks`}>Enter marks</Link>
                                                </Button>
                                                {isAdmin && (
                                                    <>
                                                        <EditExamDialog exam={exam} classes={classes} />
                                                        <DeleteExamButton examId={exam._id} examName={exam.name} />
                                                    </>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
            </div>
        </>
    );
}
