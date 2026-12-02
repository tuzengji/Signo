export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    {
      app: "signo",
      status: "ok",
      localPreview: process.env.SIGNO_LOCAL_PREVIEW === "1",
      lanAccess: process.env.SIGNO_LAN_ACCESS === "1",
      instance: process.env.SIGNO_INSTANCE_ID ?? null,
      mode: process.env.NODE_ENV,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
