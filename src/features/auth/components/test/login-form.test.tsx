import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LoginForm } from "../login-form";
import { ApiClientError } from "@/lib/api-client";

const { login, replace, refresh } = vi.hoisted(() => ({
  login: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ login }),
}));
vi.mock("@/services/auth.service", () => ({
  authService: {
    getOAuthUrl: (provider: string) => `/api/auth/oauth/start/${provider}`,
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  useSearchParams: () => new URLSearchParams("next=%2Fdashboard%2Fprogress"),
}));
beforeEach(() => {
  vi.clearAllMocks();
  login.mockResolvedValue({});
});
afterEach(cleanup);
it("AUTH initial HTML uses POST so a pre-hydration submit cannot put credentials in the URL", () => {
  const html = renderToStaticMarkup(<LoginForm />);
  const document = new DOMParser().parseFromString(html, "text/html");
  const form = document.querySelector("form")!;
  expect(form.getAttribute("method")).toBe("post");
  expect(form.getAttribute("action")).toBe("/api/auth/login");
  expect(
    form.querySelector('input[name="password"]')?.getAttribute("type"),
  ).toBe("password");
  expect(login).not.toHaveBeenCalled();
});
function fill() {
  fireEvent.change(screen.getByLabelText("Email học tập"), {
    target: { value: "student@example.test" },
  });
  fireEvent.change(screen.getByLabelText("Mật khẩu"), {
    target: { value: "test-only-password" },
  });
}
it("AUTH hydrated login intercepts native submission and keeps credentials out of navigation", async () => {
  render(<LoginForm />);
  fill();
  const form = screen
    .getByRole("button", { name: "Đăng nhập" })
    .closest("form")!;
  const submit = new Event("submit", { bubbles: true, cancelable: true });
  fireEvent(form, submit);
  expect(submit.defaultPrevented).toBe(true);
  await waitFor(() =>
    expect(login).toHaveBeenCalledWith({
      email: "student@example.test",
      password: "test-only-password",
    }),
  );
  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith("/dashboard/progress"),
  );
  expect(replace).toHaveBeenCalledTimes(1);
  expect(refresh).not.toHaveBeenCalled();
  expect(window.location.search).not.toContain("password");
});
it("AUTH a rejected password stays in the form and never causes a GET navigation", async () => {
  login.mockRejectedValue(
    new ApiClientError(
      "invalid",
      401,
      undefined,
      undefined,
      undefined,
      undefined,
    ),
  );
  render(<LoginForm />);
  fill();
  fireEvent.submit(
    screen.getByRole("button", { name: "Đăng nhập" }).closest("form")!,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Email hoặc mật khẩu không chính xác.",
  );
  expect(replace).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});
