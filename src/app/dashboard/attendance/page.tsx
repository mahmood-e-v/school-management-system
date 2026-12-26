import { auth } from "@/auth";
import { AttendanceForm } from "@/components/attendance/attendance-form";
import { AttendanceReports } from "@/components/attendance/attendance-reports";
import { PageHeader } from "@/components/common/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getClasses } from "@/lib/actions/class";
import { getSchoolSettings } from "@/lib/actions/school";

interface AttendancePageProps {
    searchParams: Promise<{ classId?: string; date?: string }>;
}

export default async function AttendancePage({ searchParams }: AttendancePageProps) {
    const { classId, date } = await searchParams;
    const [classes, session, school] = await Promise.all([getClasses(), auth(), getSchoolSettings()]);
    const canTakeAttendance = session?.user?.role === "admin" || session?.user?.permissions?.includes("take_attendance");
    const validDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;

    return (
        <>
            <PageHeader title="Attendance" />
            <Tabs defaultValue={canTakeAttendance ? "mark" : "reports"}>
                <TabsList className="print:hidden">
                    {canTakeAttendance && <TabsTrigger value="mark">Take attendance</TabsTrigger>}
                    <TabsTrigger value="reports">Reports</TabsTrigger>
                </TabsList>
                {canTakeAttendance && (
                    <TabsContent value="mark" className="mt-5">
                        <AttendanceForm key={`${classId}-${validDate}`} classes={classes} initialClassId={classId} initialDate={validDate} />
                    </TabsContent>
                )}
                <TabsContent value="reports" className="mt-5">
                    <AttendanceReports classes={classes} school={{ name: school.name, address: school.address, logo: school.logo }} />
                </TabsContent>
            </Tabs>
        </>
    );
}
