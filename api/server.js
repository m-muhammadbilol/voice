import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import { Blob } from "buffer";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

const STT_ENDPOINT = "https://uzbekvoice.ai/api/v1/stt";
const STT_TOKEN =
  process.env.UZBEKVOICE_TOKEN ||
  "34571af4-cf83-4617-808a-2c18f8feacbd:d6562351-37b1-4fd7-8b01-2859b21ab3cf";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

const MENU_ITEMS = [
  { name: "lavash", price: 25000 },
  { name: "shaurma", price: 23000 },
  { name: "burger", price: 28000 },
  { name: "hot-dog", price: 18000 },
  { name: "osh", price: 35000 },
  { name: "manti", price: 30000 },
  { name: "somsa", price: 12000 },
  { name: "shashlik", price: 22000 },
  { name: "salat achchiq", price: 16000 },
  { name: "salat olivye", price: 20000 },
  { name: "non", price: 4000 },
  { name: "choy", price: 6000 },
  { name: "cola", price: 12000 },
  { name: "fanta", price: 12000 },
  { name: "suv", price: 5000 }
];

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/webm"
]);
const ALLOWED_EXT = new Set(["mp3", "wav", "m4a", "webm"]);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE }
});

const errorMessage = "Xatolik yuz berdi, keyinroq urinib ko'ring";

const isAllowedFile = (file) => {
  if (!file) return false;
  const ext = file.originalname?.split(".").pop()?.toLowerCase();
  return ALLOWED_TYPES.has(file.mimetype) || (ext && ALLOWED_EXT.has(ext));
};

const safeJsonParse = (rawText) => {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch (err) {
    const start = rawText.indexOf("{");
    const end = rawText.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(rawText.slice(start, end + 1));
      } catch (innerErr) {
        return null;
      }
    }
    return null;
  }
};

const readErrorMessage = async (response) => {
  try {
    const text = await response.text();
    const trimmed = (text || "").trim();
    if (!trimmed) return errorMessage;
    try {
      const parsed = JSON.parse(trimmed);
      return parsed?.error || parsed?.message || errorMessage;
    } catch (err) {
      return trimmed;
    }
  } catch (err) {
    return errorMessage;
  }
};

const parseSttResponse = async (response) => {
  const raw = await response.text();
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return { text: "", raw: raw || "" };
  }

  try {
    const data = JSON.parse(trimmed);
    const text = (data?.text || data?.transcript || data?.transcription || "").trim();
    return { text, raw: data };
  } catch (err) {
    if (/<(!doctype|html)/i.test(trimmed)) {
      throw new Error("UzbekVoiceAI javobi noto'g'ri formatda");
    }
    return { text: trimmed, raw: trimmed };
  }
};

const mapGeminiError = (err) => {
  const message = err?.message || "";
  const lower = message.toLowerCase();

  if (
    lower.includes("api key") ||
    lower.includes("permission") ||
    lower.includes("unauthorized") ||
    lower.includes("forbidden")
  ) {
    return "Gemini API kaliti noto'g'ri yoki ruxsat yo'q";
  }

  if (
    lower.includes("quota") ||
    lower.includes("rate") ||
    lower.includes("resource exhausted") ||
    lower.includes("limit")
  ) {
    return "Gemini so'rov limiti tugadi";
  }

  return message ? `Gemini xatosi: ${message}` : "Gemini xizmati vaqtincha ishlamadi";
};

