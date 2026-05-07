import { createServerFn } from "@tanstack/react-start";

const GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4";
const SHEET_ID = "19AtiA6Fq4Il9YXBcPXypIa0MEiAgvIQSaQ9w-aqu5ic";

export const fetchSheetGames = createServerFn({ method: "POST" })
  .inputValidator((d: { tab: string }) => d)
  .handler(async ({ data }) => {
    const lov = process.env.LOVABLE_API_KEY;
    const key = process.env.GOOGLE_SHEETS_API_KEY;
    if (!lov || !key) {
      return { ok: false as const, error: "Google Sheets is not connected. Ask the admin to link it." };
    }
    const url = new URL(`${GATEWAY}/spreadsheets/${SHEET_ID}/values:batchGet`);
    url.searchParams.append("ranges", `${data.tab}!A1:Z500`);
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": key },
    });
    if (!r.ok) {
      return { ok: false as const, error: `Sheets fetch failed [${r.status}]` };
    }
    const j = (await r.json()) as { valueRanges?: Array<{ values?: string[][] }> };
    const rows = j.valueRanges?.[0]?.values ?? [];
    return { ok: true as const, rows };
  });
