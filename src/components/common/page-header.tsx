import Link from "next/link";
import { ChevronLeft } from "lucide-react";

interface PageHeaderProps {
    title: string;
    description?: string;
    /** Parent page, for pages that are not in the menu */
    back?: { href: string; label: string };
    children?: React.ReactNode;
}

export function PageHeader({ title, description, back, children }: PageHeaderProps) {
    return (
        <div className="mb-6 print:hidden">
            {back && (
                <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ChevronLeft className="size-4" /> {back.label}
                </Link>
            )}
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
                </div>
                {children && <div className="flex flex-wrap gap-2">{children}</div>}
            </div>
        </div>
    );
}
