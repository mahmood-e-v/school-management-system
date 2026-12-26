"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
    CalendarCheck,
    FileText,
    GraduationCap,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquareText,
    PencilLine,
    School,
    Settings,
    Users,
    X,
} from "lucide-react";
import { SchoolLogo } from "@/components/common/school-logo";
import { cn } from "@/lib/utils";

interface AppShellProps {
    school: { name: string; logo?: string };
    user: { name: string; email: string; role: string };
    yearSelector: React.ReactNode;
    signOutAction: () => Promise<void>;
    children: React.ReactNode;
}

const DAILY = [
    { href: "/dashboard", label: "Today", icon: LayoutDashboard },
    { href: "/dashboard/attendance", label: "Attendance", icon: CalendarCheck },
    { href: "/dashboard/exams", label: "Exams and marks", icon: PencilLine },
    { href: "/dashboard/reports/report-cards", label: "Report cards", icon: FileText },
    { href: "/dashboard/students", label: "Students", icon: Users },
    { href: "/dashboard/classes", label: "Classes", icon: School },
];

const ADMIN = [
    { href: "/dashboard/teachers", label: "Teachers", icon: GraduationCap },
    { href: "/dashboard/exams/settings", label: "Grades and comments", icon: MessageSquareText },
    { href: "/dashboard/settings", label: "School settings", icon: Settings },
];

type Item = (typeof DAILY)[number];

function isActive(pathname: string, href: string, all: Item[]) {
    const matches = (h: string) => pathname === h || (h !== "/dashboard" && pathname.startsWith(`${h}/`));
    // The longest match wins, so "Grades and comments" does not also light up "Exams and marks"
    return matches(href) && !all.some((i) => i.href.length > href.length && matches(i.href));
}

export function AppShell({ school, user, yearSelector, signOutAction, children }: AppShellProps) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const admin = user.role === "admin";
    const items = admin ? [...DAILY, ...ADMIN] : DAILY;

    const link = (item: Item) => {
        const active = isActive(pathname, item.href, items);
        return (
            <li key={item.href}>
                <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                        "flex h-11 items-center gap-3 rounded-md px-3 text-[15px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring lg:h-10 lg:text-sm",
                        active
                            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground [&_svg]:text-sidebar-primary"
                            : "hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                    )}
                >
                    <item.icon className="size-[18px] shrink-0" /> {item.label}
                </Link>
            </li>
        );
    };

    const menu = (
        <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
            <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 px-5 py-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring">
                <SchoolLogo logo={school.logo} className="size-9 text-sidebar-primary" />
                <span className="text-[15px] leading-snug font-medium text-white">{school.name}</span>
            </Link>
            <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
                <ul className="space-y-0.5">{DAILY.map(link)}</ul>
                {admin && (
                    <>
                        <p className="mt-6 mb-1.5 px-3 text-[13px] text-sidebar-foreground/70">Administration</p>
                        <ul className="space-y-0.5">{ADMIN.map(link)}</ul>
                    </>
                )}
            </nav>
            <div className="flex items-center gap-2 border-t border-white/10 px-5 py-4">
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{user.name}</p>
                    <p className="truncate text-xs text-sidebar-foreground/80">{user.email}</p>
                </div>
                <form action={signOutAction}>
                    <button type="submit" title="Sign out" aria-label="Sign out" className="grid size-10 place-items-center rounded-md outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring">
                        <LogOut className="size-[18px]" />
                    </button>
                </form>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen lg:pl-60 print:min-h-0 print:pl-0">
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block print:hidden">{menu}</aside>

            <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:px-8 print:hidden">
                <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
                    <DialogPrimitive.Trigger className="-ml-2 grid size-11 place-items-center rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring lg:hidden" aria-label="Open menu">
                        <Menu className="size-5" />
                    </DialogPrimitive.Trigger>
                    <DialogPrimitive.Portal>
                        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/45 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
                        <DialogPrimitive.Content
                            aria-describedby={undefined}
                            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] outline-none duration-200 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left"
                        >
                            <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
                            {menu}
                            <DialogPrimitive.Close aria-label="Close menu" className="absolute top-4 -right-12 grid size-10 place-items-center rounded-md bg-card text-foreground">
                                <X className="size-5" />
                            </DialogPrimitive.Close>
                        </DialogPrimitive.Content>
                    </DialogPrimitive.Portal>
                </DialogPrimitive.Root>
                <span className="min-w-0 flex-1 truncate text-sm font-medium lg:invisible">{school.name}</span>
                {yearSelector}
            </header>

            <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 print:m-0 print:max-w-none print:p-0">{children}</main>
        </div>
    );
}
