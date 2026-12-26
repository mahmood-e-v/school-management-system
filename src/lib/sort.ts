// Shared ordering rules, so every list in the app shows students and classes the same way.

const compareText = (a: unknown, b: unknown) =>
    String(a ?? "").trim().replace(/\s+/g, " ").localeCompare(
        String(b ?? "").trim().replace(/\s+/g, " "),
        "en",
        { sensitivity: "base", numeric: true }
    );

type StudentLike = { name?: unknown; rollNo?: unknown };
type ClassLike = { name?: unknown; division?: unknown };

/** A to Z by student name. Two students with the same name fall back to roll number. */
export function byStudentName(a: StudentLike, b: StudentLike): number {
    return compareText(a.name, b.name) || compareText(a.rollNo, b.rollNo);
}

/** Class 2 before Class 10, then by division. */
export function byClass(a: ClassLike, b: ClassLike): number {
    return compareText(a.name, b.name) || compareText(a.division, b.division);
}
