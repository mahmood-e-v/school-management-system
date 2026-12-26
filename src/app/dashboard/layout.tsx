import { Fragment } from "react";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { AppShell } from "@/components/layout/app-shell";
import { AcademicYearBadge } from "@/components/ui/academic-year-badge";
import { getActiveAcademicYear, getSchoolSettings } from "@/lib/actions/school";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const [settings, activeYear] = await Promise.all([getSchoolSettings(), getActiveAcademicYear()]);

    async function signOutAction() {
        "use server";
        await signOut({ redirectTo: "/login" });
    }

    return (
        <AppShell
            school={{ name: settings.name, logo: settings.logo }}
            user={{
                name: session.user.name || "Signed in",
                email: session.user.email || "",
                role: session.user.role || "teacher",
            }}
            yearSelector={<AcademicYearBadge />}
            signOutAction={signOutAction}
        >
            {/* Changing the year starts each page fresh, so nothing from the old year stays on screen */}
            <Fragment key={activeYear}>{children}</Fragment>
        </AppShell>
    );
}
