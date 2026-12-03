import { describe, expect, it } from "vitest";
import { parseSmartQuery } from "@/lib/smart-query";

const ALL = ["electrical", "plumbing", "ac-repair", "home-cleaning", "appliance-repair", "painting", "carpentry", "moving-shifting", "pest-control", "computer-it"];
const p = (text: string, slugs: readonly string[] = ALL) => parseSmartQuery(text, slugs);

describe("parseSmartQuery", () => {
  it("understands English requests", () => {
    expect(p("I need an electrician in Dhaka under 1500 taka")).toEqual({ category: "electrical", location: "Dhaka", maxPrice: 1500, understood: true });
    expect(p("plumber with 5+ years experience in Sylhet")).toEqual({ category: "plumbing", location: "Sylhet", minExperience: 5, understood: true });
  });

  it("understands Banglish, including areas and districts", () => {
    expect(p("mirpur e ac thik korar lok lagbe 1500 takar moddhe")).toEqual({ category: "ac-repair", location: "Dhaka", maxPrice: 1500, understood: true });
    expect(p("cumilla te basa bodol korte chai")).toEqual({ category: "moving-shifting", location: "Chattogram", understood: true });
    expect(p("telapoka marar lok dorkar bogura")).toMatchObject({ category: "pest-control", location: "Rajshahi" });
    expect(p("rong mistri lagbe 2k er moddhe")).toMatchObject({ category: "painting", maxPrice: 2000 });
    expect(p("kath mistri 3 bochor experience")).toMatchObject({ category: "carpentry", minExperience: 3 });
  });

  it("understands Bangla script and Bangla digits", () => {
    expect(p("ঢাকায় এসি ঠিক করার জন্য একজন দরকার ১৫০০ টাকার মধ্যে")).toMatchObject({ category: "ac-repair", location: "Dhaka", maxPrice: 1500 });
    expect(p("রংপুরে ইলেকট্রিশিয়ান চাই")).toEqual({ category: "electrical", location: "Rangpur", understood: true });
  });

  it("matches short words only as whole words", () => {
    expect(p("back pain massage").category).toBeUndefined();
    expect(p("ac").category).toBe("ac-repair");
    expect(p("a separate issue").category).toBeUndefined();
    expect(p("plumbers in Sylhet")).toEqual({ category: "plumbing", location: "Sylhet", understood: true });
  });

  it("keeps the text as a name search when no service is recognised", () => {
    expect(p("Rahim Uddin")).toEqual({ q: "rahim uddin", understood: false });
    expect(p("Karim in Khulna")).toEqual({ location: "Khulna", q: "karim", understood: true });
  });

  it("is conservative with ambiguity and unknown categories", () => {
    // two services, two divisions: neither is guessed
    expect(p("plumber and electrician").category).toBeUndefined();
    expect(p("dhaka or sylhet").location).toBeUndefined();
    // a category that is not in the live catalogue is never used
    expect(p("electrician", ["plumbing"]).category).toBeUndefined();
    // out-of-range budgets are ignored
    expect(p("plumber under 10 taka").maxPrice).toBeUndefined();
    expect(p("   ")).toEqual({ understood: false });
  });
});
