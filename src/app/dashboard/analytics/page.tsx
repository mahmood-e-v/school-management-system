import { PageHeader } from "@/components/common/page-header";
import { getAnalyticsData } from "@/lib/actions/analytics";
import { AnalyticsDashboard } from "@/components/analytics/dashboard-charts";

export default async function AnalyticsPage() {
    const data = await getAnalyticsData();

    if (data.error) {
        return <div>Error loading analytics</div>;
    }

    return (
        <>
            <PageHeader title="Analytics" />
            <AnalyticsDashboard
                attendanceStats={data.attendanceStats}
                examPerformance={data.examPerformance}
            />
        </>
    );
}
