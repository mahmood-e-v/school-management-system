import Link from "next/link";
import { SchoolLogo } from "@/components/common/school-logo";
import { StarPattern } from "@/components/common/star-mark";
import { Button } from "@/components/ui/button";
import { getSchoolSettings } from "@/lib/actions/school";

export const dynamic = "force-dynamic";

export default async function Home() {
    const school = await getSchoolSettings();

    return (
        <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-sidebar px-6 py-8 text-sidebar-foreground sm:px-12 sm:py-12">
            <StarPattern className="text-white/[0.07]" />
            <div className="relative flex items-center gap-4">
                <SchoolLogo logo={school.logo} className="size-14 text-sidebar-primary" />
            </div>
            <div className="relative max-w-3xl py-16">
                <h1 className="text-4xl leading-tight font-medium text-balance text-white sm:text-6xl sm:leading-[1.1]">{school.name}</h1>
                <p className="mt-5 max-w-lg text-lg leading-relaxed">
                    Attendance, exam marks and report cards for our teachers and office staff.
                </p>
                <Button asChild size="lg" className="mt-9 h-12 bg-sidebar-primary px-7 text-base text-sidebar-primary-foreground hover:bg-white focus-visible:ring-white/60">
                    <Link href="/login">Staff sign in</Link>
                </Button>
            </div>
            <address className="relative flex flex-wrap gap-x-8 gap-y-1 text-sm not-italic">
                <span>{school.address}</span>
                {school.phone && <a href={`tel:${school.phone}`} className="hover:text-white">{school.phone}</a>}
                {school.email && <a href={`mailto:${school.email}`} className="hover:text-white">{school.email}</a>}
            </address>
        </main>
    );
}
