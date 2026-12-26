import LoginForm from "@/components/auth/login-form";
import { SchoolLogo } from "@/components/common/school-logo";
import { StarPattern } from "@/components/common/star-mark";
import { getSchoolSettings } from "@/lib/actions/school";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
    const school = await getSchoolSettings();

    return (
        <main className="grid min-h-screen grid-rows-[auto_1fr] md:grid-cols-[2fr_3fr] md:grid-rows-1">
            <div className="relative flex items-center gap-4 overflow-hidden bg-sidebar px-6 py-6 md:flex-col md:items-start md:justify-end md:p-10">
                <StarPattern className="text-white/[0.08]" />
                <SchoolLogo logo={school.logo} className="relative size-11 text-sidebar-primary md:size-16" />
                <p className="relative text-lg leading-snug font-medium text-white md:text-3xl">{school.name}</p>
            </div>
            <div className="flex justify-center bg-card px-6 py-12 md:items-center">
                <div className="w-full max-w-sm">
                    <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
                    <p className="mt-1.5 mb-8 text-muted-foreground">Use the email and password from your school office.</p>
                    <LoginForm />
                </div>
            </div>
        </main>
    );
}
