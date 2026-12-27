import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const API = "https://license.cxlinux.com/api/v1/user";
const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

const dashboard = {
  account: { email: "user@gmail.com", member_since: "2026-01-01T00:00:00Z" },
  licenses: [], devices: [], affiliate: null,
};

let signIn: (response: { credential?: string }) => void;
let replies: Record<string, { status: number; body: unknown }>;
const calls: { path: string; body: any }[] = [];

async function openAccountPage(clientId = "cx-test.apps.googleusercontent.com") {
  vi.stubEnv("VITE_GOOGLE_CLIENT_ID", clientId);
  vi.resetModules();
  const { default: AccountPage } = await import("./account");
  render(<AccountPage />);
}

beforeEach(() => {
  calls.length = 0;
  toast.mockClear();
  replies = { dashboard: { status: 200, body: dashboard }, "send-otp": { status: 200, body: {} } };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    const path = url.replace(`${API}/`, "");
    calls.push({ path, body: JSON.parse(String(init.body)) });
    const { status, body } = replies[path];
    return new Response(JSON.stringify(body), { status });
  }));
  window.google = {
    accounts: {
      id: {
        initialize: (config) => { signIn = config.callback; },
        renderButton: (parent) => { parent.innerHTML = "<button>Continue with Google</button>"; },
      },
    },
  };
});

afterEach(() => {
  cleanup();
  delete window.google;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("opens the dashboard after a Google sign-in", async () => {
  replies["google-login"] = { status: 200, body: { token: "t1" } };
  await openAccountPage();
  await screen.findByText("Continue with Google");
  await act(async () => signIn({ credential: "id-token" }));
  expect(await screen.findByText("Welcome back, user")).toBeTruthy();
  expect(calls).toEqual([
    { path: "google-login", body: { credential: "id-token" } },
    { path: "dashboard", body: { token: "t1" } },
  ]);
});

it("asks for an emailed code when Google can't vouch for the address", async () => {
  replies["google-login"] = { status: 403, body: { code: "email_code_required", email: "me@corp.example" } };
  await openAccountPage();
  await screen.findByText("Continue with Google");
  await act(async () => signIn({ credential: "id-token" }));
  expect(await screen.findByText("me@corp.example")).toBeTruthy();
  expect(calls[1]).toEqual({ path: "send-otp", body: { email: "me@corp.example" } });
});

it("lets someone who retries too soon enter the code they already have", async () => {
  replies["google-login"] = { status: 403, body: { code: "email_code_required", email: "me@corp.example" } };
  replies["send-otp"] = { status: 429, body: { error: "Please wait before requesting another code" } };
  replies["login"] = { status: 200, body: { token: "t3" } };
  await openAccountPage();
  await screen.findByText("Continue with Google");
  await act(async () => signIn({ credential: "id-token" }));
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Verification Code"), "123456");
  await user.click(screen.getByText("Verify & Sign In"));
  expect(await screen.findByText("Welcome back, user")).toBeTruthy();
  expect(calls[2]).toEqual({ path: "login", body: { email: "me@corp.example", otp: "123456" } });
});

it("reports a refused sign-in and leaves the page usable", async () => {
  replies["google-login"] = { status: 401, body: { error: "Google sign-in could not be verified" } };
  await openAccountPage();
  await screen.findByText("Continue with Google");
  await act(async () => signIn({ credential: "bad" }));
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: "Google sign-in could not be verified" }));
  expect(await screen.findByText("Continue with Google")).toBeTruthy();
});

it("allows only one sign-in at a time", async () => {
  await openAccountPage();
  await screen.findByText("Continue with Google");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email Address"), "me@example.com");

  // While Google's answer is pending, the email form can't start another sign-in.
  let finish = (_: Response) => {};
  vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => signIn({ credential: "id-token" }));
  const send = screen.getByText("Send Verification Code").closest("button")!;
  expect(send.disabled).toBe(true);
  await user.type(screen.getByLabelText("Email Address"), "{Enter}");
  expect(calls).toEqual([]);

  // A broken answer gives a readable message, and the form works again.
  await act(async () => finish(new Response("<html>Bad gateway</html>", { status: 502 })));
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: "Please try again." }));
  expect(send.disabled).toBe(false);

  // Once the emailed code is requested, a late answer from Google is ignored.
  await screen.findByText("Continue with Google");
  await user.click(send);
  await screen.findByText("Enter Code");
  await act(async () => signIn({ credential: "late" }));
  expect(calls.map((c) => c.path)).toEqual(["send-otp"]);
});

it("keeps the address fixed while its code is being sent", async () => {
  await openAccountPage();
  const user = userEvent.setup();
  const input = screen.getByLabelText<HTMLInputElement>("Email Address");
  await user.type(input, "me@example.com");

  let finish = (_: Response) => {};
  vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await user.click(screen.getByText("Send Verification Code"));
  await user.type(input, ".au");
  await act(async () => finish(new Response("{}")));
  expect(await screen.findByText("me@example.com")).toBeTruthy();
});

it("can't go back to start another sign-in while a code is being verified", async () => {
  await openAccountPage();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email Address"), "me@example.com");
  await user.click(screen.getByText("Send Verification Code"));
  await user.type(await screen.findByLabelText("Verification Code"), "123456");

  let finish = (_: Response) => {};
  vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await user.click(screen.getByText("Verify & Sign In"));
  const back = screen.getByText<HTMLButtonElement>("Back to Login");
  expect(back.disabled).toBe(true);
  await user.click(back);

  await act(async () => finish(new Response(JSON.stringify({ token: "t2" }))));
  expect(await screen.findByText("Welcome back, user")).toBeTruthy();
  expect(calls.at(-1)).toEqual({ path: "dashboard", body: { token: "t2" } });
});

it("shows only the email form when no client ID is set, and that form still works", async () => {
  await openAccountPage("");
  expect(screen.queryByText("Continue with Google")).toBeNull();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email Address"), "me@example.com");
  await user.click(screen.getByText("Send Verification Code"));
  expect(await screen.findByText("Enter Code")).toBeTruthy();
  expect(calls).toEqual([{ path: "send-otp", body: { email: "me@example.com" } }]);
});
