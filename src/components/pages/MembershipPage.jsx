/**
 * Membership guidance page (BR-P-164 / FR-662, FR-663, FR-664, FR-665).
 *
 * Public page explaining the approved onboarding process before offering
 * registration. Served at /membership and reached via "Become a member"
 * (FR-662). It presents the onboarding steps in the registration-baseline
 * sequence and identifies conditional documents — including a Halal certificate
 * when Halal is selected (FR-663) — then offers a Register button at the bottom
 * that opens the same existing registration form (FR-664, FR-665).
 *
 * The step/document list mirrors the current registration baseline. Any change
 * to that baseline is governed by the change-control process (FR-763); this page
 * must be updated through that process rather than edited ad hoc.
 */
import { useNavigate } from "react-router-dom";
import PublicPageShell from "../common/PublicPageShell";

const ONBOARDING_STEPS = [
  {
    title: "1. Owner details",
    body: "Tell us about the restaurant owner(s). You can add up to five owners, each with their name, contact email and phone number.",
  },
  {
    title: "2. Restaurant details",
    body: "Capture your restaurant name, address, food type and food-compliance category. If your restaurant is Halal, you will be asked to provide a Halal certificate (see required documents below).",
  },
  {
    title: "3. Company and banking details",
    body: "Provide your company registration details and the banking information used for payouts.",
  },
  {
    title: "4. Supporting documents",
    body: "Upload the required documents so we can verify your business. Conditional documents appear only when they apply to your restaurant.",
  },
];

const REQUIRED_DOCUMENTS = [
  { label: "Food compliance certificate", conditional: false },
  {
    label: "Halal certificate",
    conditional: true,
    note: "Required only when Halal is selected as the food-compliance category.",
  },
  { label: "Tax certificate", conditional: false },
  { label: "CIPC company registration certificate", conditional: false },
  { label: "Proof of banking", conditional: false },
  {
    label: "Alcohol / liquor licence",
    conditional: true,
    note: "Required only when the restaurant serves alcohol.",
  },
];

const MembershipPage = () => {
  const navigate = useNavigate();

  // FR-665: opens the same existing registration form on the landing page.
  const handleRegister = () => {
    navigate("/?action=register");
  };

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-[860px] px-4 py-12 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[2.2px] text-[#3b82f6]">
          Become a member
        </p>
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight text-[#0b1730]">
          How to join EasyEats
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-[#475569]">
          Joining EasyEats takes a few guided steps. Review what you will need
          below, then start your registration when you are ready.
        </p>

        {/* FR-663: approved onboarding steps in the registration-baseline order. */}
        <ol className="mt-8 space-y-5">
          {ONBOARDING_STEPS.map((step) => (
            <li
              key={step.title}
              className="rounded-[14px] border border-[#D9E2EE] bg-white px-5 py-4 shadow-sm"
            >
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                {step.title}
              </h2>
              <p className="mt-2 text-[13.5px] leading-6 text-[#475569]">
                {step.body}
              </p>
            </li>
          ))}
        </ol>

        {/* FR-663: conditional documents clearly identified. */}
        <h2 className="mt-10 text-[20px] font-bold text-[#0b1730]">
          Documents you will need
        </h2>
        <ul className="mt-4 space-y-3">
          {REQUIRED_DOCUMENTS.map((doc) => (
            <li
              key={doc.label}
              className="flex flex-col gap-1 rounded-[12px] border border-[#D9E2EE] bg-white px-4 py-3"
            >
              <span className="text-[14px] font-semibold text-[#0f172a]">
                {doc.label}
                {doc.conditional && (
                  <span className="ml-2 rounded-full bg-[#F0F7FF] px-2 py-0.5 text-[11px] font-medium text-[#2563eb]">
                    Conditional
                  </span>
                )}
              </span>
              {doc.note && (
                <span className="text-[12.5px] leading-5 text-[#5A6B82]">
                  {doc.note}
                </span>
              )}
            </li>
          ))}
        </ul>

        {/* FR-664: Register button after the onboarding guidance. */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={handleRegister}
            className="inline-flex h-[44px] min-w-[160px] items-center justify-center rounded-[12px] bg-[#3b82f6] px-8 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#2563eb]"
          >
            Register
          </button>
        </div>
      </section>
    </PublicPageShell>
  );
};

export default MembershipPage;
