import { getClasses, getAllClasses } from "@/lib/actions/class";
import { AddClassDialog } from "@/components/classes/add-class-dialog";
import { ViewStudentsDialog } from "@/components/classes/view-students-dialog";
import { EditClassDialog } from "@/components/classes/edit-class-dialog";
import { UploadClassesDialog } from "@/components/classes/upload-classes-dialog";
import { DeleteClassButton } from "@/components/classes/delete-class-button";
import { auth } from "@/auth";
import { PromoteStudentsDialog } from "@/components/classes/promote-students-dialog";
import { PageHeader } from "@/components/common/page-header";

export default async function ClassesPage() {
    const classes = await getClasses();
    const allClasses = await getAllClasses();
    const session = await auth();
    const canManageClasses = session?.user?.role === "admin" || session?.user?.permissions?.includes("manage_classes");
    const canManageStudents = session?.user?.role === "admin" || session?.user?.permissions?.includes("manage_students");

    return (
        <>
            <PageHeader title="Classes">
                {canManageClasses && (
                    <>
                        <PromoteStudentsDialog classes={classes} allClasses={allClasses} />
                        <UploadClassesDialog />
                        <AddClassDialog />
                    </>
                )}
            </PageHeader>

            {classes.length === 0 ? (
                <p className="rounded-lg border border-dashed bg-card px-5 py-12 text-center text-muted-foreground">
                    There are no classes for this academic year yet.
                    {canManageClasses && " Add one, or upload them from Excel."}
                </p>
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {classes.map((cls: any) => (
                        <li key={cls._id} className="flex flex-col rounded-lg border bg-card">
                            <div className="flex items-start justify-between gap-2 px-5 pt-4">
                                <div className="min-w-0">
                                    <h2 className="text-lg font-medium">{cls.name} {cls.division}</h2>
                                    <p className="truncate text-sm text-muted-foreground">
                                        {cls.classTeacher && cls.classTeacher !== "Not Assigned" ? cls.classTeacher : "No class teacher"}
                                    </p>
                                </div>
                                {canManageClasses && (
                                    <div className="-mr-2 flex shrink-0">
                                        <EditClassDialog
                                            classId={cls._id}
                                            className={cls.name}
                                            division={cls.division}
                                            currentTeacher={cls.classTeacher || ""}
                                        />
                                        <DeleteClassButton classId={cls._id} className={`${cls.name}-${cls.division}`} />
                                    </div>
                                )}
                            </div>
                            <div className="mt-4 border-t px-3 py-2">
                                <ViewStudentsDialog
                                    classId={cls._id}
                                    className={cls.name}
                                    division={cls.division}
                                    studentCount={cls.studentCount}
                                    canManageStudents={canManageStudents}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
