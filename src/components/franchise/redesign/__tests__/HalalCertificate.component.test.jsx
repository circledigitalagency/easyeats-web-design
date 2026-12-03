// Component tests for the Documents-step conditional Halal behaviour in the
// redesign Add Franchise wizard.
// Feature: franchise-halal-compliance (Task 6)
//
// These tests drive the real <AddFranchiseWizard/> Radix dialog through the
// Owner → Franchise Details → Business Details (Documents) flow and assert the
// Documents-step conditional Halal certificate behaviour:
//   1. The "Halal certificate" upload is shown on the Documents step ONLY when
//      "Halal" is selected on the Franchise Details step, and NOT when
//      "Non-Halal" is selected (Req 2.1, 2.2).
//   2. When Halal is selected and no certificate is uploaded, advancing from the
//      Documents step is blocked and MSG.halalCertificate appears (Req 3.1).
//   3. Switching Halal → Non-Halal hides the Halal certificate field (Req 2.3).
//
// Item 4 of the task (the submit document map carries a HALAL_CERTIFICATE on a
// Halal submission and not on a Non-Halal submission — Req 5.1/5.2) is covered
// by the pure P6 property test in Wizard.property.test.jsx
// ("P6: document map yields a single HALAL_CERTIFICATE entry iff Halal + file").
// Driving the full happy-path submit through the DOM would require completing
// every step plus the Radix dialog + GoogleAddressInput portal interactions,
// which is brittle; the pure mapping (buildHalalDoc) is the authoritative,
// deterministic check for the upload wiring, so item 4 is intentionally left to
// P6 and this file focuses on items 1–3 (visibility + required validation +
// hide-on-switch).

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// GoogleAddressInput loads Google Maps (network + import.meta.env API key), so
// replace it with a tiny stub input. The wizard already supports entering the
// address manually, so these tests use the manual path and never rely on the
// stub's behaviour — the mock just keeps the component inert.
vi.mock("../../GoogleAddressInput", () => ({
  default: () => <input data-testid="google-address-stub" />,
}));

import AddFranchiseWizard from "../AddFranchiseWizard";
import { MSG } from "../franchiseData";

/* ------------------------------- Helpers ------------------------------- */

const renderWizard = (props = {}) =>
  render(
    <AddFranchiseWizard
      open
      onClose={() => {}}
      onSubmit={() => "EE-FRN-TEST"}
      {...props}
    />
  );

// Clicks the "Next" footer button.
const clickNext = () => {
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
};

// Advances from the Owner step (step 0) by selecting a single owner.
const completeOwnerStep = () => {
  const select = screen.getByRole("combobox");
  fireEvent.change(select, { target: { value: "1" } });
  clickNext();
};

// Fills the Franchise Details step (step 1) minimally so Next can advance to the
// Documents step. `foodCompliance` is "Halal" or "Non-Halal". Uses the manual
// address + manual company address paths (GoogleAddressInput is mocked).
const completeFranchiseDetailsStep = (foodCompliance) => {
  // Restaurant name
  fireEvent.change(screen.getByPlaceholderText(/Itani's Kitchen/i), {
    target: { value: "Test Restaurant" },
  });

  // Type of food — the first <select> on this step.
  const selects = screen.getAllByRole("combobox");
  fireEvent.change(selects[0], { target: { value: "African" } });

  // Food compliance radio (Halal / Non-Halal).
  fireEvent.click(screen.getByRole("radio", { name: foodCompliance }));

  // Restaurant address — switch to manual entry and fill required parts.
  fireEvent.click(screen.getAllByText(/Enter address manually/i)[0]);
  fillManualAddress("Restaurant");

  // Company name.
  // The company-name input is the one inside the "Company name" field; grab it
  // by its sibling label text via the COMPANY INFORMATION section.
  const companyNameInput = getInputAfterLabel("Company name");
  fireEvent.change(companyNameInput, { target: { value: "Test Co" } });

  // Company address — switch to manual entry and fill required parts.
  fireEvent.click(screen.getByText(/Enter address manually/i));
  fillCompanyManualAddress();

  clickNext();
};

// Fills the (restaurant) manual address block. After clicking "Enter address
// manually" there is a Street address / City / Postal code set of inputs.
const fillManualAddress = () => {
  fireEvent.change(getInputAfterLabel("Street address"), {
    target: { value: "1 Test Street" },
  });
  fireEvent.change(getInputAfterLabel("City"), {
    target: { value: "Johannesburg" },
  });
  fireEvent.change(getInputAfterLabel("Postal code"), {
    target: { value: "2000" },
  });
};

// Fills the company manual address block (rendered after the company "Enter
// address manually" button is clicked). These are the SECOND occurrences of the
// Street address / City / Postal code labels on the step.
const fillCompanyManualAddress = () => {
  const streets = getInputsAfterLabel("Street address");
  fireEvent.change(streets[streets.length - 1], {
    target: { value: "2 Company Road" },
  });
  const cities = getInputsAfterLabel("City");
  fireEvent.change(cities[cities.length - 1], {
    target: { value: "Johannesburg" },
  });
  const postals = getInputsAfterLabel("Postal code");
  fireEvent.change(postals[postals.length - 1], {
    target: { value: "2001" },
  });
};

