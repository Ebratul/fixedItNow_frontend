import { BD_LOCATIONS } from "./bd-locations.data";
import { DIVISIONS, type Division } from "./locations";

/*
 * Exact service locations, the same model as the API (backend/src/locations/locations.ts). Every area has a code:
 *   division "dhaka" · district "dhaka/gazipur" · upazila or city thana "dhaka/dhaka/mirpur-model".
 * On the results page the area is carried as three readable params: location=Dhaka&district=gazipur&upazila=kaliakair.
 */

export type UpazilaNode = { slug: string; name: string; bn: string; kind: "upazila" | "thana" };
export type DistrictNode = { slug: string; name: string; bn: string; upazilas: UpazilaNode[] };
export type DivisionNode = { slug: string; name: string; bn: string; districts: DistrictNode[] };
export type LocationData = DivisionNode[];

export type AreaLevel = "division" | "district" | "upazila";
export type AreaInfo = { code: string; level: AreaLevel; name: string; bn: string; division: Division; district?: string };

const INDEX = new Map<string, AreaInfo>();
for (const dv of BD_LOCATIONS) {
  const division = dv.name as Division;
  INDEX.set(dv.slug, { code: dv.slug, level: "division", name: dv.name, bn: dv.bn, division });
  for (const ds of dv.districts) {
    const dsCode = `${dv.slug}/${ds.slug}`;
    INDEX.set(dsCode, { code: dsCode, level: "district", name: ds.name, bn: ds.bn, division });
    for (const up of ds.upazilas) {
      INDEX.set(`${dsCode}/${up.slug}`, { code: `${dsCode}/${up.slug}`, level: "upazila", name: up.name, bn: up.bn, division, district: ds.name });
    }
  }
}

export function areaInfo(code: string | undefined): AreaInfo | undefined {
  return code ? INDEX.get(code) : undefined;
}

export function divisionSlug(division: Division): string {
  return division.toLowerCase();
}

export function divisionNode(division: Division): DivisionNode | undefined {
  return BD_LOCATIONS.find((d) => d.name === division);
}

export function districtNode(division: Division, district: string | undefined): DistrictNode | undefined {
  return district ? divisionNode(division)?.districts.find((d) => d.slug === district) : undefined;
}

/**
 * The area code for the results-page params, keeping only what is consistent: a district outside the division, or
 * an upazila outside the district, is dropped (the sidebar changes the division before the district follows).
 */
export function areaCodeFor(location: Division | undefined, district?: string, upazila?: string): string | undefined {
  if (!location) return undefined;
  const ds = districtNode(location, district);
  if (!ds) return divisionSlug(location);
  const up = upazila ? ds.upazilas.find((u) => u.slug === upazila) : undefined;
  return up ? `${divisionSlug(location)}/${ds.slug}/${up.slug}` : `${divisionSlug(location)}/${ds.slug}`;
}

/** The params for an area code (the inverse of areaCodeFor). */
export function paramsForArea(code: string): { location: Division; district?: string; upazila?: string } | undefined {
  const info = INDEX.get(code);
  if (!info) return undefined;
  const [, district, upazila] = code.split("/");
  return { location: info.division, ...(district && { district }), ...(upazila && { upazila }) };
}

/** "Mirpur Model, Dhaka" · "Gazipur district" · "Sylhet division". */
export function areaLabel(code: string): string | undefined {
  const info = INDEX.get(code);
  if (!info) return undefined;
  if (info.level === "upazila") return `${info.name}, ${info.district}`;
  return info.level === "district" ? `${info.name} district` : `${info.name} division`;
}

/** Short form for cards: the name alone, with "district" / "division" for the wider levels. */
export function areaShortLabel(area: { level: AreaLevel; name: string }): string {
  return area.level === "upazila" ? area.name : `${area.name} ${area.level}`;
}

/* ------------------------------------------------------------------------------------------------- places index */

/** Extra spellings people use (English and Banglish). Each maps to ONE code. */
const ALIASES: Record<string, string> = {
  dacca: "dhaka", chittagong: "chattogram", chottogram: "chattogram", ctg: "chattogram", barisal: "barishal",
  sileti: "sylhet", mymensing: "mymensingh", comilla: "chattogram/cumilla", bogra: "rajshahi/bogura",
  jessore: "khulna/jashore", "coxs bazar": "chattogram/coxs-bazar", "cox bazar": "chattogram/coxs-bazar",
  "chapai nawabganj": "rajshahi/chapainababganj", chapainawabganj: "rajshahi/chapainababganj",
  netrokona: "mymensingh/netrakona", khagrachari: "chattogram/khagrachhari", laxmipur: "chattogram/lakshmipur",
  maulvibazar: "sylhet/moulvibazar", srimangal: "sylhet/moulvibazar/sreemangal", jhalakathi: "barishal/jhalokati",
  // City areas people name instead of the thana
  mirpur: "dhaka/dhaka/mirpur-model", uttara: "dhaka/dhaka", gulshan: "dhaka/dhaka/gulshan", banani: "dhaka/dhaka/banani",
  bashundhara: "dhaka/dhaka/bhatara", vatara: "dhaka/dhaka/bhatara", baridhara: "dhaka/dhaka/gulshan",
  farmgate: "dhaka/dhaka/tejgaon", mohakhali: "dhaka/dhaka", "old dhaka": "dhaka/dhaka", "puran dhaka": "dhaka/dhaka",
  airport: "dhaka/dhaka/bimanbandar", "sher e bangla nagar": "dhaka/dhaka/sher-e-bangla-nagar", agargaon: "dhaka/dhaka/sher-e-bangla-nagar",
  tongi: "dhaka/gazipur", agrabad: "chattogram/chattogram/double-mooring", nasirabad: "chattogram/chattogram",
  "মিরপুর": "dhaka/dhaka/mirpur-model", "উত্তরা": "dhaka/dhaka",
};

/** Place-name variants not worth matching on their own (they are common words or too short). */
const SKIP_NAMES = new Set(["sadar", "bandar", "kotwali", "airport"]);

let PLACES: Map<string, string[]> | undefined;

/** name (lower case, English or Bangla) -> the codes it can mean. Built on first use. */
export function placeIndex(): Map<string, string[]> {
  if (PLACES) return PLACES;
  const map = new Map<string, string[]>();
  const add = (name: string, code: string) => {
    const key = name.toLowerCase().trim();
    if (key.length < 3 || SKIP_NAMES.has(key)) return;
    const list = map.get(key) ?? [];
    if (!list.includes(code)) list.push(code);
    map.set(key, list);
  };
  for (const info of INDEX.values()) {
    add(info.name, info.code);
    add(info.bn, info.code);
    // "Gazipur Sadar" is also written "Gazipur": that is the district (already added).
    if (info.level === "upazila") add(info.name.replace(/-/g, " "), info.code);
  }
  for (const [alias, code] of Object.entries(ALIASES)) map.set(alias, [code]);
  PLACES = map;
  return map;
}

export { DIVISIONS };
