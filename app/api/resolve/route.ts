import { z } from "zod";
import { resolve } from "@/lib/engine";

const Input = z.object({ invoiceId: z.string().regex(/^\d{10}$/), engine: z.enum(["auto", "claude", "rules"]).default("auto") });

export async function POST(request: Request) {
  const body = Input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const r = await resolve(body.data.invoiceId, body.data.engine);
  if (!r) return Response.json({ error: "Invoice not found or not blocked" }, { status: 404 });
  return Response.json(r);
}
