"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setSelectedAcademicYear } from "@/lib/actions/school";

interface Props {
    activeYear: string;
    availableYears: string[];
}

export function AcademicYearSelectorClient({ activeYear, availableYears }: Props) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const handleChange = (targetYear: string) => {
        startTransition(async () => {
            await setSelectedAcademicYear(targetYear);
            router.refresh(); // Refresh the page so server components reload with new cookie
        });
    };

    return (
        <Select value={activeYear} onValueChange={handleChange} disabled={isPending}>
            <SelectTrigger aria-label="Academic year" className="gap-2 font-medium">
                <CalendarDays className="size-4" />
                <SelectValue placeholder="Academic year" />
            </SelectTrigger>
            <SelectContent align="end" position="popper">
                {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                        {year}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
