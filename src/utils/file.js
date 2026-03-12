export const MAX_FILE_SIZE = 15 * 1024 * 1024;

const ALLOWED_TYPES = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/m4a", "audio/webm"];
const ALLOWED_EXT = ["mp3", "wav", "m4a", "webm"];

export function validateAudioFile(file) {
  if (!file) {
    return { ok: false, error: "Fayl topilmadi" };
  }

  const ext = file.name?.split(".").pop()?.toLowerCase();
  const validType = ALLOWED_TYPES.includes(file.type) || (ext && ALLOWED_EXT.includes(ext));

  if (!validType) {
    return { ok: false, error: "Faqat mp3, wav, m4a, webm formatlari qo'llab-quvvatlanadi" };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { ok: false, error: "Fayl hajmi juda katta" };
  }

  return { ok: true, error: "" };
}