const transcribeAudio = async (file) => {
  const sendWithField = async (fieldName) => {
    const formData = new FormData();
    const blob = new Blob([file.buffer], { type: file.mimetype || "audio/webm" });
    formData.append(fieldName, blob, file.originalname || "audio.webm");

    let response;
    try {
      response = await fetch(STT_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${STT_TOKEN}`
        },
        body: formData
      });
    } catch (err) {
      throw new Error("UzbekVoiceAI xizmati bilan bog'lanib bo'lmadi");
    }

    if (!response.ok) {
      throw new Error(await readErrorMessage(response));
    }

    return await parseSttResponse(response);
  };

  let primary = null;
  let primaryError = null;

  try {
    primary = await sendWithField("file");
  } catch (err) {
    primaryError = err;
  }

  if (primary?.text) {
    return primary;
  }

  let fallback = null;
  let fallbackError = null;

  try {
    fallback = await sendWithField("audio");
  } catch (err) {
    fallbackError = err;
  }

  if (fallback) {
    return fallback;
  }

  throw fallbackError || primaryError || new Error(errorMessage);
};

const formatMenuList = () => MENU_ITEMS.map((item) => `- ${item.name}: ${item.price}`).join("\n");

const buildGeminiPrompt = (text) => {
  return `Siz restoran ofitsiantisiz. Foydalanuvchi buyurtmasini aniq JSON formatida tuzing.

Matn: "${text}"

Menyu va narxlar:
${formatMenuList()}

Qoidalar:
- Faqat JSON qaytaring, boshqa izoh yozmang.
- JSON tuzilmasi quyidagicha bo'lsin:
{
  "tables": {
    "5": {
      "status": "ordering",
      "items": [
        {"name": "lavash", "quantity": 3, "price": 25000, "total": 75000}
      ],
      "order_total": 75000
    }
  },
  "kitchen_queue": []
}
- Agar stol raqami aytilmagan bo'lsa, "0" dan foydalaning.
- Agar taom menyuda bo'lsa va narx aytilmagan bo'lsa, menyudagi narxni oling.
- Foydalanuvchi narx aytgan bo'lsa, aynan o'sha narxni ishlating.
- Agar narx topilmasa 0 yozing.
- Miqdor aytilmagan bo'lsa 1 deb oling.
- Har bir item uchun total = quantity * price.
- order_total barcha item total yig'indisi bo'lsin.
- Item nomlari kichik harflarda yozilsin.
`;
};

const requestGemini = async (text) => {
  if (!GEMINI_API_KEY || !ai) {
    throw new Error("Gemini API kaliti topilmadi");
  }

  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildGeminiPrompt(text)
    });
  } catch (err) {
    throw new Error(mapGeminiError(err));
  }

  const rawText = response?.text || "";
  const parsed = safeJsonParse(rawText);

  if (!parsed) {
    throw new Error("Gemini javobi JSON formatida emas");
  }

  return parsed;
};

const handleAudioFlow = async (req, res) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "Fayl topilmadi" });
  }

  if (!isAllowedFile(file)) {
    return res.status(400).json({
      error: "Faqat mp3, wav, m4a, webm formatlari qo'llab-quvvatlanadi"
    });
  }

  try {
    const { text } = await transcribeAudio(file);
    if (!text) {
      return res.json({
        transcription: "",
        order: null,
        warning: "Matn topilmadi, iltimos ovozni aniqroq ayting"
      });
    }

    let order = null;
    let warning = "";

    try {
      order = await requestGemini(text);
    } catch (err) {
      warning = err?.message || "Gemini xizmati vaqtincha ishlamadi";
    }

    return res.json({ transcription: text, order, warning });
  } catch (err) {
    const message = err?.message || errorMessage;
    return res.status(500).json({ error: message });
  }
};

app.get("/api/health", (req, res) => {
  return res.json({
    ok: true,
    geminiKey: Boolean(GEMINI_API_KEY),
    sttToken: Boolean(STT_TOKEN),
    model: GEMINI_MODEL,
    time: new Date().toISOString()
  });
});

app.get("/api/gemini", (req, res) => {
  return res.status(405).json({ error: "Faqat POST so'rovi qo'llab-quvvatlanadi" });
});

app.post("/api/record", upload.single("file"), handleAudioFlow);
app.post("/api/upload", upload.single("file"), handleAudioFlow);

app.post("/api/gemini", async (req, res) => {
  const text = req.body?.text?.trim();
  if (!text) {
    return res.status(400).json({ error: "Matn yuborilmadi" });
  }

  if (!GEMINI_API_KEY) {
    return res.json({
      transcription: text,
      order: null,
      warning: "Gemini API kaliti topilmadi, faqat matn qaytarildi"
    });
  }

  try {
    const order = await requestGemini(text);
    return res.json({ transcription: text, order });
  } catch (err) {
    return res.json({
      transcription: text,
      order: null,
      warning: err?.message || "Gemini xizmati vaqtincha ishlamadi"
    });
  }
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Fayl hajmi juda katta" });
    }
  }

  return res.status(500).json({ error: errorMessage });
});

app.listen(PORT, () => {
  console.log(`Server ishga tushdi: ${PORT}`);
});
