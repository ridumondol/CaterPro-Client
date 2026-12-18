import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

type AuthHandlers = ReturnType<typeof toNextJsHandler>;

let handlers: AuthHandlers | null = null;

function getHandlers(): AuthHandlers {
  if (!handlers) {
    handlers = toNextJsHandler(getAuth().handler);
  }
  return handlers;
}

export async function GET(request: Request) {
  return getHandlers().GET(request);
}

export async function POST(request: Request) {
  return getHandlers().POST(request);
}

export async function PUT(request: Request) {
  return getHandlers().PUT(request);
}

export async function PATCH(request: Request) {
  return getHandlers().PATCH(request);
}

export async function DELETE(request: Request) {
  return getHandlers().DELETE(request);
}
