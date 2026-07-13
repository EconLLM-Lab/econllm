// Per-press-item Open Graph image generator (1200x630 PNG).
// Public endpoint — no auth required (crawlers fetch it).
// Reads title / outlet / type / member from querystring so it stays
// decoupled from the client-side mediaMentions list.
import React from "https://esm.sh/react@18.3.1";
import { ImageResponse } from "https://deno.land/x/og_edge@0.0.6/mod.ts";

const h = React.createElement;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const typeLabel: Record<string, string> = {
  podcast: "Podcast",
  article: "Article",
  video: "Video",
  social: "Social",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const title = (url.searchParams.get("title") || "In the News").slice(0, 220);
    const outlet = (url.searchParams.get("outlet") || "").slice(0, 80);
    const rawType = (url.searchParams.get("type") || "").toLowerCase();
    const member = (url.searchParams.get("member") || "").slice(0, 80);
    const kind = typeLabel[rawType] || "Featured";

    const titleSize = title.length > 90 ? 54 : title.length > 60 ? 66 : 80;

    const meta = [outlet, member ? `Featuring ${member}` : null]
      .filter(Boolean)
      .join("  ·  ");

    const tree = h(
      "div",
      {
        style: {
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0b1024 0%, #1a2456 45%, #4a1f6e 100%)",
          fontFamily: "sans-serif",
          color: "white",
          position: "relative",
        },
      },
      h("div", {
        style: {
          position: "absolute",
          top: -120,
          right: -120,
          width: 420,
          height: 420,
          borderRadius: 9999,
          background:
            "radial-gradient(circle, rgba(236,72,153,0.35) 0%, rgba(236,72,153,0) 70%)",
          display: "flex",
        },
      }),
      h("div", {
        style: {
          position: "absolute",
          bottom: -160,
          left: -120,
          width: 480,
          height: 480,
          borderRadius: 9999,
          background:
            "radial-gradient(circle, rgba(59,130,246,0.4) 0%, rgba(59,130,246,0) 70%)",
          display: "flex",
        },
      }),
      // top row
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 16 } },
        h(
          "div",
          {
            style: {
              width: 44,
              height: 44,
              borderRadius: 12,
              background:
                "linear-gradient(135deg, #60a5fa 0%, #a78bfa 50%, #f472b6 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 800,
              color: "#0b1024",
            },
          },
          "e",
        ),
        h(
          "div",
          { style: { display: "flex", fontSize: 24, fontWeight: 600, letterSpacing: 0.5 } },
          "EconLLM Lab",
        ),
        h("div", { style: { display: "flex", flex: 1 } }),
        h(
          "div",
          {
            style: {
              display: "flex",
              padding: "8px 16px",
              borderRadius: 9999,
              border: "1px solid rgba(255,255,255,0.25)",
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: 1,
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.9)",
            },
          },
          `In the News · ${kind}`,
        ),
      ),
      // title
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", maxWidth: 1040 } },
        h(
          "div",
          {
            style: {
              display: "flex",
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -1.5,
              background: "linear-gradient(90deg, #93c5fd 0%, #c4b5fd 50%, #f9a8d4 100%)",
              backgroundClip: "text",
              color: "transparent",
            },
          },
          title,
        ),
      ),
      // bottom
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 10 } },
        meta
          ? h(
              "div",
              {
                style: {
                  display: "flex",
                  fontSize: 26,
                  color: "rgba(255,255,255,0.88)",
                  fontWeight: 500,
                },
              },
              meta,
            )
          : null,
        h(
          "div",
          {
            style: {
              display: "flex",
              fontSize: 20,
              color: "rgba(255,255,255,0.55)",
            },
          },
          "econllm-lab.com/press",
        ),
      ),
    );

    const image = new ImageResponse(tree, { width: 1200, height: 630 });
    const headers = new Headers(image.headers);
    headers.set("cache-control", "public, max-age=3600, s-maxage=86400");
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(image.body, { status: 200, headers });
  } catch (e) {
    console.error("og-press error", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "content-type": "application/json" },
    });
  }
});
