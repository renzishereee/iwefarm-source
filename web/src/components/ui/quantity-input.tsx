import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface QuantityFieldProps {
    value: number;
    onCommit: (qty: number) => void;
    min?: number;
    max?: number;
    disabled?: boolean;
    className?: string;
}

export function QuantityField({ value, onCommit, min = 1, max, disabled, className }: QuantityFieldProps) {
    const [draft, setDraft] = useState(String(value));

    useEffect(() => {
        setDraft(String(value));
    }, [value]);

    const clamp = (n: number) => {
        if (!Number.isFinite(n)) return min;
        let v = Math.floor(n);
        if (v < min) v = min;
        if (typeof max === "number" && max >= min && v > max) v = max;
        return v;
    };

    const commit = (raw: string) => {
        const next = clamp(parseInt(raw, 10));
        setDraft(String(next));
        if (next !== value) onCommit(next);
    };

    return (
        <Input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    commit((e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).blur();
                }
            }}
            disabled={disabled}
            className={cn("w-16 text-center", className)}
        />
    );
}

export default QuantityField;
