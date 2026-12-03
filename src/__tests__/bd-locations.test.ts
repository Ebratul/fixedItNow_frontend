import { describe, expect, it } from "vitest";
import { areaCodeFor, areaLabel, areaShortLabel, paramsForArea, placeIndex } from "@/lib/bd-locations";
import { BD_LOCATIONS } from "@/lib/bd-locations.data";
import { activeFilters, hrefWith, parseDirectoryParams, toQueryString } from "@/lib/search-params";

describe("Bangladesh location data", () => {
  it("has 8 divisions, 64 districts, the upazilas and the Dhaka / Chattogram city thanas", () => {
    expect(BD_LOCATIONS).toHaveLength(8);
    expect(BD_LOCATIONS.flatMap((d) => d.districts)).toHaveLength(64);
    const dhaka = BD_LOCATIONS.find((d) => d.slug === "dhaka")!.districts.find((d) => d.slug === "dhaka")!;
    expect(dhaka.upazilas.some((u) => u.slug === "mirpur-model" && u.kind === "thana" && u.bn === "মিরপুর মডেল")).toBe(true);
    expect(placeIndex().get("gazipur")).toEqual(["dhaka/gazipur"]);
  });
});

describe("area params", () => {
  it("builds a consistent code and drops a district or upazila that does not belong", () => {
    expect(areaCodeFor("Dhaka", "gazipur", "kaliakair")).toBe("dhaka/gazipur/kaliakair");
    expect(areaCodeFor("Dhaka", "gazipur")).toBe("dhaka/gazipur");
    expect(areaCodeFor("Sylhet", "gazipur", "kaliakair")).toBe("sylhet"); // stale district after a division change
    expect(areaCodeFor("Dhaka", "gazipur", "mirpur-model")).toBe("dhaka/gazipur"); // stale upazila
    expect(areaCodeFor(undefined, "gazipur")).toBeUndefined();
    expect(paramsForArea("dhaka/dhaka/mirpur-model")).toEqual({ location: "Dhaka", district: "dhaka", upazila: "mirpur-model" });
    expect(areaLabel("dhaka/dhaka/mirpur-model")).toBe("Mirpur Model, Dhaka");
    expect(areaLabel("dhaka/gazipur")).toBe("Gazipur district");
    expect(areaShortLabel({ level: "division", name: "Sylhet" })).toBe("Sylhet division");
  });

  it("parses, links and labels the place params", () => {
    const { params, hadInvalid } = parseDirectoryParams({ location: "Dhaka", district: "gazipur", upazila: "kaliakair" });
    expect(hadInvalid).toBe(false);
    expect(toQueryString(params)).toBe("location=Dhaka&district=gazipur&upazila=kaliakair");
    expect(activeFilters(params, () => undefined, { includeCategory: true })).toEqual([{ key: "location", label: "Kaliakair, Gazipur" }]);
    // removing the place chip removes the district and upazila too
    expect(hrefWith("/workers", params, { location: null })).toBe("/workers");
    expect(parseDirectoryParams({ district: "BAD VALUE" }).hadInvalid).toBe(true);
  });
});
