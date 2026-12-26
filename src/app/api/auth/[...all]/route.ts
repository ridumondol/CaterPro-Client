import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { createAuthHandlerCache } from "@/lib/auth-handler-cache";

const authHandlerCache = createAuthHandlerCache(getAuth, (auth) =>
  toNextJsHandler(auth.handler),
);

async function getHandlers() {
  return authHandlerCache.getHandlers();
}

export async function GET(request: Request) {
  const handlers = await getHandlers();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  const handlers = await getHandlers();
  return handlers.POST(request);
}

export async function PUT(request: Request) {
  const handlers = await getHandlers();
  return handlers.PUT(request);
}

export async function PATCH(request: Request) {
  const handlers = await getHandlers();
  return handlers.PATCH(request);
}

export async function DELETE(request: Request) {
  const handlers = await getHandlers();
  return handlers.DELETE(request);
}
