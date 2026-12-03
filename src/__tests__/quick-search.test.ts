import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.fn();
vi.mock("@/lib/api", () => ({ api: (...a: unknown[]) => api(...a) }));

import { quickSearch } from "@/lib/quick-search";

const categories = [
  { slug: "ac-repair", name: "AC Repair & Servicing" },
  { slug: "plumbing", name: "Plumbing" },
];
const worker = (name: string) => ({ id: name, slug: name.toLowerCase(), displayName: name, categories: [], serviceAreas: ["Dhaka"] });

beforeEach(() => api.mockReset());

describe("quickSearch (chat widget without the AI service)", () => {
  it("turns a Banglish request into directory filters and writes the reply from the real result", async () => {
    api.mockResolvedValue({ workers: [worker("A"), worker("B"), worker("C")], total: 26, page: 1, pageSize: 3, totalPages: 9 });
    const r = await quickSearch("mirpur e ac thik korar lok lagbe 2000 takar moddhe", categories);

    const url = new URL(api.mock.calls[0]![0] as string, "http://x");
    expect(url.pathname).toBe("/workers");
    expect(Object.fromEntries(url.searchParams)).toEqual({ category: "ac-repair", location: "Dhaka", area: "dhaka/dhaka/mirpur-model", maxPrice: "2000", sort: "price_asc", pageSize: "3" });
    expect(r.reply).toBe("I found 26 AC Repair & Servicing professionals in Mirpur Model, Dhaka. Here are the top 3:");
    expect(r.href).toBe("/workers?category=ac-repair&location=Dhaka&district=dhaka&upazila=mirpur-model&maxPrice=2000");
    expect(r.understood).toEqual(["AC Repair & Servicing", "Mirpur Model, Dhaka", "Up to ৳2,000"]);
    expect(r).toMatchObject({ total: 26, category: "ac-repair", location: "Dhaka", needsService: false });
  });

  it("keeps unrecognised words as a name search, and the page link does not re-interpret them", async () => {
    api.mockResolvedValue({ workers: [worker("Karim")], total: 1, page: 1, pageSize: 3, totalPages: 1 });
    const r = await quickSearch("Karim in Sylhet", categories);
    expect(api.mock.calls[0]![0]).not.toContain("exact");
    expect(r.href).toBe("/workers?q=karim&location=Sylhet&exact=1");
    expect(r.reply).toBe("I found 1 professional matching “karim” in Sylhet.");
  });

  it("asks for a service when nothing was understood and nothing matched", async () => {
    api.mockResolvedValue({ workers: [], total: 0, page: 1, pageSize: 3, totalPages: 0 });
    const r = await quickSearch("hello there", categories);
    expect(r.needsService).toBe(true);
    expect(r.reply).toMatch(/couldn't match that to a service/);
  });

  it("suggests relaxing filters when the understood search has no results", async () => {
    api.mockResolvedValue({ workers: [], total: 0, page: 1, pageSize: 3, totalPages: 0 });
    const r = await quickSearch("plumber in Rangpur under 100 taka", categories);
    expect(r.needsService).toBe(false);
    expect(r.reply).toBe("I couldn't find Plumbing professionals in Rangpur with these filters yet. Try another area, a higher budget, or fewer filters.");
  });
});
