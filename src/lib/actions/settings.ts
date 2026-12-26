"use server";

import dbConnect from "@/lib/db";
import GradeModel from "@/models/Grade";
import RemarkModel from "@/models/Remark";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { SUGGESTED_REMARKS } from "@/lib/remarks";

// --- GRADES ---

export async function getGrades() {
    try {
        await dbConnect();
        const grades = await GradeModel.find({}).sort({ minPercentage: -1 });
        return JSON.parse(JSON.stringify(grades));
    } catch (error) {
        console.error("Get grades error:", error);
        return [];
    }
}

export async function addGrade(formData: FormData) {
    try {
        await dbConnect();
        const name = formData.get("name");
        const min = Number(formData.get("minPercentage"));
        const max = Number(formData.get("maxPercentage"));
        const desc = formData.get("description");

        if (!name || isNaN(min) || isNaN(max)) return { error: "Invalid data" };

        await GradeModel.create({ name, minPercentage: min, maxPercentage: max, description: desc });
        revalidatePath("/dashboard/exams/settings");
        return { success: true };
    } catch (error) {
        return { error: "Failed to add grade" };
    }
}

export async function deleteGrade(id: string) {
    try {
        await dbConnect();
        await GradeModel.findByIdAndDelete(id);
        revalidatePath("/dashboard/exams/settings");
        return { success: true };
    } catch (error) {
        return { error: "Failed to delete grade" };
    }
}

// --- REMARKS ---

export async function getRemarksSafe() {
    try {
        await dbConnect();
        const remarks: any[] = await RemarkModel.find({}).sort({ createdAt: 1 }).lean();
        return remarks.map((r: any) => ({
            _id: r._id.toString(),
            text: String(r.text),
            type: String(r.type || "General"),
            autoFrom: typeof r.autoFrom === "number" ? r.autoFrom : null,
            autoAbsent: Boolean(r.autoAbsent),
        }));
    } catch (error) {
        console.error("Get remarks error:", error);
        return [];
    }
}

type RemarkResult = { success?: boolean; error?: string; added?: number };

async function isAdmin() {
    const session = await auth();
    return session?.user?.role === "admin";
}

const NOT_ADMIN: RemarkResult = { error: "Only administrators can change the comment bank" };

function readRemark(formData: FormData) {
    const text = String(formData.get("text") ?? "").trim();
    const type = String(formData.get("type") ?? "General");
    const use = String(formData.get("use") ?? "manual"); // manual | score | absent
    if (!text) return { error: "Type the comment first" };
    if (!["Subject", "ClassTeacher", "General"].includes(type)) return { error: "Choose where the comment is used" };

    let autoFrom: number | null = null;
    if (use === "score") {
        const raw = String(formData.get("autoFrom") ?? "").trim();
        autoFrom = Number(raw);
        if (raw === "" || isNaN(autoFrom) || autoFrom < 0 || autoFrom > 100) {
            return { error: "Enter a percentage from 0 to 100" };
        }
    }
    return { values: { text, type, autoFrom, autoAbsent: use === "absent" } };
}

/** Two rules for the same score would make the choice unpredictable, so refuse the second one. */
async function findClash(values: { type: string; autoFrom: number | null; autoAbsent: boolean }, ignoreId?: string) {
    if (values.autoFrom === null && !values.autoAbsent) return null;
    const query: any = { type: values.type };
    if (values.autoAbsent) query.autoAbsent = true;
    else query.autoFrom = values.autoFrom;
    const existing: any[] = await RemarkModel.find(query).lean();
    return existing.find((r) => r._id.toString() !== ignoreId) ?? null;
}

export async function saveRemark(formData: FormData): Promise<RemarkResult> {
    try {
        if (!(await isAdmin())) return NOT_ADMIN;
        const parsed = readRemark(formData);
        if (!parsed.values) return { error: parsed.error };

        await dbConnect();
        const id = String(formData.get("id") ?? "") || undefined;
        const clash = await findClash(parsed.values, id);
        if (clash) return { error: `"${clash.text}" is already used for that score` };

        if (id) await RemarkModel.findByIdAndUpdate(id, { $set: parsed.values });
        else await RemarkModel.create(parsed.values);

        revalidatePath("/dashboard/exams/settings");
        return { success: true };
    } catch (error) {
        console.error("Save remark error:", error);
        return { error: "The comment could not be saved. Try again." };
    }
}

/** Fills in the suggested list, only for the groups that have no automatic comments yet. */
export async function addSuggestedRemarks(): Promise<RemarkResult> {
    try {
        if (!(await isAdmin())) return NOT_ADMIN;
        await dbConnect();
        const existing: any[] = await RemarkModel.find({}).lean();
        const hasAuto = (type: string) =>
            existing.some((r) => r.type === type && (typeof r.autoFrom === "number" || r.autoAbsent));
        const toAdd = SUGGESTED_REMARKS.filter((r) => !hasAuto(r.type));
        if (toAdd.length === 0) return { error: "Both groups already have automatic comments" };
        await RemarkModel.insertMany(toAdd);
        revalidatePath("/dashboard/exams/settings");
        return { success: true, added: toAdd.length };
    } catch (error) {
        console.error("Suggested remarks error:", error);
        return { error: "The comments could not be added. Try again." };
    }
}

export async function deleteRemark(id: string): Promise<RemarkResult> {
    try {
        if (!(await isAdmin())) return NOT_ADMIN;
        await dbConnect();
        await RemarkModel.findByIdAndDelete(id);
        revalidatePath("/dashboard/exams/settings");
        return { success: true };
    } catch (error) {
        return { error: "Failed to delete remark" };
    }
}
