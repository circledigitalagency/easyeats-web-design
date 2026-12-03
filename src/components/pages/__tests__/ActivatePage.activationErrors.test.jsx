import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom";

vi.mock("../../../lib/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import api from "../../../lib/api";
import ActivatePage from "../ActivatePage";

const renderActivationPage = () =>
  render(
    <MemoryRouter initialEntries={["/activate?token=test-token"]}>
      <ActivatePage />
    </MemoryRouter>
  );

const rejectActivation = (reason, message) => {
  api.get.mockRejectedValue({
    response: {
      status: 410,
      data: { reason, message },
    },
  });
};

describe("EES-1160: Activation link error handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("displays user details for a valid activation token", async () => {
    api.get.mockResolvedValue({
      data: {
        name: "Mandy",
        surname: "Manager",
        email: "mandy@store.test",
        phoneNumber: "0712345678",
        franchiseName: "Harbour Grill",
      },
    });

    renderActivationPage();

    expect(
      await screen.findByRole("heading", { name: "Verify Your Details" })
    ).toBeInTheDocument();

    expect(screen.getByText("mandy@store.test")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith(
      "/api/auth/validate-activation?token=test-token"
    );
  });

  it("shows expired-link guidance", async () => {
    rejectActivation("EXPIRED", "This activation link has expired.");

    renderActivationPage();

    expect(
      await screen.findByRole("heading", { name: "Activation Link Expired" })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/please contact your franchise owner/i)
    ).toBeInTheDocument();

    expect(screen.queryByText("Go to Login")).not.toBeInTheDocument();
  });

  it("distinguishes a superseded link from an already-used link", async () => {
    rejectActivation(
      "INVALIDATED",
      "This activation link is no longer valid. Please use the latest activation link."
    );

    renderActivationPage();

    expect(
      await screen.findByRole("heading", {
        name: "Activation Link No Longer Valid",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/please contact your franchise owner/i)
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Activation Link Already Used" })
    ).not.toBeInTheDocument();
  });

  it("shows the login action for a previously used link", async () => {
    rejectActivation("USED", "This activation link has already been used.");

    renderActivationPage();

    expect(
      await screen.findByRole("heading", {
        name: "Activation Link Already Used",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Go to Login" })
    ).toBeInTheDocument();

    expect(
      screen.queryByText(/please contact your franchise owner/i)
    ).not.toBeInTheDocument();
  });

  it("shows a generic failure for an unknown token", async () => {
    rejectActivation(
      "NOT_FOUND",
      "This activation link is invalid or has already been used."
    );

    renderActivationPage();

    expect(
      await screen.findByRole("heading", { name: "Activation Failed" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Go to Home" })
    ).toBeInTheDocument();
  });
});
