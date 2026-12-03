import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/";
let session: { user: { id: string } } | null = null;
let aiAvailable = false;
vi.mock("next/navigation", () => ({ usePathname: () => pathname, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/auth-client", () => ({ authClient: { useSession: () => ({ data: session, isPending: false }) } }));
vi.mock("@/lib/use-api", () => ({
  useApi: (path: string) => {
    if (path === "/ai/status") return { state: { status: "ready", data: { available: aiAvailable } }, reload: vi.fn(), refresh: vi.fn(), stale: false };
    if (path === "/categories") return { state: { status: "ready", data: { categories: [{ slug: "plumbing", name: "Plumbing" }] } }, reload: vi.fn(), refresh: vi.fn(), stale: false };
    return { state: { status: "loading" }, reload: vi.fn(), refresh: vi.fn(), stale: false };
  },
}));
const api = vi.fn();
vi.mock("@/lib/api", () => ({ api: (...a: unknown[]) => api(...a), ApiError: class extends Error {} }));

import { ChatWidget } from "@/components/assistant/chat-widget";

const pro = {
  id: "w1", slug: "rafiq-1", displayName: "Rafiq Ahmed", headline: null, primaryCategory: { slug: "plumbing", name: "Plumbing" },
  categories: [{ slug: "plumbing", name: "Plumbing" }], serviceAreas: ["Sylhet"], experienceYears: 7, startingPriceBdt: 600,
  verification: "VERIFIED", rating: null, reviewCount: 0, publishedAt: "2026-11-01T00:00:00Z",
};

beforeEach(() => {
  pathname = "/";
  session = null;
  aiAvailable = false;
  api.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("ChatWidget", () => {
  it("is not shown in the admin panel or on the full-page assistant", () => {
    pathname = "/admin/users";
    const { container, rerender } = render(<ChatWidget />);
    expect(container).toBeEmptyDOMElement();
    pathname = "/assistant";
    rerender(<ChatWidget />);
    expect(container).toBeEmptyDOMElement();
  });

  it("answers a signed-out visitor with real directory results (quick search) and offers the full AI after login", async () => {
    api.mockResolvedValue({ workers: [pro], total: 1, page: 1, pageSize: 3, totalPages: 1 });
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Open the FixedItNow assistant" }));
    expect(screen.getByRole("dialog", { name: "FixedItNow Assistant" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login?next=%2F");

    fireEvent.change(screen.getByLabelText("Message the assistant"), { target: { value: "plumber lagbe sylhet" } });
    fireEvent.keyDown(screen.getByLabelText("Message the assistant"), { key: "Enter" });

    expect(await screen.findByText("I found 1 Plumbing professional in Sylhet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rafiq Ahmed/ })).toHaveAttribute("href", "/workers/rafiq-1");
    expect(screen.getByRole("link", { name: /Open in search/ })).toHaveAttribute("href", "/workers?category=plumbing&location=Sylhet");
    expect(api).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0]![0]).toContain("category=plumbing");
  });

  it("closes with Escape and returns focus to the launcher", async () => {
    render(<ChatWidget />);
    const launcher = screen.getByRole("button", { name: "Open the FixedItNow assistant" });
    fireEvent.click(launcher);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Open the FixedItNow assistant" })).toHaveFocus();
  });

  it("uses the AI assistant when signed in and the service is on", async () => {
    session = { user: { id: "u1" } };
    aiAvailable = true;
    render(<ChatWidget />);
    fireEvent.click(screen.getByRole("button", { name: "Open the FixedItNow assistant" }));
    expect(screen.getByText("AI · finds verified professionals")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
  });
});