// Finds the <input>/<select> associated with a field label. The wizard's Field
// renders the label text followed by the control, so we locate the label node
// and search its field container for the control.
const getInputsAfterLabel = (labelText) => {
  const labels = screen.getAllByText(labelText, { exact: false });
  const controls = [];
  labels.forEach((label) => {
    // Walk up to the Field wrapper and query for the first control within it.
    const container = label.closest("div") || label.parentElement;
    const control =
      container?.querySelector("input, select, textarea") || null;
    if (control && !controls.includes(control)) controls.push(control);
  });
  return controls;
};

const getInputAfterLabel = (labelText) => {
  const controls = getInputsAfterLabel(labelText);
  return controls[0];
};

/* -------------------------------- Tests -------------------------------- */

describe("Documents step — conditional Halal certificate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Req 2.1 — Halal selected → the Halal certificate upload is shown on the
  // Documents step.
  it("shows the Halal certificate field on the Documents step when Halal is selected", () => {
    renderWizard();
    completeOwnerStep();
    completeFranchiseDetailsStep("Halal");

    // We should now be on the Documents (Business Details) step.
    expect(screen.getByText("DOCUMENTS")).toBeInTheDocument();
    expect(screen.getByText("Halal certificate")).toBeInTheDocument();
  });

  // Req 2.2 — Non-Halal selected → the Halal certificate upload is NOT shown.
  it("does NOT show the Halal certificate field when Non-Halal is selected", () => {
    renderWizard();
    completeOwnerStep();
    completeFranchiseDetailsStep("Non-Halal");

    expect(screen.getByText("DOCUMENTS")).toBeInTheDocument();
    expect(screen.queryByText("Halal certificate")).not.toBeInTheDocument();
  });

  // Req 3.1 — Halal selected, no certificate uploaded → advancing from the
  // Documents step is blocked and the required message appears.
  it("blocks advancing and shows the required message when Halal with no certificate", () => {
    renderWizard();
    completeOwnerStep();
    completeFranchiseDetailsStep("Halal");

    // On the Documents step. Fill the OTHER required Documents-step fields so
    // the ONLY blocking error is the missing Halal certificate, proving the
    // Halal rule is what blocks progression.
    completeBusinessDetailsExceptHalal();

    // Attempt to advance to Review.
    clickNext();

    // Still on the Documents step and the Halal required message is shown.
    expect(screen.getByText(MSG.halalCertificate)).toBeInTheDocument();
    expect(screen.getByText("DOCUMENTS")).toBeInTheDocument();
    // Review step content should NOT be present (navigation was blocked).
    expect(
      screen.queryByText("I confirm the information provided is accurate and complete.")
    ).not.toBeInTheDocument();
  });

  // Req 2.3 — switching Halal → Non-Halal hides the Halal certificate field.
  it("hides the Halal certificate field after switching from Halal to Non-Halal", () => {
    renderWizard();
    completeOwnerStep();
    completeFranchiseDetailsStep("Halal");

    // Confirm it's shown first.
    expect(screen.getByText("Halal certificate")).toBeInTheDocument();

    // Go back to Franchise Details and switch to Non-Halal.
    fireEvent.click(screen.getByRole("button", { name: /^Back/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Non-Halal" }));

    // Return to the Documents step.
    clickNext();

    expect(screen.getByText("DOCUMENTS")).toBeInTheDocument();
    expect(screen.queryByText("Halal certificate")).not.toBeInTheDocument();
  });
});

// Fills the Business Details (Documents) step required fields EXCEPT the Halal
// certificate, so the only outstanding validation error is the Halal rule.
// Required on this step: company registration number, bank name (drives branch
// auto-fill), account number, branch code, account type (defaults to savings),
// and the always-required Food compliance certificate PDF.
function completeBusinessDetailsExceptHalal() {
  // Company registration number (format YYYY/NNNNNN/07).
  fireEvent.change(getInputAfterLabel("Company registration number"), {
    target: { value: "2024/123456/07" },
  });

  // Bank: pick Capitec (branch auto-fills to 470010; account 10 digits).
  const bankSelect = getInputAfterLabel("Name of bank");
  fireEvent.change(bankSelect, { target: { value: "Capitec" } });

  fireEvent.change(getInputAfterLabel("Account number"), {
    target: { value: "1234567890" },
  });

  // Upload the always-required Food compliance certificate so it does not also
  // block navigation (leaving only the Halal rule outstanding).
  uploadPdf("Food compliance certificate", "food-compliance.pdf");
}

// Simulates picking a valid PDF for the DocUpload with the given title. The
// hidden <input type="file"> is the file input inside the labelled drop-zone.
function uploadPdf(title, filename) {
  const titleNode = screen.getByText(title, { exact: false });
  const label = titleNode.closest("label");
  const input = label?.querySelector('input[type="file"]');
  const file = new File(["%PDF-1.4 test"], filename, {
    type: "application/pdf",
  });
  // jsdom File.size reflects the content length (<10MB), so it passes the rule.
  fireEvent.change(input, { target: { files: [file] } });
}
