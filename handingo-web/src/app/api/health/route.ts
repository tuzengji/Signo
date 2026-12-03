export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    {
      app: "handingo",
      status: "ok",
      localPreview: (process.env.HANDINGO_LOCAL_PREVIEW ?? process.env.SIGNO_LOCAL_PREVIEW) === "1",
      lanAccess: (process.env.HANDINGO_LAN_ACCESS ?? process.env.SIGNO_LAN_ACCESS) === "1",
      instance: process.env.HANDINGO_INSTANCE_ID ?? process.env.SIGNO_INSTANCE_ID ?? null,
      mode: process.env.NODE_ENV,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
