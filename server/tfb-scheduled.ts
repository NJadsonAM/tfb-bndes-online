import type { Request, Response } from "express";
import { sdk } from "./_core/sdk";
import { syncOfficialTfb } from "./tfb";

export async function handleTfbScheduledSync(req: Request, res: Response) {
  const timestamp = new Date().toISOString();
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) return res.status(403).json({ error: "cron-only" });

    const synced = await syncOfficialTfb();
    return res.json({ ok: true, quoteDate: synced.quoteDate, synchronizedAt: synced.synchronizedAt });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[TFB scheduled sync]", error);
    return res.status(500).json({
      error: message,
      timestamp,
      context: { path: req.path },
    });
  }
}
