"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { getDashboardStats } from "@/lib/actions/dashboard";
import { cn } from "@/lib/utils";

interface AttendanceBoardProps {
    initialData: any;
    canTakeAttendance: boolean;
}

/** One row per class: who is the teacher, is the register taken, and how many are present. */
export function AttendanceBoard({ initialData, canTakeAttendance }: AttendanceBoardProps) {
    const [data, setData] = useState(initialData);
    const [date, setDate] = useState<string>(initialData.attendance.date);
    const [loading, setLoading] = useState(false);

    async function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
        const newDate = e.target.value;
        if (!newDate) return;
        setDate(newDate);
        setLoading(true);
        const newData: any = await getDashboardStats(newDate);
        if (newData.error) toast.error(newData.error);
        else setData(newData);
        setLoading(false);
    }

    const rows = data.attendance.details.map((d: any) => ({
        ...d,
        taken: d.present !== "-",
        teacher: data.classData.find((c: any) => c._id === d.classId)?.classTeacher,
    }));
    const taken = rows.filter((r: any) => r.taken);
    const present = taken.reduce((n: number, r: any) => n + r.present, 0);
    const strength = taken.reduce((n: number, r: any) => n + r.total, 0);

    return (
        <section className="rounded-lg border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
                <div>
                    <h2 className="font-medium">Attendance by class</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground" aria-live="polite">
                        {taken.length} of {rows.length} registers taken
                        {strength > 0 && `, ${present} of ${strength} students present (${Math.round((present / strength) * 100)}%)`}
                    </p>
                </div>
                <Input type="date" aria-label="Attendance date" value={date} onChange={handleDateChange} className="w-auto" />
            </div>

            {rows.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                    {data.error || "There are no classes for this academic year yet. Add them on the Classes page."}
                </p>
            ) : (
                <ul className={cn("divide-y", loading && "opacity-50")}>
                    {rows.map((row: any) => {
                        const share = row.total > 0 ? (row.present / row.total) * 100 : 0;
                        return (
                            <li key={row.classId} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_110px]">
                                <div className="min-w-0">
                                    <p className="font-medium">{row.className}</p>
                                    <p className="truncate text-muted-foreground">
                                        {row.teacher === "Not Assigned" ? "No class teacher" : row.teacher}
                                    </p>
                                </div>
                                {row.taken ? (
                                    <div className="order-3 col-span-2 flex items-center gap-3 sm:order-none sm:col-span-1">
                                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                            <div className={cn("h-full rounded-full", share < 75 ? "bg-chart-2" : "bg-primary")} style={{ width: `${Math.min(share, 100)}%` }} />
                                        </div>
                                        <span className="w-16 text-right">{row.present} / {row.total}</span>
                                    </div>
                                ) : (
                                    <p className="order-3 col-span-2 text-muted-foreground sm:order-none sm:col-span-1">
                                        Not taken, {row.total} {row.total === 1 ? "student" : "students"}
                                    </p>
                                )}
                                <div className="text-right">
                                    {canTakeAttendance && (
                                        <Link
                                            href={`/dashboard/attendance?classId=${row.classId}&date=${date}`}
                                            className={cn(
                                                "inline-flex h-9 items-center rounded-md px-3 font-medium",
                                                row.taken ? "text-primary hover:bg-accent" : "bg-secondary text-secondary-foreground hover:bg-accent"
                                            )}
                                        >
                                            {row.taken ? "Edit" : "Take"}
                                        </Link>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
