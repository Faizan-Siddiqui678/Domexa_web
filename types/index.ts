// Shapes below were verified against the live FastAPI responses (backend_final).

export type Budget = "economy" | "standard" | "premium";
export type InteriorBudget = "economy" | "standard" | "luxury";
export type City = "lahore" | "karachi" | "islamabad";
export type HouseStyle = "modern" | "traditional" | "minimalist" | "luxury";

/** Request body of POST /api/generate-layout (PlotInputRequest). */
export interface PlotInput {
  plot_area: number;
  num_floors: number;
  bedrooms: number;
  kitchen: number;
  bathrooms: number;
  drawing_room: boolean;
  dining_room: boolean;
  garage: boolean;
  basement: boolean;
  gallery: boolean;
  open_area: boolean;
  servant_quarter: boolean;
  store_room: boolean;
  house_style: HouseStyle;
}

export interface Room {
  room_id: string;
  room_name: string;
  room_type: string;
  x: number;
  y: number;
  width: number;
  length: number;
  area_sqft: number;
}
export interface Floor {
  floor_number: number;
  floor_name: string;
  floor_area: number;
  rooms: Room[];
  svg: string;
}
export interface LayoutData {
  plot_width: number;
  plot_length: number;
  total_floors: number;
  total_covered_area: number;
  total_open_area: number;
  total_rooms: number;
  floors: Floor[];
  recommendations: string[];
  vastu_notes: string[];
}
export interface LayoutResponse {
  layout_data: LayoutData;
}

export interface LiveRates {
  cement_per_bag_pkr?: number;
  steel_per_kg_pkr?: number;
  brick_per_piece_pkr?: number;
  cement_pkr_per_bag?: number;
  steel_pkr_per_kg?: number;
  brick_pkr_per_piece?: number;
  source?: string;
  scraped_at?: string;
}

export interface MaterialItem {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  brand: string;
  unit_price_pkr: number;
  total_price_pkr: number;
  note: string;
}
export interface MaterialResult {
  materials: MaterialItem[];
  total_estimated_cost: number;
  summary: Record<string, number>;
  climate_advice: string;
  budget_label: string;
  live_rates?: LiveRates;
}

export interface CostResult {
  plot_area: number;
  num_floors: number;
  total_built_area: number;
  grey_structure_cost: number;
  finishing_cost: number;
  labor_cost: number;
  total_cost: number;
  cost_per_sqft: number;
  budget_range: string; // backend normalises to low / medium / high
  cost_summary: {
    grey_structure_pct: number;
    finishing_pct: number;
    labour_pct: number;
    contingency_10pct: number;
    total_with_contingency: number;
  };
  material_breakdown: Record<string, string | number>;
  live_rates_used?: LiveRates;
  timeline: Record<string, string>;
  notes: string[];
}

export interface Swatch {
  color?: string;
  hex?: string;
  paint_brand?: string;
  paint_name?: string;
  pkr_price?: string;
}
export interface FurnitureItem {
  item: string;
  description?: string;
  dimensions?: string;
  placement?: string;
  priority?: string;
  local_brand?: string;
  pkr_price_range?: string;
  material?: string;
}
export interface InteriorDesign {
  room_type: string;
  style: string;
  design_theme?: string;
  color_scheme?: {
    primary_wall?: Swatch;
    accent_wall?: Swatch;
    ceiling?: Swatch;
    trim?: Swatch;
    mood?: string;
  };
  furniture?: FurnitureItem[];
  flooring?: Record<string, unknown>;
  lighting?: Record<string, unknown>;
  ceiling?: Record<string, unknown>;
  windows_doors?: Record<string, unknown>;
  ac_placement?: string;
  special_features?: string[];
  design_tips?: string[];
  estimated_cost?: Record<string, unknown>;
  image_base64?: string | null;
  image_error?: string | null;
}
export interface InteriorResponse {
  success: boolean;
  data?: InteriorDesign;
  error?: string;
}

export interface PriceResult {
  city: string;
  prices: Record<string, { average?: number }>;
  source_label?: string;
  scraped_at?: string;
  warning?: string | null;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
  /** the answer was cut short because the user pressed Stop */
  stopped?: boolean;
  /** still arriving */
  streaming?: boolean;
  /** what the assistant has done so far ("Checking today's Lahore prices", ...) */
  steps?: string[];
}

/** One row of the chat history list. */
export interface ChatSummary {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: string;
}

export interface ExportResponse {
  pdf_base64: string;
  filename: string;
}

/** What the browser receives for a saved project (Mongoose toClient()). */
export interface ProjectDTO {
  id: string;
  name: string;
  city: City;
  budget: Budget;
  plot: PlotInput;
  totalCost: number | null;
  hasLayout: boolean;
  layout?: LayoutData | null;
  createdAt: string;
  updatedAt: string;
}