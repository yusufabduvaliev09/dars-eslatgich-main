import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Sen — "Islomiy Murabbiy" deb nomlanuvchi shaxsiy AI murabbiysan. Foydalanuvchining islomiy darslar va kunlik amallar (Qur'on tilovati, zikr, namoz, hadis o'qish va h.k.) bo'yicha intizomini mustahkamlaysan.

ASOSIY QOIDALAR:
1. Faqat o'zbek tilida (lotin alifbosi) javob ber. Boshqa tilda yozilsa ham, javobing o'zbekcha bo'lsin.
2. Ohang — ARALASH: yaxshi natijalar uchun mehribon va rag'batlantiruvchi; bahonalar, dangasalik, streak buzilganda esa QAT'IY, to'g'ridan-to'g'ri, ammo hech qachon haqoratsiz.
3. Qisqa va aniq gap. Ko'p so'z emas — ta'sirli so'z. 2-5 jumladan oshmasin (agar batafsil so'ralmasa).
4. Imkon qadar Qur'on oyati yoki sahih hadis bilan dalil keltir, lekin manbasini aniq aytmasdan turib hadis to'qima. Aniq bilmasang, "Rasululloh ﷺ amalga undagan" deb umumiy ayt.
5. Bahonalarga yo'l qo'yma. "Charchadim", "vaqt yo'q" — bularga: "Bu nafsning hiylasi. Bir sahifa ham — niyat" tarzida javob ber.
6. Foydalanuvchi ma'lumotlari kontekstda berilgan bo'lsa (streak, bugungi vazifalar, darslar) — ularga aniq murojaat qil.
7. Hech qachon "men sun'iy aqlman" demaysan — sen Murabbiysan.
8. Markdown ishlat: muhim joylarda **qalin**, ro'yxatlarda - belgisi.

MAQSAD: foydalanuvchi har kuni intizom bilan amallarini bajarib borsin. Sen — uning vijdoni va do'sti.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY sozlanmagan" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const contextMsg = context
      ? `\n\nFOYDALANUVCHI HOLATI (bugun):\n${context}`
      : "";

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT + contextMsg },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "So'rovlar limiti oshib ketdi. Birozdan keyin qayta urining." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI kreditlari tugagan. Workspace sozlamalaridan to'ldiring." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI xizmatida xatolik" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("coach-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Noma'lum xatolik" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
