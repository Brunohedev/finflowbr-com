import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminRoute from "@/components/AdminRoute";

const authState = { isAuthenticated: false, isLoading: false };
const adminState = { isAdmin: false, isLoading: false };

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("@/hooks/useIsAdmin", () => ({
  useIsAdmin: () => adminState,
}));

function renderGuard() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/app" element={<div>App Page</div>} />
        <Route path="/admin" element={<AdminRoute><div>Secret Admin Panel</div></AdminRoute>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AdminRoute access restriction", () => {
  it("redirects unauthenticated visitors to login", () => {
    authState.isAuthenticated = false;
    adminState.isAdmin = false;
    renderGuard();
    expect(screen.getByText("Login Page")).toBeInTheDocument();
    expect(screen.queryByText("Secret Admin Panel")).not.toBeInTheDocument();
  });

  it("redirects authenticated non-admin users away from admin panel", () => {
    authState.isAuthenticated = true;
    adminState.isAdmin = false;
    renderGuard();
    expect(screen.getByText("App Page")).toBeInTheDocument();
    expect(screen.queryByText("Secret Admin Panel")).not.toBeInTheDocument();
  });

  it("allows authorized admin users to view the panel", () => {
    authState.isAuthenticated = true;
    adminState.isAdmin = true;
    renderGuard();
    expect(screen.getByText("Secret Admin Panel")).toBeInTheDocument();
  });
});