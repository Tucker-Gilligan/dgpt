import { env } from "cloudflare:workers";
import hosting from "../.openai/hosting.json";
import environments from "../environments.json";
import { defaultContent, normalizeContent, type SiteContent } from "./site-content";

// Identity is compiled into each deployment. A query string or Host header can
// never turn a production request into a QA request or set the upstream URL.
export const isQA = hosting.project_id === environments.qa.projectId;
export const contentKey = "public-site";
type Snapshot = { content: SiteContent; revision: number };

export async function readLocal(db: D1Database): Promise<Snapshot> {
  const row = await db.prepare("SELECT value, revision FROM site_content WHERE key = ?")
    .bind(contentKey).first<{ value: string; revision: number }>();
  if (!row) throw new Error("No saved content. Do not publish placeholders.");
  const value = JSON.parse(row.value);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid saved content.");
  return { content: normalizeContent(value), revision: row.revision };
}

async function readPublished(): Promise<Snapshot> {
  // Public GET only. Never forward a visitor's cookies, password, query, or body.
  const response = await fetch(environments.production.url + "/api/content", {
    method: "GET", credentials: "omit", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  const version = response.headers.get("X-Content-Revision");
  if (!response.ok || !version || !Number.isSafeInteger(Number(version)) || Number(version) < 0) {
    throw new Error("Published version is unavailable.");
  }
  const value = await response.json() as Partial<SiteContent>;
  // Accept the previous production schema during QA review. Only genuinely
  // new fields may acquire defaults. Never fill a broken response with old copy.
  if (!value || Object.entries(defaultContent).some(([key, item]) =>
    typeof item === "string" && !(key === "dryNeedlingAnswer" && !Object.hasOwn(value, key)) &&
    typeof value[key as keyof SiteContent] !== "string"
  ) || !Array.isArray(value.services) || !value.services.length ||
    value.services.some(s => !s || [s.number, s.title, s.detail].some(field => typeof field !== "string")) ||
    new Set(value.services.map(s => s.number)).size !== value.services.length ||
    Object.keys(defaultContent.layoutOrder).some(group => !Array.isArray(value.layoutOrder?.[group as keyof SiteContent["layoutOrder"]]))
  ) throw new Error("Published content is incomplete.");
  const content = normalizeContent(value);
  for (const group of Object.keys(content.layoutOrder) as (keyof SiteContent["layoutOrder"])[]) {
    if (value.layoutOrder![group].some((id, index) => content.layoutOrder[group][index] !== id)) {
      throw new Error("Published layout is incompatible.");
    }
  }
  return { content, revision: Number(version) };
}

export function readPublic(draft = false): Promise<Snapshot> {
  if (isQA && !draft) return readPublished();
  const db = (env as unknown as { DB?: D1Database }).DB;
  if (!db) throw new Error("Content storage is unavailable.");
  return readLocal(db);
}
