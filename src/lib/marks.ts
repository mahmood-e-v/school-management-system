/** What a teacher can type for "absent", on screen or in Excel. */
export function isAbsentText(value: unknown): boolean {
    return /^(a|ab|abs|absent)$/i.test(String(value ?? "").trim());
}

export type MarkValue = number | "AB" | null;

export interface SubjectChange {
    value: MarkValue;
    remark: string;
    remarkManual: boolean;
}

export interface StudentChange {
    subjects?: Record<string, SubjectChange>;
    classRemark?: { text: string; manual: boolean };
}

/** Only what the teacher changed, keyed by student id. */
export type MarksChanges = Record<string, StudentChange>;
