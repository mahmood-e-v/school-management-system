"use server";

import dbConnect from "@/lib/db";
import { byClass, byStudentName } from "@/lib/sort";
import StudentModel from "@/models/Student";
import ClassModel from "@/models/Class";
import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";
import { getActiveAcademicYear } from "./school";

export async function getStudents(classId?: string) {
    try {
        await dbConnect();
        const activeYear = await getActiveAcademicYear();
        
        let query: any = {};
        if (classId) {
            query.classId = classId;
        } else {
            const activeClasses = await ClassModel.find({ academicYear: activeYear }).select('_id');
            const classIds = activeClasses.map(c => c._id);
            query.classId = { $in: classIds };
        }

        const students = await StudentModel.find(query)
            .populate("classId", "name division")
            .lean();
        // Class by class, and A to Z by name inside each class
        students.sort((a: any, b: any) => byClass(a.classId ?? {}, b.classId ?? {}) || byStudentName(a, b));
        return JSON.parse(JSON.stringify(students));
    } catch (error) {
        console.error("Failed to fetch students:", error);
        return [];
    }
}

export async function uploadStudents(formData: FormData) {
    try {
        const file = formData.get("file") as File;
        if (!file) {
            return { error: "No file provided" };
        }

        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "buffer" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet);

        await dbConnect();

        const activeYear = await getActiveAcademicYear();

        // Cache classes for quick lookup: Key = "Name-Division" (e.g., "Grade 10-A")
        const classes = await ClassModel.find({ academicYear: activeYear });
        const classMap = new Map();
        console.log("Found classes in DB for active year:", classes.length);
        classes.forEach((bucket) => {
            const key = `${bucket.name}-${bucket.division}`.toUpperCase();
            console.log("DB Class Key:", key);
            classMap.set(key, bucket._id);
        });

        const studentsToInsert = [];
        const errors = [];

        console.log("Processing", data.length, "rows from Excel");

        const skipped = [];

        for (const [index, row] of data.entries()) {
            const rowIndex = index + 2; // Excel row number (1-based, +header)

            // Normalize keys: Lowercase and remove spaces
            const normalizedRow: any = {};
            const originalKeys = Object.keys(row as object);

            // fuzzy match helpers
            const findKey = (keywords: string[]) => {
                return originalKeys.find(k => {
                    const norm = k.toLowerCase().replace(/[^a-z0-9]/g, "");
                    return keywords.some(kw => norm.includes(kw));
                });
            };

            // Map columns continuously or just once? Ideally once but rows might vary? No, structured data.
            // But here we do it per row for safety.

            originalKeys.forEach(key => {
                const norm = key.toLowerCase().replace(/[^a-z0-9]/g, "");
                normalizedRow[norm] = (row as any)[key];
            });

            // Smart extraction
            // We look for specific patterns in the keys present

            // Name: "name", "studentname", "student" (but not "parentname")
            let NameKey = Object.keys(normalizedRow).find(k => (k === 'name' || k === 'studentname' || k === 'student') && !k.includes('parent'));
            // Fallback: Check if any key *contains* name but isn't parent
            if (!NameKey) NameKey = Object.keys(normalizedRow).find(k => k.includes('name') && !k.includes('parent') && !k.includes('class') && !k.includes('roll'));

            // RollNo
            let RollKey = Object.keys(normalizedRow).find(k => k.includes('roll') || k === 'id' || k === 'admissionno');

            // Class
            let ClassKey = Object.keys(normalizedRow).find(k => k.includes('class') || k.includes('grade') || k.includes('standard'));

            // Division
            let DivKey = Object.keys(normalizedRow).find(k => k.includes('division') || k.includes('section') || k.includes('batch'));

            // Extract values
            const Name = normalizedRow[NameKey || 'name'];
            const RollNo = normalizedRow[RollKey || 'rollno'];
            const Class = normalizedRow[ClassKey || 'class'];
            const Division = normalizedRow[DivKey || 'division'];

            // New fields mapping
            const ParentName = normalizedRow['parentname'];
            const Phone = normalizedRow['phone'] || normalizedRow['phonenumber'] || normalizedRow['parentphone'];
            const ParentID = normalizedRow['parentid'] || normalizedRow['parentcustomid'];
            const Location = normalizedRow['location'];
            const Transport = normalizedRow['transport'] || normalizedRow['transportmode'] || normalizedRow['buscar'];
            const BusNumber = normalizedRow['busnumber'];
            const StudentEmail = normalizedRow['studentemail'];
            const ParentEmail = normalizedRow['parentemail'];

            if (!Name || !RollNo || !Class || !Division) {
                errors.push(`Row ${rowIndex}: Missing required fields (Name, RollNo, Class, Division)`);
                continue;
            }

            const classKey = `${String(Class).trim()}-${String(Division).trim()}`.toUpperCase();
            const classId = classMap.get(classKey);

            if (!classId) {
                console.log(`Failed to match class: ${classKey}. Available:`, Array.from(classMap.keys()));
                errors.push(`Row ${rowIndex}: Class '${Class} ${Division}' not found (Expected format: 'Grade 10 A')`);
                continue;
            }

            const existingStudent = await StudentModel.findOne({ classId, rollNo: RollNo });

            if (existingStudent) {
                // Skip existing
                skipped.push(`${Name} (Roll ${RollNo})`);
                continue;
            }

            studentsToInsert.push({
                name: Name,
                rollNo: RollNo,
                classId,
                parentName: ParentName,
                parentPhone: Phone,
                parentCustomId: ParentID,
                location: Location,
                transportMode: Transport,
                busNumber: BusNumber,
                studentEmail: StudentEmail,
                parentEmail: ParentEmail,
            });
        }

        if (studentsToInsert.length > 0) {
            await StudentModel.insertMany(studentsToInsert);
        }

        revalidatePath("/dashboard/students");

        return {
            success: true,
            inserted: studentsToInsert.length,
            skipped: skipped,
            errors,
        };

    } catch (error) {
        console.error("Failed to upload students:", error);
        return { error: "Failed to process file" };
    }
}

