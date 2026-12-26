import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
    return (
        <div aria-busy="true" aria-label="Loading">
            <Skeleton className="mb-6 h-8 w-48" />
            <div className="divide-y rounded-lg border bg-card">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-4">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-5 w-24" />
                    </div>
                ))}
            </div>
        </div>
    );
}
