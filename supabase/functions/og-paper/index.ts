// Per-paper Open Graph image generator (1200x630 PNG).
// Public endpoint — no auth required (crawlers fetch it).
import React from "https://esm.sh/react@18.3.1";
import { ImageResponse } from "https://deno.land/x/og_edge@0.0.6/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    if (!slug) {
      return new Response(JSON.stringify({ error: "missing slug" }), {
        status: 400,
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );

    const { data, error } = await supabase
      .from("research_projects")
      .select(`
        title, published_year, venue, type, created_at,
        research_project_authors ( team_members ( name ) )
      `);
    if (error) throw error;

    const paper = (data ?? []).find((p: any) => slugify(p.title) === slug);
    if (!paper) {
      return new Response("not found", { status: 404, headers: corsHeaders });
    }

    const authors: string[] =
      (paper as any).research_project_authors?.map((rpa: any) => rpa.team_members?.name).filter(Boolean) ?? [];
    const year =
      (paper as any).published_year ??
      new Date((paper as any).created_at).getFullYear();
    const venue = (paper as any).venue as string | null;
    const title = (paper as any).title as string;

    // Truncate authors if many
    let authorsLine = authors.join(", ");
    if (authors.length > 6) {
      authorsLine = authors.slice(0, 5).join(", ") + `, +${authors.length - 5} more`;
    }

    const meta = [year, venue].filter(Boolean).join(" · ");
    const titleSize = title.length > 90 ? 56 : title.length > 60 ? 68 : 84;

    const image = new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "72px 80px",
            background:
              "linear-gradient(135deg, #0b1024 0%, #1a2456 45%, #4a1f6e 100%)",
            fontFamily: "sans-serif",
            color: "white",
            position: "relative",
          }}
        >
          {/* Soft glow accents */}
          <div
            style={{
              position: "absolute",
              top: -120,
              right: -120,
              width: 420,
              height: 420,
              borderRadius: 9999,
              background:
                "radial-gradient(circle, rgba(236,72,153,0.35) 0%, rgba(236,72,153,0) 70%)",
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: -160,
              left: -120,
              width: 480,
              height: 480,
              borderRadius: 9999,
              background:
                "radial-gradient(circle, rgba(59,130,246,0.4) 0%, rgba(59,130,246,0) 70%)",
              display: "flex",
            }}
          />

          {/* Top: lab mark */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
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
              }}
            >
              e
            </div>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 600, letterSpacing: 0.5 }}>
              EconLLM Lab
            </div>
            <div style={{ display: "flex", flex: 1 }} />
            <div style={{ display: "flex", fontSize: 18, color: "rgba(255,255,255,0.6)" }}>
              econllm-lab.com
            </div>
          </div>

          {/* Middle: title */}
          <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 1040 }}>
            <div
              style={{
                display: "flex",
                fontSize: titleSize,
                fontWeight: 800,
                lineHeight: 1.05,
                letterSpacing: -1.5,
                background:
                  "linear-gradient(90deg, #93c5fd 0%, #c4b5fd 50%, #f9a8d4 100%)",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {title}
            </div>
          </div>

          {/* Bottom: authors + meta */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {authorsLine && (
              <div
                style={{
                  display: "flex",
                  fontSize: 26,
                  color: "rgba(255,255,255,0.88)",
                  fontWeight: 500,
                }}
              >
                {authorsLine}
              </div>
            )}
            {meta && (
              <div
                style={{
                  display: "flex",
                  fontSize: 20,
                  color: "rgba(255,255,255,0.55)",
                }}
              >
                {meta}
              </div>
            )}
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      },
    );

    // Add cache + CORS headers to the response.
    const headers = new Headers(image.headers);
    headers.set("cache-control", "public, max-age=3600, s-maxage=86400");
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(image.body, { status: 200, headers });
  } catch (e) {
    console.error("og-paper error", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "content-type": "application/json" },
    });
  }
});