export async function addStudent(formData: FormData) {
    try {
        await dbConnect();
        const name = formData.get("name") as string;
        const rollNo = formData.get("rollNo") as string;
        const classId = formData.get("classId") as string;

        if (!name || !rollNo || !classId) return { error: "Required fields missing" };

        const existing = await StudentModel.findOne({ classId, rollNo });
        if (existing) return { error: "Roll No already exists in this class" };

        const ignoreWarning = formData.get("ignoreWarning") === "true";
        if (!ignoreWarning) {
            // Check for Name OR Parent Name collision in same class may be useful, but let's stick to Name as primary warning.
            const existingName = await StudentModel.findOne({
                classId,
                name: { $regex: new RegExp(`^${name}$`, 'i') } // Case insensitive check
            });

            if (existingName) {
                // If the name exists, we return a WARNING.
                return {
                    warning: `Warning: Student "${existingName.name}" (Roll No: ${existingName.rollNo}) is already in this class.`,
                    isWarning: true
                };
            }
        }

        await StudentModel.create({
            name,
            rollNo,
            classId,
            parentName: formData.get("parentName"),
            parentPhone: formData.get("parentPhone"),
            parentCustomId: formData.get("parentCustomId"),
            location: formData.get("location"),
            transportMode: formData.get("transportMode"),
            busNumber: formData.get("busNumber"),
            studentEmail: formData.get("studentEmail"),
            parentEmail: formData.get("parentEmail"),
        });

        revalidatePath("/dashboard/classes");
        return { success: true };
    } catch (error) {
        console.error("Add student error:", error);
        return { error: "Failed to add student" };
    }
}

export async function updateStudent(formData: FormData) {
    try {
        await dbConnect();
        const id = formData.get("id") as string;
        if (!id) return { error: "ID required" };

        const updateData: any = {
            name: formData.get("name"),
            rollNo: formData.get("rollNo"),
            parentName: formData.get("parentName"),
            parentPhone: formData.get("parentPhone"),
            parentCustomId: formData.get("parentCustomId"),
            location: formData.get("location"),
            transportMode: formData.get("transportMode"),
            busNumber: formData.get("busNumber"),
            studentEmail: formData.get("studentEmail"),
            parentEmail: formData.get("parentEmail"),
        };

        const newClassId = formData.get("classId") as string;
        if (newClassId) {
            updateData.classId = newClassId;
        }

        // Validate Roll No collision in target class (excluding self)
        // We need existing or new classId to check scope. If classId is not in formData, we might miss check?
        // But dialog always sends classId if selected. If not sent, we assume no change? 
        // Dialog sends it if selectedClassId was set.
        if (updateData.rollNo && (newClassId || updateData.rollNo)) {
            // We need robust check. If classId not in formData, we'd need to fetch current student to know class.
            // But UI sends it. Let's assume if we update roll or class, we check.
            // If class not sent, we can't fully check unless we fetch current. 
            // Ideally we should always fetch current to be safe.
            const currentStudent = await StudentModel.findById(id);
            if (!currentStudent) return { error: "Student not found" };

            const targetClassId = newClassId || currentStudent.classId;
            const targetRollNo = updateData.rollNo || currentStudent.rollNo;

            const collision = await StudentModel.findOne({
                classId: targetClassId,
                rollNo: targetRollNo,
                _id: { $ne: id }
            });

            if (collision) {
                return { error: `Roll No ${targetRollNo} already exists in that class.` };
            }
        }

        await StudentModel.findByIdAndUpdate(id, updateData);
        revalidatePath("/dashboard/classes");
        revalidatePath("/dashboard/students"); // Also revalidate global list
        return { success: true };
    } catch (error) {
        console.error("Update student error:", error);
        return { error: "Failed to update student" };
    }
}

export async function deleteStudent(id: string) {
    try {
        await dbConnect();
        await StudentModel.findByIdAndDelete(id);
        revalidatePath("/dashboard/classes");
        return { success: true };
    } catch (error) {
        console.error("Delete student error:", error);
        return { error: "Failed to delete student" };
    }
}

export async function promoteStudents(studentIds: string[], destinationClassId: string) {
    try {
        await dbConnect();

        if (!studentIds || studentIds.length === 0 || !destinationClassId) {
            return { error: "Missing required fields" };
        }

        const destClass = await ClassModel.findById(destinationClassId);
        if (!destClass) {
            return { error: "Destination class not found" };
        }

        // Note: this might throw a duplicate key error if Roll No already exists in destination.
        // The frontend will catch the error from the server and display it via toast.
        const students = await StudentModel.find({ _id: { $in: studentIds } }).lean();
        
        const newStudents = students.map((s: any) => {
            const { _id, createdAt, updatedAt, __v, ...rest } = s;
            return {
                ...rest,
                classId: destinationClassId
            };
        });

        // insertMany will fail if Roll Number conflicts in destination class
        await StudentModel.insertMany(newStudents);

        revalidatePath("/dashboard/classes");
        revalidatePath("/dashboard/students");

        return { success: true };
    } catch (error: any) {
        console.error("Promote students error:", error);
        if (error.code === 11000) {
            return { error: "Roll Number collision in destination class. Please resolve Roll Numbers first." };
        }
        return { error: "Failed to promote students" };
    }
}

