// API de listas: GET (todas las del grupo), POST (crear), PUT (editar la tuya), DELETE (borrar la tuya).
// Se guarda en Netlify Blobs. Cada lista lleva el hash de un token que solo tiene quien la creó.
import { getStore } from "@netlify/blobs";

export const config = { path: "/api/listas" };

const MAX_LISTAS = 80;
const json = (d, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const grupo = (g) => (g || "amigos").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "amigos";
const sha = async (t) => {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(t)));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const url = (v, hosts) => {
  try { const u = new URL(v); return u.protocol === "https:" && hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h)) ? u.href.slice(0, 500) : ""; }
  catch { return ""; }
};
const IMG = ["books.google.com", "googleusercontent.com", "covers.openlibrary.org", "books.googleusercontent.com"];
const LINK = ["books.google.com", "google.com", "google.es", "openlibrary.org", "play.google.com"];

function limpiar(body) {
  const libros = Array.isArray(body?.libros) ? body.libros.slice(0, 40) : [];
  return {
    nombre: str(body?.nombre, 40),
    nota: str(body?.nota, 1200),
    libros: libros.map((b) => ({
      id: str(b?.id, 40) || crypto.randomUUID().slice(0, 8),
      t: str(b?.t, 160), a: str(b?.a, 120), y: str(b?.y, 4), g: str(b?.g, 60),
      s: str(b?.s, 700), p: Number.isFinite(+b?.p) ? Math.max(0, Math.min(9999, Math.round(+b.p))) : 0,
      ed: str(b?.ed, 80), com: str(b?.com, 160),
      img: url(b?.img, IMG), link: url(b?.link, LINK),
    })).filter((b) => b.t),
  };
}
const publico = ({ tokenHash, ...r }) => r;

export default async (req) => {
  const u = new URL(req.url);
  const store = getStore({ name: "amigo-libros", consistency: "strong" });
  const g = grupo(u.searchParams.get("g"));

  if (req.method === "GET") {
    const { blobs } = await store.list({ prefix: g + "/" });
    const recs = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
    return json(recs.filter(Boolean).map(publico).sort((a, b) => a.creado - b.creado));
  }

  const body = await req.json().catch(() => null);
  if (!body) return json({ error: "Cuerpo no válido" }, 400);

  if (req.method === "POST") {
    const datos = limpiar(body);
    if (!datos.nombre) return json({ error: "Falta el nombre" }, 400);
    const { blobs } = await store.list({ prefix: g + "/" });
    if (blobs.length >= MAX_LISTAS) return json({ error: "El grupo está lleno" }, 409);
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const token = crypto.randomUUID();
    const rec = { id, ...datos, creado: Date.now(), ts: Date.now(), tokenHash: await sha(token) };
    await store.setJSON(`${g}/${id}`, rec);
    return json({ token, lista: publico(rec) }, 201);
  }

  const id = str(body.id, 40).replace(/[^a-z0-9]/g, "");
  const key = `${g}/${id}`;
  const rec = id && (await store.get(key, { type: "json" }));
  if (!rec) return json({ error: "No existe" }, 404);
  if (rec.tokenHash !== (await sha(body.token))) return json({ error: "No puedes tocar esta lista" }, 403);

  if (req.method === "PUT") {
    const datos = limpiar(body);
    if (!datos.nombre) return json({ error: "Falta el nombre" }, 400);
    const nuevo = { ...rec, ...datos, ts: Date.now() };
    await store.setJSON(key, nuevo);
    return json({ lista: publico(nuevo) });
  }
  if (req.method === "DELETE") {
    await store.delete(key);
    return json({ ok: true });
  }
  return json({ error: "Método no permitido" }, 405);
};
