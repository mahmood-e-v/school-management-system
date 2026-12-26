import { getStudents } from "@/lib/actions/student";
import { getClasses } from "@/lib/actions/class";
import { UploadStudentsDialog } from "@/components/students/upload-students-dialog";
import { StudentsTable } from "@/components/students/students-table";
import { ManageStudentDialog } from "@/components/students/manage-student-dialog";
import { auth } from "@/auth";
import { PageHeader } from "@/components/common/page-header";

export default async function StudentsPage() {
    const students = await getStudents();
    const classes = await getClasses();
    const session = await auth();
    const canManage = session?.user?.role === "admin" || session?.user?.permissions?.includes("manage_students");

    return (
        <>
            <PageHeader title="Students" description="Listed class by class, A to Z.">
                {canManage && <UploadStudentsDialog />}
                {canManage && <ManageStudentDialog mode="add" classes={classes} />}
            </PageHeader>
            <StudentsTable
                initialStudents={students}
                classes={classes}
                canManage={!!canManage}
            />
        </>
    );
}
