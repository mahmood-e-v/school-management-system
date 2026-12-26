"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAttendanceSheetData, saveAttendance } from "@/lib/actions/attendance";
import { cn } from "@/lib/utils";

interface ClassType {
    _id: string;
    name: string;
    division: string;
}

interface Row {
    _id: string;
    name: string;
    rollNo: string;
    status: string;
    remark: string;
}

const REASONS = ["Sick", "Long Leave", "Excused Absence", "Family Function", "Other"];

interface AttendanceFormProps {
    classes: ClassType[];
    initialClassId?: string;
    initialDate?: string;
}

export function AttendanceForm({ classes, initialClassId, initialDate }: AttendanceFormProps) {
    const [selectedClass, setSelectedClass] = useState(
        classes.some((c) => c._id === initialClassId) ? (initialClassId as string) : ""
    );
    const [date, setDate] = useState(initialDate || new Date().toISOString().split("T")[0]);
    const [students, setStudents] = useState<Row[]>([]);
    const [alreadySaved, setAlreadySaved] = useState(false);
    const [changed, setChanged] = useState(false);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const latestRequest = useRef(0);

    const loadData = useCallback(async () => {
        if (!selectedClass || !date) {
            setStudents([]);
            return;
        }
        const request = ++latestRequest.current;
        setLoading(true);
        const data = await getAttendanceSheetData(selectedClass, date);
        if (request !== latestRequest.current) return; // the class or date changed while loading
        if (data.students) {
            setStudents(data.students as Row[]);
            setAlreadySaved(Boolean(data.attendanceId));
            setChanged(false);
        } else {
            setStudents([]);
            toast.error(data.error);
        }
        setLoading(false);
    }, [selectedClass, date]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    function update(id: string, values: Partial<Row>) {
        setStudents((prev) => prev.map((s) => (s._id === id ? { ...s, ...values } : s)));
        setChanged(true);
    }

    function markAllPresent() {
        setStudents((prev) => prev.map((s) => ({ ...s, status: "Present", remark: "" })));
        setChanged(true);
    }

    async function handleSave() {
        setSaving(true);
        const formData = new FormData();
        formData.append("classId", selectedClass);
        formData.append("date", date);
        students.forEach((s) => {
            const present = s.status === "Present";
            if (present) formData.append(`status-${s._id}`, "on");
            formData.append(`remark-${s._id}`, present ? "" : s.remark || "");
        });
        const result = await saveAttendance(formData);
        setSaving(false);
        if (result.success) {
            toast.success("Attendance saved");
            setAlreadySaved(true);
            setChanged(false);
        } else {
            toast.error(result.error || "Attendance was not saved. Try again.");
        }
    }

    const absent = students.filter((s) => s.status !== "Present").length;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-end">
                <div className="space-y-1.5">
                    <Label htmlFor="att-class">Class</Label>
                    <Select onValueChange={setSelectedClass} value={selectedClass} disabled={saving}>
                        <SelectTrigger id="att-class" className="w-full sm:w-56">
                            <SelectValue placeholder="Choose a class" />
                        </SelectTrigger>
                        <SelectContent>
                            {classes.map((cls) => (
                                <SelectItem key={cls._id} value={cls._id}>
                                    {cls.name} - {cls.division}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="att-date">Date</Label>
                    <Input id="att-date" type="date" value={date} disabled={saving} onChange={(e) => setDate(e.target.value)} />
                </div>
            </div>

            {!selectedClass ? (
                <p className="rounded-lg border border-dashed bg-card px-5 py-12 text-center text-muted-foreground">
                    Choose a class to open its register.
                </p>
            ) : loading ? (
                <p className="flex items-center justify-center gap-2 rounded-lg border bg-card px-5 py-12 text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Opening register
                </p>
            ) : students.length === 0 ? (
                <p className="rounded-lg border border-dashed bg-card px-5 py-12 text-center text-muted-foreground">
                    This class has no students yet. Add them on the Students page.
                </p>
            ) : (
                <section className="rounded-lg border bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
                        <p className="text-sm text-muted-foreground">
                            {alreadySaved ? "Already taken for this date. You can edit it." : "Everyone starts as present. Tap the students who are absent."}
                        </p>
                        {absent > 0 && (
                            <Button type="button" variant="outline" size="sm" onClick={markAllPresent}>
                                Mark all present
                            </Button>
                        )}
                    </div>

                    <ol className="divide-y">
                        {students.map((student, index) => {
                            const isPresent = student.status === "Present";
                            const reasons = student.remark && !REASONS.includes(student.remark) ? [...REASONS, student.remark] : REASONS;
                            return (
                                <li key={student._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-5", !isPresent && "bg-destructive-soft/60")}>
                                    <span className="w-6 text-right text-sm text-muted-foreground">{index + 1}</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">{student.name}</p>
                                        <p className="text-[13px] text-muted-foreground">Roll {student.rollNo}</p>
                                    </div>
                                    {!isPresent && (
                                        <Select value={student.remark || ""} onValueChange={(remark) => update(student._id, { remark })}>
                                            <SelectTrigger aria-label={`Reason for ${student.name}`} className="order-last ml-10 w-[calc(100%-2.5rem)] sm:order-none sm:ml-0 sm:w-44">
                                                <SelectValue placeholder="Add a reason" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {reasons.map((r) => (
                                                    <SelectItem key={r} value={r}>{r}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isPresent}
                                        aria-label={`${student.name} is present`}
                                        onClick={() => update(student._id, isPresent ? { status: "Absent" } : { status: "Present", remark: "" })}
                                        className={cn(
                                            "h-11 w-24 rounded-md border text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-9",
                                            isPresent
                                                ? "border-success/30 bg-success-soft text-success hover:border-success"
                                                : "border-destructive bg-destructive text-white hover:bg-destructive/90"
                                        )}
                                    >
                                        {isPresent ? "Present" : "Absent"}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>

                    <div className="sticky bottom-0 flex items-center justify-between gap-4 rounded-b-lg border-t bg-card px-4 py-3 sm:px-5">
                        <p className="text-sm" aria-live="polite">
                            <span className="font-medium text-success">{students.length - absent} present</span>
                            <span className="mx-2 text-border">|</span>
                            <span className={cn("font-medium", absent ? "text-destructive" : "text-muted-foreground")}>{absent} absent</span>
                        </p>
                        <Button onClick={handleSave} disabled={saving || (alreadySaved && !changed)} className="min-w-36">
                            {saving && <Loader2 className="animate-spin" />}
                            {alreadySaved && !changed ? "Saved" : "Save attendance"}
                        </Button>
                    </div>
                </section>
            )}
        </div>
    );
}
