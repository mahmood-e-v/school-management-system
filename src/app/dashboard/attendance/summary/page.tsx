import { PageHeader } from "@/components/common/page-header";
import { getClasses } from "@/lib/actions/class";
import { SummaryView } from "@/components/attendance/summary-view";

export default async function AttendanceSummaryPage() {
    const classes = await getClasses();

    return (
        <>
            <PageHeader title="Attendance summary" />
            <SummaryView classes={classes} />
        </>
    );
}
