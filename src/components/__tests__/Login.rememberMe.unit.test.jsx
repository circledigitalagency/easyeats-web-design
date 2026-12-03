// Unit tests — Login.jsx Remember Me flag forwarding.
//
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 4, unit coverage)
// Design: "Unit Tests — Login.jsx: submitting with the box ticked/unticked passes the correct
// rememberMe to login." Validates clause 2.1 (and 3.1 for the unticked path).
//
// Focus (example-based, deterministic):
//   - Submitting with the Remember Me box TICKED calls login(identifier, password, true).
//   - Submitting with the box UNTICKED calls login(identifier, password, false) — preserving the
//     non-Remember-Me default (clause 3.1).
//
// We stub useAuth so we observe the exact arguments Login.jsx forwards, without exercising the
// AuthContext network path (that is covered by the AuthContext unit test). This mirrors the
// useAuthMock pattern used by the existing DashboardLayout.onTimeout unit test in this folder.
//
// Validates: Requirements 2.1, 3.1

import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// Mock useAuth so Login binds to our spy login(). login resolves to a successful result so
// handleSubmit does not set an error.
const { loginMock } = vi.hoisted(() => ({
  loginMock: vi.fn(async () => ({ success: true, message: "Login successful" })),
}));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ login: loginMock }),
}));

import Login from "../pages/Login";

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );

function fillCredentials(email, password) {
  fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: password } });
}

beforeEach(() => {
  loginMock.mockClear();
});

describe("Login.jsx — Remember Me flag forwarding", () => {
  // Validates: Requirements 2.1
  it("forwards rememberMe=true to login when the box is ticked", async () => {
    renderLogin();
    fillCredentials("remembered@easyeats.test", "Sup3r$ecretPass!");

    // Tick Remember Me.
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledTimes(1));
    expect(loginMock).toHaveBeenCalledWith(
      "remembered@easyeats.test",
      "Sup3r$ecretPass!",
      true
    );
  });

  // Validates: Requirements 3.1
  it("forwards rememberMe=false to login when the box is left unticked (default)", async () => {
    renderLogin();
    fillCredentials("standard@easyeats.test", "Sup3r$ecretPass!");

    // Do NOT tick Remember Me.
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledTimes(1));
    expect(loginMock).toHaveBeenCalledWith(
      "standard@easyeats.test",
      "Sup3r$ecretPass!",
      false
    );
  });

  // Toggling the checkbox on then off must forward the final (false) state. Guards against a
  // regression where a stale ticked value leaks through. Validates: Requirements 2.1, 3.1
  it("forwards the final checkbox state when toggled on then off", async () => {
    renderLogin();
    fillCredentials("toggle@easyeats.test", "Sup3r$ecretPass!");

    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox); // on
    fireEvent.click(checkbox); // off
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledTimes(1));
    expect(loginMock).toHaveBeenCalledWith(
      "toggle@easyeats.test",
      "Sup3r$ecretPass!",
      false
    );
  });
});
