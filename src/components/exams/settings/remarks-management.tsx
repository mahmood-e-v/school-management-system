"use client";

import { useState } from "react";
import { Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addSuggestedRemarks, deleteRemark, saveRemark } from "@/lib/actions/settings";

interface Remark {
    _id: string;
    text: string;
    type: string;
    autoFrom: number | null;
    autoAbsent: boolean;
}

const GROUPS = [
    { type: "Subject", title: "Subject comments", help: "Chosen from the mark in each subject." },
    { type: "ClassTeacher", title: "Class teacher comments", help: "Chosen from the overall percentage, once all marks are entered." },
    { type: "General", title: "General comments", help: "Can be used for both subjects and the class teacher." },
];

const isAuto = (r: Remark) => r.autoFrom !== null || r.autoAbsent;

/** Highest score first, then absent, then comments that are only picked by hand. */
const order = (r: Remark) => (r.autoFrom !== null ? 100 - r.autoFrom : r.autoAbsent ? 200 : 300);

export function RemarksManagement({ initialRemarks }: { initialRemarks: Remark[] }) {
    const [editing, setEditing] = useState<Partial<Remark> | null>(null);
    const [use, setUse] = useState("score");
    const [loading, setLoading] = useState(false);

    const canSuggest = ["Subject", "ClassTeacher"].some((t) => !initialRemarks.some((r) => r.type === t && isAuto(r)));

    function openEditor(remark: Partial<Remark>) {
        setUse(remark.autoAbsent ? "absent" : remark._id && remark.autoFrom === null ? "manual" : "score");
        setEditing(remark);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        const res = await saveRemark(new FormData(e.currentTarget));
        setLoading(false);
        if (res.error) return toast.error(res.error);
        toast.success("Comment saved");
        setEditing(null);
    }

    async function handleDelete(remark: Remark) {
        if (!confirm(`Delete "${remark.text}"?`)) return;
        const res = await deleteRemark(remark._id);
        if (res.error) toast.error(res.error);
        else toast.success("Comment deleted");
    }

    async function handleSuggested() {
        setLoading(true);
        const res = await addSuggestedRemarks();
        setLoading(false);
        if (res.error) toast.error(res.error);
        else toast.success("Suggested comments added. Edit any of them to match your school.");
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <p className="max-w-prose text-sm text-muted-foreground">
                    Give a comment a starting score and it is written for the student automatically, in mark entry and on report cards.
                    A teacher can still change the comment for one student.
                </p>
                <div className="flex flex-wrap gap-2">
                    {canSuggest && (
                        <Button variant="outline" onClick={handleSuggested} disabled={loading}>
                            <Sparkles /> Add suggested list
                        </Button>
                    )}
                    <Button onClick={() => openEditor({ type: "Subject" })}><Plus /> Add comment</Button>
                </div>
            </div>

            {GROUPS.map((group) => {
                const list = initialRemarks.filter((r) => r.type === group.type).sort((a, b) => order(a) - order(b));
                if (group.type === "General" && list.length === 0) return null;
                const scored = list.filter((r) => r.autoFrom !== null);
                const lowest = scored.at(-1)?.autoFrom;
                return (
                    <section key={group.type} className="rounded-lg border bg-card">
                        <div className="border-b px-5 py-3.5">
                            <h2 className="font-medium">{group.title}</h2>
                            <p className="text-sm text-muted-foreground">{group.help}</p>
                        </div>
                        {list.length === 0 ? (
                            <p className="px-5 py-6 text-sm text-muted-foreground">No comments yet. Add your own, or start from the suggested list.</p>
                        ) : (
                            <ul className="divide-y">
                                {list.map((r) => {
                                    const above = scored[scored.indexOf(r) - 1]?.autoFrom;
                                    return (
                                        <li key={r._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm sm:flex-nowrap">
                                            <span className={`w-full shrink-0 sm:w-40 ${isAuto(r) ? "font-medium text-primary" : "text-muted-foreground"}`}>
                                                {r.autoAbsent
                                                    ? "Absent"
                                                    : r.autoFrom === null
                                                        ? "Picked by hand"
                                                        : above == null
                                                            ? `${r.autoFrom}% and above`
                                                            : `${r.autoFrom}% to below ${above}%`}
                                            </span>
                                            <span className="min-w-0 flex-1">{r.text}</span>
                                            <Button variant="ghost" size="icon" aria-label={`Edit "${r.text}"`} onClick={() => openEditor(r)}><Pencil /></Button>
                                            <Button variant="ghost" size="icon" aria-label={`Delete "${r.text}"`} className="-ml-3 text-destructive hover:text-destructive" onClick={() => handleDelete(r)}><Trash2 /></Button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {typeof lowest === "number" && lowest > 0 && (
                            <p className="border-t bg-warning-soft px-5 py-2.5 text-sm text-warning">
                                Scores below {lowest}% get no comment from this list. Add one that starts at 0% to cover them.
                            </p>
                        )}
                    </section>
                );
            })}

            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editing?._id ? "Edit comment" : "Add comment"}</DialogTitle>
                        <DialogDescription>Choose where the comment is used and when it appears.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <input type="hidden" name="id" value={editing?._id ?? ""} />
                        <div className="space-y-1.5">
                            <Label htmlFor="remark-text">Comment</Label>
                            <Input id="remark-text" name="text" defaultValue={editing?.text} maxLength={160} placeholder="Excellent work, keep it up." required />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="remark-type">Used for</Label>
                            <Select name="type" defaultValue={editing?.type ?? "Subject"}>
                                <SelectTrigger id="remark-type" className="w-full"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Subject">Subjects</SelectItem>
                                    <SelectItem value="ClassTeacher">Class teacher</SelectItem>
                                    <SelectItem value="General">Both</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="remark-use">When</Label>
                                <Select name="use" value={use} onValueChange={setUse}>
                                    <SelectTrigger id="remark-use" className="w-full"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="score">Automatically, from a score</SelectItem>
                                        <SelectItem value="absent">Automatically, when absent</SelectItem>
                                        <SelectItem value="manual">Only when picked by hand</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {use === "score" && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="remark-from">From (%)</Label>
                                    <Input id="remark-from" name="autoFrom" type="number" min={0} max={100} step="any" defaultValue={editing?.autoFrom ?? ""} required className="w-24" />
                                </div>
                            )}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                            <Button type="submit" disabled={loading}>Save comment</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
