import { useEffect, useRef, useState } from "react";
import Button from "../../components/ui/Button";
import Icon from "../../components/Icon";
import { Modal } from "../../components/ui/Dialog";
import { formatZaPhone } from "../../lib/phone";
import { mmss, useCountdown } from "../auth/useCountdown";
import { membershipApi } from "./api";
import OtpBoxes from "./OtpBoxes";
import { ContactVerificationError, type CodeChannel } from "./types";

/** Codes can be sent again after this long, and three times at most. */
const RESEND_AFTER_MS = 3 * 60 * 1000;
const MAX_RESENDS = 3;

interface Props {
	email: string;
	/** E.164, for example +27825550147. */
	phone: string;
	/** Both codes were accepted, or the phone code alone when it came by SMS. */
	onVerified: () => void;
	/** Back to the owner details, to correct the email or number. */
	onBack: () => void;
}

const reason = (e: unknown, fallback: string) => (e instanceof ContactVerificationError ? e.message : fallback);

/**
 * Shown after the owner details of the public registration. Proves the owner can read the email and the phone they gave us.
 * The email code is always sent. The phone code is optional: the owner picks WhatsApp or SMS. A code sent by SMS can stand
 * in for the email code, so someone who cannot get the email is not stuck.
 */
export default function VerifyContactModal({ email, phone, onVerified, onBack }: Props) {
	const [emailCode, setEmailCode] = useState("");
	const [phoneCode, setPhoneCode] = useState("");
	const [emailError, setEmailError] = useState<string>();
	const [phoneError, setPhoneError] = useState<string>();
	const [generalError, setGeneralError] = useState<string>();
	const [emailUntil, setEmailUntil] = useState<number | null>(null);
	const [phoneUntil, setPhoneUntil] = useState<number | null>(null);
	const [emailResends, setEmailResends] = useState(0);
	const [phoneResends, setPhoneResends] = useState(0);
	const [channel, setChannel] = useState<CodeChannel | null>(null);
	const [sending, setSending] = useState<"email" | CodeChannel | null>(null);
	const [verifying, setVerifying] = useState(false);
	const emailLeft = useCountdown(emailUntil);
	const phoneLeft = useCountdown(phoneUntil);
	const sentFirst = useRef(false);

	async function sendEmail(first = false) {
		setSending("email");
		setEmailError(undefined);
		try {
			await membershipApi.sendEmailCode(email);
			setEmailUntil(Date.now() + RESEND_AFTER_MS);
			if (!first) setEmailResends((n) => n + 1);
		} catch (e) {
			setEmailError(reason(e, "We could not send the email code. Please try again."));
		} finally {
			setSending(null);
		}
	}

	async function sendPhone(via: CodeChannel, resend = false) {
		setSending(via);
		setPhoneError(undefined);
		try {
			await membershipApi.sendPhoneCode(phone, via);
			setChannel(via);
			setPhoneCode("");
			setPhoneUntil(Date.now() + RESEND_AFTER_MS);
			if (resend) setPhoneResends((n) => n + 1);
		} catch (e) {
			setPhoneError(reason(e, "We could not send the phone code. Please try again."));
		} finally {
			setSending(null);
		}
	}

	// The email code goes out as soon as the dialog opens. The ref stops a second send when the page runs effects twice in development.
	useEffect(() => {
		if (sentFirst.current) return;
		sentFirst.current = true;
		void sendEmail(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const smsOnly = channel === "sms";
	const phoneSent = channel !== null;
	const ready = smsOnly ? phoneCode.length === 6 : emailCode.length === 6 && (!phoneSent || phoneCode.length === 6);

	async function verify() {
		if (!ready || verifying) return;
		setVerifying(true);
		setEmailError(undefined);
		setPhoneError(undefined);
		setGeneralError(undefined);
		try {
			await membershipApi.verifyContact(
				smsOnly ? { phone, phoneCode } : { email, emailCode, ...(phoneSent ? { phone, phoneCode } : {}) },
			);
			onVerified();
		} catch (e) {
			const field = e instanceof ContactVerificationError ? e.field : "general";
			const msg = reason(e, "Verification failed. Please check your codes and try again.");
			if (field === "email") setEmailError(msg);
			else if (field === "phone") setPhoneError(msg);
			else setGeneralError(msg);
		} finally {
			setVerifying(false);
		}
	}

	const resendRow = (left: number, resends: number, send: () => void, busy: boolean) =>
		resends >= MAX_RESENDS ? (
			<p className="m-0 text-center text-[13px] text-ink-muted">No resends left. Go back and check your details, or contact support.</p>
		) : left > 0 ? (
			<p className="m-0 text-center text-[13px] text-ink-muted">
				Resend available in <span className="tabular-nums">{mmss(left)}</span>
			</p>
		) : (
			<div className="text-center">
				<Button variant="link" onClick={send} disabled={busy}>
					{busy ? "Sending…" : "Resend code"}
				</Button>
			</div>
		);

	return (
		<Modal
			title="Verify your contact details"
			onClose={onBack}
			footer={
				<div className="flex w-full flex-col gap-2">
					<Button onClick={verify} disabled={!ready || verifying} className="w-full">
						{verifying ? "Checking…" : "Verify and continue"}
					</Button>
					<Button variant="link" onClick={onBack}>
						← Back to edit details
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-5">
				<div className="flex flex-col items-center gap-2 text-center">
					<span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand">
						<Icon name="check" size={26} strokeWidth={2.4} />
					</span>
					<p className="m-0 text-[15px] text-ink-soft">We are sending codes to the contact details you gave us.</p>
				</div>

				<dl className="m-0 flex flex-col gap-1.5 rounded-xl bg-page px-4 py-3 text-[15px]">
					<div className="flex gap-2">
						<dt className="w-14 text-ink-muted">Email</dt>
						<dd className="m-0 min-w-0 flex-1 wrap-break-word font-semibold">{email}</dd>
					</div>
					<div className="flex gap-2">
						<dt className="w-14 text-ink-muted">Phone</dt>
						<dd className="m-0 font-semibold">{formatZaPhone(phone)}</dd>
					</div>
				</dl>

				{generalError && (
					<p role="alert" className="m-0 rounded-xl bg-bad-tint px-4 py-3 text-sm font-medium text-bad">
						{generalError}
					</p>
				)}

				{!smsOnly && (
					<section className="flex flex-col gap-2">
						<h3 className="m-0 text-[15px] font-bold">Email verification</h3>
						<OtpBoxes label="Email code" value={emailCode} onChange={(v) => (setEmailCode(v), setEmailError(undefined))} error={emailError} disabled={emailUntil === null && sending === "email"} />
						{emailUntil !== null && resendRow(emailLeft, emailResends, () => void sendEmail(), sending === "email")}
						{emailUntil === null && emailError && (
							<div className="text-center">
								<Button variant="link" onClick={() => void sendEmail(true)} disabled={sending === "email"}>
									Try sending again
								</Button>
							</div>
						)}
					</section>
				)}

				<section className="flex flex-col gap-2">
					<h3 className="m-0 text-[15px] font-bold">Phone verification</h3>
					{!phoneSent ? (
						<>
							<p className="m-0 text-center text-sm text-ink-soft">Choose how to get your phone code. It is optional when you use WhatsApp, and SMS on its own is enough.</p>
							<div className="flex justify-center gap-3">
								{(["whatsapp", "sms"] as const).map((c) => (
									<Button key={c} variant="secondary" onClick={() => void sendPhone(c)} disabled={sending !== null}>
										{sending === c ? "Sending…" : c === "whatsapp" ? "WhatsApp" : "SMS"}
									</Button>
								))}
							</div>
							{phoneError && (
								<p role="alert" className="m-0 text-center text-[13px] font-medium text-bad">
									{phoneError}
								</p>
							)}
						</>
					) : (
						<>
							<p className="m-0 text-center text-sm text-ink-soft">We sent a code by {channel === "sms" ? "SMS" : "WhatsApp"} to {formatZaPhone(phone)}.</p>
							<OtpBoxes label="Phone code" value={phoneCode} onChange={(v) => (setPhoneCode(v), setPhoneError(undefined))} error={phoneError} />
							{resendRow(phoneLeft, phoneResends, () => void sendPhone(channel!, true), sending === channel)}
							<div className="text-center">
								<Button
									variant="link"
									onClick={() => {
										setChannel(null);
										setPhoneCode("");
										setPhoneError(undefined);
										setPhoneUntil(null);
									}}
								>
									{smsOnly ? "Use email and WhatsApp instead" : "Choose another way"}
								</Button>
							</div>
						</>
					)}
				</section>

				<p className="m-0 text-center text-[13px] text-ink-muted">Did not get a code? Check your spam folder or try resending.</p>
			</div>
		</Modal>
	);
}
