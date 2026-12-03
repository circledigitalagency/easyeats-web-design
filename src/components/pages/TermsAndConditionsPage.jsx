/**
 * Dedicated Terms and Conditions page (FR-596).
 *
 * Feature: terms-and-conditions-page
 *
 * Served at /terms-and-conditions and opened in a new tab from the Registration
 * flow and the Add Franchise wizard so the user can read the terms without
 * losing wizard/form state.
 *
 * The page is dynamic: it fetches the current published version via
 * useCurrentTerms() and renders its metadata + content. It supports Print
 * (window.print()) and Download PDF (html2canvas + jspdf), and renders an
 * EasyEats-branded load-failure panel (MSG-FRN-011) with Retry + support
 * contact when the version cannot be loaded (Req 2, 3, 4).
 */
import { useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { toast } from "sonner";
import { useCurrentTerms } from "../../hooks/useCurrentTerms";
import { buildTermsExportModel, MSG_FRN_011 } from "../../lib/terms";
import PublicPageShell from "../common/PublicPageShell";

const SUPPORT_EMAIL = "support@easyeats.co.za";

const TermsAndConditionsPage = () => {
  const { version, status, reload } = useCurrentTerms();
  const contentRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  // Single source of truth for display, print, and PDF export (Req 3.4).
  const model = useMemo(() => buildTermsExportModel(version), [version]);

  const sanitizedContent = useMemo(
    () => (model.content ? DOMPurify.sanitize(model.content) : ""),
    [model.content]
  );

  const handlePrint = () => {
    window.print();
  };

  // Converts the sanitized HTML content into plain, paragraph-separated text
  // for the PDF. Rendered text is used (not a canvas screenshot) so the export
  // does not depend on html2canvas parsing the page's CSS — Tailwind v4 emits
  // oklch() colors that html2canvas cannot parse, which previously made the
  // whole export fail.
  const htmlToPlainText = (html) => {
    const doc = new DOMParser().parseFromString(html || "", "text/html");
    // Insert line breaks for block-level elements so structure survives.
    doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    doc
      .querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6, tr")
      .forEach((el) => el.append("\n"));
    const text = doc.body.textContent || "";
    return text.replace(/\n{3,}/g, "\n\n").trim();
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const jsPdfModule = await import("jspdf");
      const JsPDF = jsPdfModule.jsPDF || jsPdfModule.default;

      const pdf = new JsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 48;
      const maxWidth = pageWidth - margin * 2;
      let y = margin;

      const addLines = (text, fontSize, fontStyle = "normal", gap = 6) => {
        pdf.setFontSize(fontSize);
        pdf.setFont("helvetica", fontStyle);
        const lines = pdf.splitTextToSize(text, maxWidth);
        for (const line of lines) {
          if (y > pageHeight - margin) {
            pdf.addPage();
            y = margin;
          }
          pdf.text(line, margin, y);
          y += fontSize + 2;
        }
        y += gap;
      };

      addLines(model.title || "Terms & Conditions", 18, "bold", 4);
      if (model.legalEntity) addLines(model.legalEntity, 10, "normal", 2);
      addLines(
        `Version ${model.versionNumber || "current"} · Effective ${model.effectiveDate || "-"} · Last updated ${model.lastUpdatedDate || "-"}`,
        9,
        "normal",
        10
      );
      addLines(htmlToPlainText(sanitizedContent), 11, "normal");

      const fileName = `EasyEats-Terms-${model.versionNumber || "current"}.pdf`;
      pdf.save(fileName);
    } catch {
      // Non-blocking: do not alter the displayed content (Req 3, error handling).
      toast.error("We couldn't generate the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  if (status === "loading") {
    return (
      <PublicPageShell>
        <div className="min-h-[60vh] bg-gray-50 py-10">
          <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
            <div className="flex items-center gap-3 text-gray-500">
              <span className="text-lg font-semibold text-[#158ebd]">EasyEats</span>
              <span>Loading the Terms and Conditions…</span>
            </div>
          </div>
        </div>
      </PublicPageShell>
    );
  }

  if (status === "error") {
    return (
      <PublicPageShell>
        <div className="min-h-[60vh] bg-gray-50 py-10">
          <div
            className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm"
            role="alert"
          >
            <p className="text-2xl font-bold text-[#158ebd]">EasyEats</p>
            <p className="mt-6 text-base text-gray-800">{MSG_FRN_011}</p>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={reload}
                className="rounded-lg bg-[#158ebd] px-5 py-2 text-white transition hover:bg-gray-700"
              >
                Retry
              </button>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="rounded-lg border border-[#158ebd] px-5 py-2 font-medium text-[#158ebd] transition hover:bg-gray-50"
              >
                Contact EasyEats Support
              </a>
            </div>
          </div>
        </div>
      </PublicPageShell>
    );
  }

  return (
    <PublicPageShell>
    <div className="min-h-[60vh] bg-gray-50 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        {/* Branding + actions (hidden when printing) */}
        <div className="mb-4 flex items-center justify-between print:hidden">
          <img
            src="/easyeats-logo.png"
            alt="EasyEats"
            className="h-10 w-auto"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
            >
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="rounded-lg bg-[#158ebd] px-4 py-1.5 text-sm text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {downloading ? "Preparing…" : "Download PDF"}
            </button>
          </div>
        </div>

        {/* Printable / exportable region — the single source rendered node */}
        <div ref={contentRef} data-testid="tc-content" className="tc-printable">
          {/* Logo shown at the top of the document (also appears in print). */}
          <img
            src="/easyeats-logo.png"
            alt="EasyEats"
            className="mb-6 hidden h-10 w-auto print:block"
          />
          <h1 className="text-2xl font-bold text-gray-900" data-testid="tc-title">
            {model.title}
          </h1>
          <div className="mt-2 space-y-0.5 text-xs text-gray-500">
            <p>
              <span data-testid="tc-legal-entity">{model.legalEntity}</span>
            </p>
            <p>
              Version <span data-testid="tc-version">{model.versionNumber}</span> &middot; Effective{" "}
              <span data-testid="tc-effective-date">{model.effectiveDate}</span> &middot; Last updated{" "}
              <span data-testid="tc-last-updated-date">{model.lastUpdatedDate}</span>
            </p>
          </div>

          <div
            className="mt-6 space-y-6 text-sm leading-6 text-gray-700"
            data-testid="tc-body"
            // Content is first-party server content, sanitized with DOMPurify.
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />
        </div>
      </div>

      {/* Scoped typography for the injected HTML. Tailwind's preflight strips
          default heading sizes, list markers and spacing, so the sanitized
          content renders as flat text without these rules. */}
      <style>{`
        [data-testid="tc-body"] h2 {
          font-size: 1.5rem;
          line-height: 2rem;
          font-weight: 700;
          color: #111827;
          margin-top: 2rem;
          margin-bottom: 0.75rem;
        }
        [data-testid="tc-body"] h3 {
          font-size: 1.25rem;
          line-height: 1.75rem;
          font-weight: 700;
          color: #111827;
          margin-top: 1.75rem;
          margin-bottom: 0.5rem;
        }
        [data-testid="tc-body"] p {
          margin-top: 0.75rem;
          margin-bottom: 0.75rem;
        }
        [data-testid="tc-body"] ul {
          list-style: disc;
          padding-left: 1.5rem;
          margin-top: 0.5rem;
          margin-bottom: 0.75rem;
        }
        [data-testid="tc-body"] ol {
          list-style: decimal;
          padding-left: 1.5rem;
          margin-top: 0.5rem;
          margin-bottom: 0.75rem;
        }
        [data-testid="tc-body"] li {
          margin-top: 0.25rem;
          margin-bottom: 0.25rem;
        }
        [data-testid="tc-body"] strong {
          font-weight: 700;
          color: #111827;
        }
        [data-testid="tc-body"] section {
          margin-bottom: 1.5rem;
        }

        @media print {
          .print\\:hidden { display: none !important; }
          body { background: #fff !important; }
          .tc-printable { color: #000 !important; }
        }
      `}</style>
    </div>
    </PublicPageShell>
  );
};

export default TermsAndConditionsPage;
