import type {
  Budget, ChatMessage, CostResult, ExportResponse, InteriorBudget, InteriorResponse, LayoutResponse,
  MaterialResult, PlotInput, PriceResult, ProjectDTO, ChatSummary,
} from "@/types";

/** Every failure becomes plain language + whether "Try again" makes sense. */
export class ApiError extends Error {
  constructor(message: string, public retryable = true) {
    super(message);
  }
}

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init.headers } });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("No internet connection, or the app server is not running.");
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON reply */
  }
  if (res.ok) return body as T;
  const b = (body ?? {}) as { error?: string; detail?: unknown };
  if (res.status === 401) throw new ApiError("Your session expired. Please sign in again.", false);
  if (res.status === 422) throw new ApiError("The server did not accept some of the values. Please review your inputs.", false);
  const detail = b.error ?? (typeof b.detail === "string" ? b.detail : "");
  throw new ApiError(detail || `The server hit a problem (code ${res.status}). Please try again.`);
}

export const toMessage = (e: unknown) => (e instanceof ApiError ? e.message : "Something unexpected happened. Please try again.");

const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  call<T>(`/api/backend/${path}`, { method: "POST", body: JSON.stringify(body), signal });

/** Typed calls to the FastAPI backend, through our authenticated proxy. */
export const backend = {
  health: (signal?: AbortSignal) => call<Record<string, unknown>>("/api/backend/health", { signal }),
  prices: (city: string, signal?: AbortSignal) => call<PriceResult>(`/api/backend/prices?city=${city}`, { signal }),
  layout: async (plot: PlotInput, signal?: AbortSignal) => {
    const r = await post<LayoutResponse>("generate-layout", plot, signal);
    if (!r.layout_data?.floors?.length) throw new ApiError("The server returned an empty layout. Please try again.");
    return r.layout_data;
  },
  materials: (p: { plot_area: number; num_floors: number; budget_range: Budget; city: string }, signal?: AbortSignal) =>
    post<MaterialResult>("recommend-materials", p, signal),
  cost: (plot: PlotInput, budget: Budget, city: string, signal?: AbortSignal) =>
    post<CostResult>(
      "estimate-cost",
      { plot_area: plot.plot_area, num_floors: plot.num_floors, budget_range: budget, city, include_basement: plot.basement, include_garage: plot.garage },
      signal,
    ),
  /** The backend answers HTTP 200 with {success:false, error} when generation fails. */
  interior: async (
    p: { room_type: string; room_size: number; style_preference: string; budget: InteriorBudget; city: string; generate_image: boolean },
    signal?: AbortSignal,
  ) => {
    const r = await post<InteriorResponse>("interior-design", p, signal);
    if (!r.success || !r.data) throw new ApiError(r.error || "The design could not be generated. Please try again.");
    return r.data;
  },
  /** `history` must NOT include `message`: the backend appends it itself. */
  chat: async (message: string, history: ChatMessage[], city: string, signal?: AbortSignal) => {
    const r = await post<{ response?: string }>(
      "chatbot",
      { message, conversation_history: history.map(({ role, content }) => ({ role, content })), city },
      signal,
    );
    const text = (r.response ?? "").trim();
    if (!text) throw new ApiError("The assistant sent an empty answer. Please ask again.");
    return text;
  },
  exportPdf: (
    p: { project_name: string; owner_name: string; plot: PlotInput; cost: CostResult },
    signal?: AbortSignal,
  ) =>
    post<ExportResponse>(
      "export-pdf",
      {
        project_name: p.project_name.trim() || "My House Plan",
        owner_name: p.owner_name.trim(),
        plot_area: p.plot.plot_area,
        num_floors: p.plot.num_floors,
        bedrooms: p.plot.bedrooms,
        bathrooms: p.plot.bathrooms,
        budget_range: p.cost.budget_range,
        total_cost: p.cost.total_cost,
        grey_structure_cost: p.cost.grey_structure_cost,
        finishing_cost: p.cost.finishing_cost,
        labor_cost: p.cost.labor_cost,
      },
      signal,
    ),
};

/** Saved projects (MongoDB through Mongoose). */
export const projectsApi = {
  list: () => call<{ projects: ProjectDTO[] }>("/api/projects").then((r) => r.projects),
  get: (id: string) => call<{ project: ProjectDTO }>(`/api/projects/${id}`).then((r) => r.project),
  create: (p: Partial<ProjectDTO>) => call<{ project: ProjectDTO }>("/api/projects", { method: "POST", body: JSON.stringify(p) }).then((r) => r.project),
  update: (id: string, p: Partial<ProjectDTO>) =>
    call<{ project: ProjectDTO }>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(p) }).then((r) => r.project),
  remove: (id: string) => call<{ ok: boolean; project: ProjectDTO }>(`/api/projects/${id}`, { method: "DELETE" }).then((r) => r.project),
};

/** Saved conversations (MongoDB through Mongoose). The streaming itself is POST /api/chat. */
export const chatsApi = {
  list: () => call<{ chats: ChatSummary[] }>("/api/chats").then((r) => r.chats),
  get: (id: string) =>
    call<{ chat: { id: string; title: string; messages: ChatMessage[] } }>(`/api/chats/${id}`).then((r) => r.chat),
  rename: (id: string, title: string) =>
    call<{ chat: ChatSummary }>(`/api/chats/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }).then((r) => r.chat),
  remove: (id: string) => call<{ ok: boolean }>(`/api/chats/${id}`, { method: "DELETE" }),
};