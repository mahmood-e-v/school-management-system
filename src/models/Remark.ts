import mongoose from "mongoose";

const RemarkSchema = new mongoose.Schema(
    {
        text: {
            type: String,
            required: true, // e.g., "Excellent performance", "Needs improvement"
        },
        type: {
            type: String,
            enum: ["Subject", "ClassTeacher", "Principal", "General"],
            default: "General",
        },
        // Automatic use: when the score is at least this percentage...
        autoFrom: { type: Number, min: 0, max: 100, default: null },
        // ...or when the student was absent.
        autoAbsent: { type: Boolean, default: false },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

export default mongoose.models.Remark || mongoose.model("Remark", RemarkSchema);
