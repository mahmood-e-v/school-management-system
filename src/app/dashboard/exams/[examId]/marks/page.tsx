import { getExamSheetDebug } from "@/lib/actions/result-debug";
import { getRemarksSafe } from "@/lib/actions/settings";
import { MarksEntryTable } from "@/components/results/marks-entry-table";
import { ClassSelector } from "@/components/results/class-selector";
import { PageHeader } from "@/components/common/page-header";

interface MarksEntryPageProps {
    params: Promise<{ examId: string }>;
    searchParams: Promise<{ classId?: string }>;
}

export default async function MarksEntryPage({ params, searchParams }: MarksEntryPageProps) {
    const { examId } = await params;
    const { classId } = await searchParams;
    const [data, remarksList] = await Promise.all([getExamSheetDebug(examId, classId), getRemarksSafe()]);
    const exams = { href: "/dashboard/exams", label: "Exams and marks" };

    if (data.requiresClassSelection) {
        return (
            <>
                <PageHeader title={data.exam?.name || "Enter marks"} description="Choose the class you want to enter marks for." back={exams} />
                <ClassSelector examId={examId} classes={data.availableClasses || []} />
            </>
        );
    }

    if (data.error || !data.exam || !data.sheet) {
        return (
            <>
                <PageHeader title="Enter marks" back={exams} />
                <p className="rounded-lg border bg-card px-5 py-8 text-destructive">{data.error || "This exam could not be opened."}</p>
            </>
        );
    }

    const cls = data.exam.currentClassId;
    const back = data.exam.classes.length > 1 ? { href: `/dashboard/exams/${examId}/marks`, label: `All classes in ${data.exam.name}` } : exams;

    return (
        <>
            <PageHeader title={`${cls?.name} ${cls?.division}`} description={data.exam.name} back={back} />
            <MarksEntryTable
                key={`${examId}-${cls?._id}`}
                exam={data.exam}
                sheet={data.sheet}
                subjects={data.exam.currentSubjects || []}
                remarksList={remarksList}
            />
        </>
    );
}
