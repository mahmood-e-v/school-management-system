import { StarMark } from "@/components/common/star-mark";
import { cn } from "@/lib/utils";

/** The logo from School settings. Shows the star mark until a real one is uploaded. */
export function SchoolLogo({ logo, className }: { logo?: string; className?: string }) {
    if (!logo || logo.includes("placehold.co")) return <StarMark className={className} />;
    return (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={logo} alt="" className={cn("shrink-0 rounded bg-white object-contain p-0.5", className)} />
    );
}
