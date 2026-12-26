import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { AttendanceBoard } from "@/components/dashboard/dashboard-stats";
import { getDashboardStats } from "@/lib/actions/dashboard";
import { getExams } from "@/lib/actions/exam";
import { CalendarCheck, FileText, PencilLine } from "lucide-react";

export default async function DashboardPage() {
    const [session, stats, exams] = await Promise.all([auth(), getDashboardStats(), getExams()]);
    const canTakeAttendance =
        session?.user?.role === "admin" || Boolean(session?.user?.permissions?.includes("take_attendance"));

    const today = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dubai",
    });

    return (
        <>
            <PageHeader title="Today" description={today}>
                {canTakeAttendance && (
                    <Button asChild>
                        <Link href="/dashboard/attendance"><CalendarCheck /> Take attendance</Link>
                    </Button>
                )}
                <Button asChild variant="outline">
                    <Link href="/dashboard/exams"><PencilLine /> Enter marks</Link>
                </Button>
                <Button asChild variant="outline">
                    <Link href="/dashboard/reports/report-cards"><FileText /> Print report cards</Link>
                </Button>
            </PageHeader>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                <AttendanceBoard initialData={stats} canTakeAttendance={canTakeAttendance} />

                <aside className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
                    <section className="rounded-lg border bg-card">
                        <h2 className="border-b px-5 py-3.5 font-medium">This academic year</h2>
                        <dl className="divide-y text-sm">
                            {[
                                { label: "Students", value: stats.totalStudents, href: "/dashboard/students" },
                                { label: "Classes", value: stats.classData.length, href: "/dashboard/classes" },
                                { label: "Exams", value: stats.totalExams, href: "/dashboard/exams" },
                            ].map((row) => (
                                <div key={row.label} className="relative flex items-center justify-between px-5 py-3 hover:bg-muted/60">
                                    <dt>
                                        <Link href={row.href} className="after:absolute after:inset-0">{row.label}</Link>
                                    </dt>
                                    <dd className="text-lg font-semibold">{row.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="rounded-lg border bg-card">
                        <h2 className="border-b px-5 py-3.5 font-medium">Latest exams</h2>
                        {exams.length === 0 ? (
                            <p className="px-5 py-4 text-sm text-muted-foreground">No exams have been created for this year.</p>
                        ) : (
                            <ul className="divide-y text-sm">
                                {exams.slice(0, 4).map((exam: any) => (
                                    <li key={exam._id} className="relative flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/60">
                                        <div className="min-w-0">
                                            <Link href={`/dashboard/exams/${exam._id}/marks`} className="block truncate font-medium after:absolute after:inset-0">
                                                {exam.name}
                                            </Link>
                                            <span className="text-muted-foreground">
                                                {exam.classes?.length || 0} {exam.classes?.length === 1 ? "class" : "classes"}
                                            </span>
                                        </div>
                                        <span className="shrink-0 text-primary">Enter marks</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </>
    );
}
