import { NextRequest } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth, ensureBetterAuthTables } from "@/lib/betterAuth";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

export async function GET(req: NextRequest) {
  await ensureBetterAuthTables();
  return handlers.GET(req);
}

export async function POST(req: NextRequest) {
  await ensureBetterAuthTables();
  return handlers.POST(req);
}

export async function PATCH(req: NextRequest) {
  await ensureBetterAuthTables();
  return handlers.PATCH(req);
}

export async function PUT(req: NextRequest) {
  await ensureBetterAuthTables();
  return handlers.PUT(req);
}

export async function DELETE(req: NextRequest) {
  await ensureBetterAuthTables();
  return handlers.DELETE(req);
}
