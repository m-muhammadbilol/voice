const DEFAULT_ERROR = "Xatolik yuz berdi, keyinroq urinib ko'ring";

export async function sendAudio(file, endpoint) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`/api/${endpoint}`, {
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
  const response = await fetch("/api/gemini", {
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
