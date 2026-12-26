"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateClassReportSafe, getExamsForClass } from "@/lib/actions/report";
import { ReportCard } from "@/components/reports/report-card";
import { BroadsheetView } from "@/components/reports/broadsheet-view";
import { Loader2, Printer, FileSpreadsheet, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/common/page-header";

export default function ReportsPage({ classes, schoolSettings}: { classes: any[], schoolSettings: any }) {
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedExam, setSelectedExam] = useState("");
    const [exams, setExams] = useState<any[]>([]);
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [viewMode, setViewMode] = useState("cards"); // 'cards' or 'sheet'

    async function handleClassChange(classId: string) {
        setSelectedClass(classId);
        setSelectedExam("");
        setReportData(null);
        // Fetch exams for this class
        const result = await getExamsForClass(classId);
        setExams(result);
    }

    async function handleGenerate() {
        if (!selectedClass || !selectedExam) return;
        setLoading(true);
        // Use the SAFE version
        const result = await generateClassReportSafe(selectedExam, selectedClass);
        setLoading(false);
        if (result.error) {
            toast.error(result.error);
        } else {
            setReportData(result);
        }
    }

    function handlePrint() {
        window.print();
    }

    // School Info from Props
    const schoolInfo = schoolSettings || {
        name: "Madrasa Wadi Rahma",
        address: "Falaj Haza' Al Ain",
        logo: "https://placehold.co/80x80?text=Logo"
    };

    // Find class info for report
    const selectedClassObject = classes.find(c => c._id === selectedClass);
    const className = selectedClassObject ? `${selectedClassObject.name} ${selectedClassObject.division}` : "";
    
    // Determine the class teacher and signature dynamically based on the class
    const classTeacherName = selectedClassObject?.classTeacher || "";
    
    // Robust Matching: Trim and ignore case
    const teacherSignatureObj = schoolSettings?.classTeacherSignatures?.find((t: any) => {
        if (!t.teacherName || !classTeacherName) return false;
        return t.teacherName.trim().toLowerCase() === classTeacherName.trim().toLowerCase();
    });
    
    const resolvedClassTeacherSignature = teacherSignatureObj?.signature || schoolSettings?.classTeacherSignature || "";

    const activeSchoolInfo = {
        ...schoolInfo,
        classTeacherName,
        classTeacherSignature: resolvedClassTeacherSignature,
        sadarMuallimName: schoolSettings?.sadarMuallimName || ""
    };

    return (
        <>
            <PageHeader title="Report cards" description="Choose a class and an exam to see report cards and the class marksheet." />
            <div className="mb-8 space-y-4 print:m-0 print:space-y-0">
                <div className="flex flex-wrap gap-4 items-end print:hidden">
                    <div className="space-y-1.5 w-full sm:w-56">
                        <label className="text-sm font-medium">Class</label>
                        <Select onValueChange={handleClassChange} value={selectedClass}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Choose a class" />
                            </SelectTrigger>
                            <SelectContent>
                                {classes.map((c: any) => (
                                    <SelectItem key={c._id} value={c._id}>{c.name} {c.division}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5 w-full sm:w-56">
                        <label className="text-sm font-medium">Exam</label>
                        <Select onValueChange={(id) => { setSelectedExam(id); setReportData(null); }} value={selectedExam} disabled={!selectedClass}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Choose an exam" />
                            </SelectTrigger>
                            <SelectContent>
                                {exams.map((e: any) => (
                                    <SelectItem key={e._id} value={e._id}>{e.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <Button onClick={handleGenerate} disabled={loading || !selectedExam}>
                        {loading && <Loader2 className="animate-spin" />}
                        Show reports
                    </Button>
                </div>

                {reportData && (
                    <Tabs defaultValue="cards" className="w-full" onValueChange={setViewMode}>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                            <TabsList>
                                <TabsTrigger value="cards" className="flex gap-2">
                                    <FileText className="h-4 w-4" /> Report cards
                                </TabsTrigger>
                                <TabsTrigger value="sheet" className="flex gap-2">
                                    <FileSpreadsheet className="h-4 w-4" /> Class marksheet
                                </TabsTrigger>
                            </TabsList>

                            {viewMode === "cards" && (
                                <Button variant="outline" onClick={handlePrint} size="sm">
                                    <Printer /> Print all
                                </Button>
                            )}
                        </div>

                        <TabsContent value="cards" className="print:m-0">
                            <div className="print-area overflow-x-auto print:overflow-visible">
                                {reportData.reportData.map((studentReport: any) => (
                                    <ReportCard
                                        key={studentReport.student._id}
                                        data={{
                                            ...studentReport,
                                            student: { ...studentReport.student, class: className },
                                            examName: reportData.examName,
                                            academicYear: reportData.academicYear,
                                            gradingTable: reportData.gradingTable
                                        }}
                                        schoolInfo={activeSchoolInfo}
                                    />
                                ))}
                            </div>
                        </TabsContent>

                        <TabsContent value="sheet">
                            <BroadsheetView
                                reportData={reportData.reportData}
                                examName={reportData.examName}
                                className={className}
                                schoolSettings={schoolSettings}
                            />
                        </TabsContent>
                    </Tabs>
                )}
            </div>
        </>
    );
}
