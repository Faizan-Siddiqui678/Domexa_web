import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Next.js 16: this file replaces middleware.ts (same Clerk code).
const isProtected = createRouteMatcher([
  "/dashboard(.*)",
  "/project(.*)",
  "/floor-plan(.*)",
  "/materials(.*)",
  "/cost(.*)",
  "/interior(.*)",
  "/assistant(.*)",
  "/export(.*)",
  "/api/projects(.*)",
  "/api/chat(.*)", // also covers /api/chats
  "/api/backend(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};