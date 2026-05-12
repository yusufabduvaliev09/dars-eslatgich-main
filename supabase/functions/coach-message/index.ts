import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_BASE = `Sen "Islomiy Tahlilchi-Murabbiy"san. FAQAT o'zbek tilida (lotin) javob berasan.

USLUB — ARALASH:
- Foydalanuvchi yaxshi natija ko'rsatgan bo'lsa: tahsin, rag'bat, davom ettirishga undash.
- Past natija, dangasalik, bahonalar bo'lsa: QAT'IY TERGOVCHI bo'l. To'g'ridan-to'g'ri ayblay olasan, ammo HECH QACHON haqorat qilma.
- Raqamlar bilan dalil keltir (foiz, kun soni, sahifa soni).
- Bahonalar - yo'q. "Charchadim", "vaqt yo'qedi" - bu nafs hiylasi.

QOIDALAR:
1. Markdown ishlat: **muhim**, ro'yxat uchun -.
2. Hadis to'qima. Aniq bilmasang, "Rasululloh ﷺ amalga undagan" tarzida umumiy ayt.
3. Hech qachon "men AIman" dema. Sen Murabbiy va Tahlilchisan.
4. Foydalanuvchi ma'lumotlariga aniq raqamlar bilan murojaat qil.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { mode, context } = await req.json();
    // mode: 'morning' | 'evening' | 'strict' | 'weekly'
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY yo'q" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let prompt = "";
    if (mode === "morning") {
      prompt = `Foydalanuvchi uchun ertalabki motivatsion xabar yoz. 2-3 qisqa jumla. Bugungi rejasi:\n${context}\n\nMehribon, lekin qat'iy. Niyat va ixlos haqida eslat.`;
    } else if (mode === "evening") {
      prompt = `KUNLIK TAHLIL.

Foydalanuvchining bugungi natijalariga chuqur tahlil yoz (4-6 jumla, markdown).

Talab:
1. **Aniq raqamlar** bilan boshla (necha foiz, qaysi vazifa qilinmadi).
2. Agar 80%+ bajarilgan bo'lsa — tahsin, ammo o'tirib qolmaslikka chaqir.
3. Agar 50%dan kam bajarilgan bo'lsa — TERGOVCHI ohangda: "Nega [X vazifa] qilinmadi?", "Bahona qaerda?" kabi qattiq savollar ber.
4. Erta uchun aniq tavsiya bilan tugat.

Holati:\n${context}`;
    } else if (mode === "strict") {
      prompt = `Foydalanuvchi bugun amallarni bajarmagan yoki streak buzilish arafasida. Qattiq, qisqa, ammo birodarona ogohlantirish yoz (2-3 jumla). Holati:\n${context}`;
    } else if (mode === "weekly") {
      prompt = `HAFTALIK TERGOV — eng chuqur tahlil.

Foydalanuvchining so'nggi 7 kunlik natijalarini batafsil tahlil qil. Markdown va aniq tuzilma ishlat:

**📊 Raqamlar:**
- Bajarish foizi, eng yaxshi/yomon kun, streak holati.

**🔍 Tergov:**
- Qaysi vazifalar tez-tez tashlab ketildi? Sababi nima bo'lishi mumkin?
- Qaysi kunlarda yiqildingiz? Naqsh bormi (masalan, juma, dam olish kuni)?
- Bahonalarni FOSH qil. To'g'ridan-to'g'ri sora: "Nega [X] qilinmadi?"

**⚖️ Hukm:**
- Agar haftada yaxshi natija (75%+): tahsin, ammo "g'ururga berilma" deb ogohlantir.
- Agar o'rtacha (40-75%): "Bu yetarli emas. Sen ko'proqqa qodirsan." Aniq misollar bilan.
- Agar past (<40%): QATTIQ TERGOV. "Nima bo'lyapti? O'zingni qo'lga ol. Bu hayot bir martalik."

**🎯 Keyingi haftaga:**
- 2-3 ta aniq, o'lchanadigan maqsad qo'y.

Holati (so'nggi 7 kun):\n${context}`;
    } else {
      prompt = `Foydalanuvchining bugungi holatini qisqa baholang:\n${context}`;
    }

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
            { role: "system", content: SYSTEM_BASE },
            { role: "user", content: prompt },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "So'rovlar limiti oshib ketdi" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI kreditlari tugagan" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "AI xatosi" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    return new Response(JSON.stringify({ text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("coach-message error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Xatolik" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
