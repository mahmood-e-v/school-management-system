import { cn } from "@/lib/utils";

/** Eight-pointed star (khatam): the app's mark. */
export function StarMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("shrink-0", className)}>
            <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
                <rect x="9" y="9" width="22" height="22" />
                <rect x="9" y="9" width="22" height="22" transform="rotate(45 20 20)" />
            </g>
            <circle cx="20" cy="20" r="3.4" fill="currentColor" />
        </svg>
    );
}

/** Star-and-cross tiling, for the sign-in and welcome pages. */
export function StarPattern({ className }: { className?: string }) {
    // Star vertices: outer radius 40 on an 80-unit tile, so neighbouring stars touch at their points.
    const points = Array.from({ length: 16 }, (_, i) => {
        const r = i % 2 === 0 ? 40 : 40 * 0.7654;
        const angle = (i * Math.PI) / 8;
        return `${(40 + r * Math.cos(angle)).toFixed(2)},${(40 + r * Math.sin(angle)).toFixed(2)}`;
    }).join(" ");
    return (
        <svg aria-hidden="true" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}>
            <defs>
                <pattern id="khatam" width="80" height="80" patternUnits="userSpaceOnUse">
                    <polygon points={points} fill="none" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="26" y="26" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="0.9" />
                    <rect x="26" y="26" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="0.9" transform="rotate(45 40 40)" />
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#khatam)" />
        </svg>
    );
}
