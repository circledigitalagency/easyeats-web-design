// Interaction tests for the SettingsPage "Change Cellphone Number" flow and
// the Update Profile payload change.
// Feature: cellphone-change-security-controls (tasks 12.1 - 12.4)
//
// These tests render the real SettingsPage with a mocked API client and a
// mocked auth context, then drive the UI via testing-library queries to assert
// the frontend wiring around the new cellphone-change endpoints.
import React from "react";
import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

/* ----------------------------- Mocks ----------------------------- */

// Mock the axios client used by the page.
vi.mock("../../../lib/api", () => {
  const api = {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  };
  return { default: api };
});

// Mock the auth context so the page renders without a real provider.
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({
    user: { token: "test-token", role: "MANAGER" },
    authReady: true,
  }),
}));

// The account recovery modal is irrelevant to these tests.
vi.mock("../../AccountRecoveryModal", () => ({
  default: () => null,
}));

import api from "../../../lib/api";
import SettingsPage from "../SettingsPage";

const PROFILE = {
  name: "Jane",
  surname: "Doe",
  email: "jane@example.com",
  phoneNumber: "+27821234567",
  franchise: { name: "Test Franchise" },
};

// Render the page and wait for the initial profile load to resolve.
const renderPage = async () => {
  api.get.mockResolvedValue({ data: PROFILE });
  const utils = render(<SettingsPage />);
  await screen.findByText("Settings");
  return utils;
};

// Open an accordion section by clicking its header title.
const openSection = (title) => {
  fireEvent.click(screen.getByText(title));
};

beforeEach(() => {
  vi.clearAllMocks();

  // jsdom localStorage stub-friendly defaults.
  window.localStorage.clear();
  window.localStorage.setItem("token", "test-token");
  window.localStorage.setItem("role", "MANAGER");

  // Silence expected alerts.
  vi.spyOn(window, "alert").mockImplementation(() => {});
});

describe("SettingsPage - Update Profile payload", () => {
  it("does not send phoneNumber in the PUT /api/users/me payload", async () => {
    api.put.mockResolvedValue({ data: PROFILE });

    await renderPage();

    openSection("Profile Information");

    fireEvent.click(
      await screen.findByRole("button", { name: /update profile/i })
    );

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(
        "/api/users/me",
        expect.any(Object)
      );
    });

    const [, payload] = api.put.mock.calls[0];
    expect(payload).not.toHaveProperty("phoneNumber");
    expect(payload).toMatchObject({
      name: "Jane",
      surname: "Doe",
      email: "jane@example.com",
    });
  });
});

describe("SettingsPage - Change Cellphone Number flow", () => {
  const startInitiate = async () => {
    await renderPage();
    openSection("Change Cellphone Number");

    fireEvent.change(
      screen.getByPlaceholderText("+27821234567"),
      { target: { name: "newPhoneNumber", value: "0837654321" } }
    );

    // Current password field (the only password input in this section).
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    const cellPwd = Array.from(passwordInputs).find(
      (i) => i.name === "cellphoneCurrentPassword"
    );
    fireEvent.change(cellPwd, {
      target: { name: "cellphoneCurrentPassword", value: "secret123" },
    });

    api.post.mockResolvedValueOnce({ data: { message: "code sent" } });

    fireEvent.click(
      screen.getByRole("button", { name: /send verification code/i })
    );

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/users/cellphone/initiate",
        expect.objectContaining({
          currentPassword: "secret123",
          newPhoneNumber: "+27837654321",
        })
      );
    });
  };

  it("initiate -> verify calls verify and on success clears localStorage and redirects", async () => {
    // Guard against jsdom navigation errors by stubbing location.
    const originalLocation = window.location;
    delete window.location;
    window.location = { href: "" };

    const clearSpy = vi.spyOn(Storage.prototype, "clear");

    await startInitiate();

    // Now on the verify step.
    const codeInput = await screen.findByPlaceholderText("123456");
    fireEvent.change(codeInput, {
      target: { name: "cellphoneOtpInput", value: "654321" },
    });

    api.post.mockResolvedValueOnce({ data: { message: "changed" } });

    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/users/cellphone/verify",
        { code: "654321" }
      );
    });

    await waitFor(() => {
      expect(clearSpy).toHaveBeenCalled();
      expect(window.location.href).toBe("/?action=login");
    });

    window.location = originalLocation;
  });

  it("resend calls the resend endpoint and surfaces the server cooldown message", async () => {
    await startInitiate();

    await screen.findByPlaceholderText("123456");

    api.post.mockRejectedValueOnce({
      response: { data: { message: "Please wait 60 seconds before resending." } },
    });

    fireEvent.click(screen.getByRole("button", { name: /resend code/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/users/cellphone/resend");
    });

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith(
        "Please wait 60 seconds before resending."
      );
    });
  });

  it("cancel calls the cancel endpoint and resets the flow", async () => {
    await startInitiate();

    await screen.findByPlaceholderText("123456");

    api.post.mockResolvedValueOnce({ data: { message: "cancelled" } });

    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/api/users/cellphone/cancel");
    });

    // Back on the initiate step.
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /send verification code/i })
      ).toBeInTheDocument();
    });
  });
});
