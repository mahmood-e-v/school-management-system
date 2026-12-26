import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function ClassSelector({ examId, classes }: { examId: string; classes: any[] }) {
    return (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.filter((c) => c.classId).map((c) => (
                <li key={c.classId._id}>
                    <Link
                        href={`/dashboard/exams/${examId}/marks?classId=${c.classId._id}`}
                        className="flex items-center justify-between rounded-lg border bg-card px-5 py-4 outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        <span>
                            <span className="block font-medium">{c.classId.name} {c.classId.division}</span>
                            <span className="text-sm text-muted-foreground">{c.subjects.length} {c.subjects.length === 1 ? "subject" : "subjects"}</span>
                        </span>
                        <ChevronRight className="size-5 text-muted-foreground" />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
