export const dynamic = "force-dynamic";

export async function GET() {
  const endpoint = "https://fiiekkzsrkfjonizubzg.supabase.co/functions/v1/mati-loto-payment-methods";
  try {
    const response = await fetch(endpoint, { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    return Response.json(body, { status: response.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Catalogue de paiement indisponible." }, { status: 502 });
  }
}
