"use client";

import { useState } from "react";
import { Pencil, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface RemarkEditorProps {
    /** e.g. "Aisha, Fiqh" */
    label: string;
    auto: string;
    manual: string | null;
    options: string[];
    /** null switches back to the automatic comment */
    onChange: (manual: string | null) => void;
    emptyText?: string;
    className?: string;
}

/** Shows the comment that will be printed. Opens a small editor to replace it for one student. */
export function RemarkEditor({ label, auto, manual, options, onChange, emptyText = "Add comment", className }: RemarkEditorProps) {
    const [open, setOpen] = useState(false);
    const text = manual ?? auto;
    const close = (value: string | null) => {
        onChange(value);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                tabIndex={-1}
                aria-label={`Comment for ${label}: ${text || "none"}`}
                title={text || undefined}
                className={cn(
                    "flex min-h-7 w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                    text ? (manual !== null ? "text-foreground" : "text-muted-foreground") : "text-muted-foreground/80",
                    className
                )}
            >
                {manual !== null && <Pencil className="size-3 shrink-0 text-warning" aria-hidden="true" />}
                <span className="line-clamp-2 whitespace-normal">{text || (manual === "" ? "No comment" : emptyText)}</span>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="start">
                <p className="border-b px-4 py-3 text-sm font-medium">{label}</p>
                <div className="max-h-64 overflow-y-auto p-1.5">
                    <button
                        type="button"
                        onClick={() => close(null)}
                        className={cn("flex w-full items-start gap-2 rounded px-2.5 py-2 text-left text-sm hover:bg-accent", manual === null && "bg-accent")}
                    >
                        <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>
                            Automatic
                            <span className="block text-xs text-muted-foreground">{auto || "Nothing to show for this score yet"}</span>
                        </span>
                    </button>
                    {options.map((option) => (
                        <button
                            key={option}
                            type="button"
                            onClick={() => close(option)}
                            className={cn("block w-full rounded px-2.5 py-2 text-left text-sm hover:bg-accent", manual === option && "bg-accent font-medium")}
                        >
                            {option}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => close("")}
                        className={cn("block w-full rounded px-2.5 py-2 text-left text-sm text-muted-foreground hover:bg-accent", manual === "" && "bg-accent font-medium")}
                    >
                        No comment
                    </button>
                </div>
                <form
                    className="border-t p-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setOpen(false);
                    }}
                >
                    <Input
                        aria-label="Write a comment"
                        placeholder="Or write your own"
                        maxLength={160}
                        value={manual !== null && !options.includes(manual) ? manual : ""}
                        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
                    />
                </form>
            </PopoverContent>
        </Popover>
    );
}
