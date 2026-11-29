/** Server-side access to the FastAPI backend (Domexa AI). */
export const BACKEND_URL = (process.env.BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

/** Frontend path -> FastAPI path. Only these are reachable (allow-list). */
export const POST_ROUTES: Record<string, string> = {
  "generate-layout": "/api/generate-layout",
  "recommend-materials": "/api/recommend-materials",
  "estimate-cost": "/api/estimate-cost",
  "interior-design": "/api/interior-design",
  chatbot: "/api/chatbot",
  "export-pdf": "/api/export-pdf",
};

export const GET_ROUTES: Record<string, string> = {
  prices: "/api/prices",
  health: "/health",
};
