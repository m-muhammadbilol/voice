const DEFAULT_ERROR = "Xatolik yuz berdi, keyinroq urinib ko'ring";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const buildUrl = (path) => (API_BASE_URL ? `${API_BASE_URL}${path}` : path);

export async function sendAudio(file, endpoint) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(buildUrl(`/api/${endpoint}`), {
    method: "POST",
    body: formData
  });

  let data = null;
  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || DEFAULT_ERROR);
  }

  return data;
}

export async function sendTextToGemini(text) {
  const response = await fetch(buildUrl("/api/gemini"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });

  let data = null;
  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || DEFAULT_ERROR);
  }

  return data;
}
