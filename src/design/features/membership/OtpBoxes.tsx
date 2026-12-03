import { useRef } from "react";

interface Props {
	label: string;
	value: string;
	onChange: (v: string) => void;
	error?: string;
	disabled?: boolean;
	length?: number;
}

/** Six single-digit boxes that behave as one code field: typing moves on, backspace goes back, a pasted code fills them all. */
export default function OtpBoxes({ label, value, onChange, error, disabled, length = 6 }: Props) {
	const refs = useRef<(HTMLInputElement | null)[]>([]);
	const digits = Array.from({ length }, (_, i) => value[i] ?? "");

	const set = (next: string) => onChange(next.replace(/\D/g, "").slice(0, length));
	const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

	return (
		<div role="group" aria-label={label} className="flex flex-col items-center gap-2">
			<div className="flex gap-2">
				{digits.map((d, i) => (
					<input
						key={i}
						ref={(el) => {
							refs.current[i] = el;
						}}
						value={d}
						disabled={disabled}
						inputMode="numeric"
						autoComplete={i === 0 ? "one-time-code" : "off"}
						maxLength={1}
						aria-label={`${label}, digit ${i + 1} of ${length}`}
						aria-invalid={!!error}
						onFocus={(e) => e.currentTarget.select()}
						onChange={(e) => {
							const c = e.target.value.replace(/\D/g, "").slice(-1);
							if (!c) return;
							set(value.slice(0, i) + c + value.slice(i + 1));
							focus(i + 1);
						}}
						onKeyDown={(e) => {
							if (e.key === "Backspace") {
								e.preventDefault();
								set(value.slice(0, d ? i : Math.max(0, i - 1)) + value.slice(d ? i + 1 : i));
								focus(d ? i : i - 1);
							} else if (e.key === "ArrowLeft") focus(i - 1);
							else if (e.key === "ArrowRight") focus(i + 1);
						}}
						onPaste={(e) => {
							e.preventDefault();
							const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
							set(pasted);
							focus(pasted.length);
						}}
						className={`h-12 w-11 rounded-xl border-2 bg-white text-center text-xl font-bold tabular-nums text-ink outline-none focus:border-brand ${error ? "border-bad" : d ? "border-line-strong" : "border-line"} disabled:bg-page`}
					/>
				))}
			</div>
			{error && (
				<p role="alert" className="m-0 text-center text-[13px] font-medium text-bad">
					{error}
				</p>
			)}
		</div>
	);
}
