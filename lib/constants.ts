import type { Budget, City, HouseStyle, InteriorBudget, PlotInput } from "@/types";

/** Limits mirror app/models/requests.py (FastAPI) so errors are prevented, not reported. */
export const LIMITS = {
  plotArea: [500, 20000],
  floors: [1, 4],
  bedrooms: [1, 10],
  bathrooms: [1, 8],
  kitchens: [1, 2],
  roomSize: [50, 5000],
} as const;

export const SQFT_PER_MARLA = 225;
export const COVERAGE = 0.7;

export const PLOT_PRESETS = [
  { label: "5 Marla", sqft: 1125 },
  { label: "8 Marla", sqft: 1800 },
  { label: "10 Marla", sqft: 2250 },
  { label: "1 Kanal", sqft: 4500 },
  { label: "2 Kanal", sqft: 9000 },
];

export const CITIES: City[] = ["lahore", "karachi", "islamabad"];
export const INTERIOR_CITIES = [...CITIES, "rawalpindi"] as const;
export const STYLES: HouseStyle[] = ["modern", "traditional", "minimalist", "luxury"];
export const BUDGETS: Budget[] = ["economy", "standard", "premium"];
export const INTERIOR_BUDGETS: InteriorBudget[] = ["economy", "standard", "luxury"];

export const ROOM_TYPES: Record<string, string> = {
  bedroom: "Bedroom",
  living_room: "Living room",
  kitchen: "Kitchen",
  bathroom: "Bathroom",
  drawing_room: "Drawing room",
  dining_room: "Dining room",
};

export const EXTRA_ROOMS: { key: keyof PlotInput; label: string; hint: string }[] = [
  { key: "drawing_room", label: "Drawing room", hint: "Formal guest seating" },
  { key: "dining_room", label: "Dining room", hint: "Separate dining space" },
  { key: "garage", label: "Garage", hint: "Covered car parking" },
  { key: "basement", label: "Basement", hint: "Adds about 50% of the plot area to the cost" },
  { key: "gallery", label: "Gallery / corridor", hint: "Wide passage between rooms" },
  { key: "open_area", label: "Open area / terrace", hint: "Lawn or roof terrace" },
  { key: "servant_quarter", label: "Servant quarter", hint: "Separate staff room" },
  { key: "store_room", label: "Store room", hint: "Storage space" },
];

export const DEFAULT_PLOT: PlotInput = {
  plot_area: 2250,
  num_floors: 2,
  bedrooms: 4,
  kitchen: 1,
  bathrooms: 3,
  drawing_room: true,
  dining_room: true,
  garage: false,
  basement: false,
  gallery: false,
  open_area: true,
  servant_quarter: false,
  store_room: false,
  house_style: "modern",
};

/** Layout room_type -> interior-design room_type (null = no interior ideas). */
export function interiorTypeForRoom(t: string): string | null {
  if (t === "master_bedroom" || t === "bedroom") return "bedroom";
  return ["living_room", "kitchen", "bathroom", "drawing_room", "dining_room"].includes(t) ? t : null;
}
