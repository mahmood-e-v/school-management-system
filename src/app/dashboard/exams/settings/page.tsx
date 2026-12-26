import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageHeader } from "@/components/common/page-header";
import { GradesManagement } from "@/components/exams/settings/grades-management";
import { RemarksManagement } from "@/components/exams/settings/remarks-management";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getGrades, getRemarksSafe } from "@/lib/actions/settings";

export default async function ExamSettingsPage() {
    const session = await auth();
    if (session?.user?.role !== "admin") redirect("/dashboard/exams");

    const [grades, remarks] = await Promise.all([getGrades(), getRemarksSafe()]);

    return (
        <>
            <PageHeader title="Grades and comments" description="Used in mark entry and on every report card." />
            <Tabs defaultValue="comments">
                <TabsList>
                    <TabsTrigger value="comments">Automatic comments</TabsTrigger>
                    <TabsTrigger value="grades">Grades</TabsTrigger>
                </TabsList>
                <TabsContent value="comments" className="mt-5"><RemarksManagement initialRemarks={remarks} /></TabsContent>
                <TabsContent value="grades" className="mt-5"><GradesManagement initialGrades={grades} /></TabsContent>
            </Tabs>
        </>
    );
}
