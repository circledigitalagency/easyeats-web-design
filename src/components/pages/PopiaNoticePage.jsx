/**
 * POPIA compliance notice page (BR-P-165 / FR-668, FR-669).
 *
 * Public page presenting the approved POPIA notice content and its version /
 * effective-date identifier (FR-669), reachable via "POPIA compliance"
 * (FR-668). It also provides the Information Officer contact and the rights
 * route (access, correction, objection, deletion) referenced by FR-748.
 *
 * IMPORTANT: the legal wording, versions, retention periods and the real
 * Information Officer contact are pending Compliance/Information Officer
 * approval (OI-04 / FR-752). The content below is a structured DRAFT and must
 * not be treated as the approved production notice. Compliance must supply and
 * sign off the final text before release.
 */
import PublicPageShell from "../common/PublicPageShell";

// Version metadata is a placeholder pending Compliance sign-off (OI-04).
const NOTICE_VERSION = "Draft 0.1";
const EFFECTIVE_DATE = "Pending approval";

const SECTIONS = [
  {
    heading: "Purpose of this notice",
    body: "This notice explains how EasyEats collects, uses and protects personal information in line with the Protection of Personal Information Act (POPIA). It is a draft for review and does not yet constitute the approved production notice.",
  },
  {
    heading: "Information we collect",
    body: "When you submit a support enquiry or register as a restaurant partner, we may collect your name, contact details, business information and any documents you choose to provide. Where applicable, we also record limited security data (such as IP address) and temporary draft content to protect the service.",
  },
  {
    heading: "How we use your information",
    body: "We use your information to respond to your enquiries, assess and manage restaurant-partner registrations, operate and secure the platform, and meet our legal obligations.",
  },
  {
    heading: "Your privacy rights",
    body: "Subject to POPIA, you have the right to request access to your personal information, request correction of inaccurate information, object to certain processing, and request deletion. To exercise these rights, contact our Information Officer using the details below.",
  },
  {
    heading: "Retention",
    body: "We retain personal information only for as long as necessary for the purposes described in this notice or as required by law. Specific retention periods are being finalised and will be published once approved.",
  },
];

const PopiaNoticePage = () => {
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-[860px] px-4 py-12 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[2.2px] text-[#3b82f6]">
          POPIA compliance
        </p>
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight text-[#0b1730]">
          Privacy notice
        </h1>

        {/* FR-669: version / effective-date identifier. */}
        <p className="mt-2 text-[13px] text-[#5A6B82]">
          Version {NOTICE_VERSION} · Effective {EFFECTIVE_DATE}
        </p>

        <div
          className="mt-5 rounded-[12px] border border-[#E6D8A8] bg-[#FBF6E3] px-4 py-3 text-[13px] leading-6 text-[#6B5A16]"
          role="note"
        >
          This privacy notice is a draft pending approval by the Information
          Officer and Compliance. The final wording, versions and contact
          details will be published before release.
        </div>

        <div className="mt-8 space-y-7">
          {SECTIONS.map((section) => (
            <div key={section.heading}>
              <h2 className="text-[18px] font-bold text-[#0b1730]">
                {section.heading}
              </h2>
              <p className="mt-2 text-[14.5px] leading-7 text-[#475569]">
                {section.body}
              </p>
            </div>
          ))}

          {/* FR-748: Information Officer contact and rights-request route. */}
          <div>
            <h2 className="text-[18px] font-bold text-[#0b1730]">
              Contact our Information Officer
            </h2>
            <p className="mt-2 text-[14.5px] leading-7 text-[#475569]">
              To make a privacy request — including access, correction,
              objection or deletion — contact the EasyEats Information Officer.
              You can also start a privacy request from the{" "}
              support form by choosing the "Privacy request" topic. The approved
              Information Officer contact details will be published here once
              confirmed by Compliance.
            </p>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
};

export default PopiaNoticePage;
