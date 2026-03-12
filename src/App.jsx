import { useEffect, useState } from "react";
import { FileAudio, MessageSquare } from "lucide-react";
import AppShell from "./app/AppShell.jsx";
import AudioRecorder from "./components/AudioRecorder.jsx";
import AudioUploader from "./components/AudioUploader.jsx";
import TranscriptPanel from "./components/TranscriptPanel.jsx";
import OrderResultPanel from "./components/OrderResultPanel.jsx";
import OrderHistoryPanel from "./components/OrderHistoryPanel.jsx";
import LoadingAnimation from "./components/LoadingAnimation.jsx";
import useAudioRecorder from "./hooks/useAudioRecorder.js";
import { sendAudio, sendTextToGemini } from "./lib/api.js";
import { validateAudioFile } from "./utils/file.js";
import { addHistoryEntry, clearHistory, loadHistory } from "./utils/history.js";

const DEFAULT_ERROR = "Xatolik yuz berdi, keyinroq urinib ko'ring";
const STATUS_LABELS = {
  ordering: "Buyurtma olinmoqda",
  preparing: "Tayyorlanmoqda",
  done: "Tayyor",
  cancelled: "Bekor qilindi"
};
const SOURCE_LABELS = {
  record: "Ovoz yozuvi",
  upload: "Yuklangan audio",
  text: "Matn"
};

const createId = () => `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

const buildSummary = (order) => {
  const tables = order?.tables || {};
  const tableId = Object.keys(tables)[0] || "0";
  const table = tables[tableId] || {};
  const items = Array.isArray(table.items) ? table.items : [];
  const computedTotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 1;
    const price = Number(item.price) || 0;
    const total = Number(item.total) || quantity * price;
    return sum + total;
  }, 0);
  const orderTotal = Number(table.order_total) || computedTotal;
  const status = table.status || "ordering";

  return {
    tableId,
    status,
    statusLabel: STATUS_LABELS[status] || status,
    orderTotal,
    itemsCount: items.length
  };
};

const buildHistoryEntry = ({ transcription, order, source }) => {
  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    source: source || "record",
    sourceLabel: SOURCE_LABELS[source] || "Noma'lum",
    transcript: transcription || "",
    order: order || null,
    summary: buildSummary(order)
  };
};

const toCsvValue = (value) => {
  if (value === null || value === undefined) return "";
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
};

const buildHistoryCsv = (items) => {
  const header = [
    "id",
    "vaqt",
    "manba",
    "stol",
    "holat",
    "item_nomi",
    "soni",
    "narx",
    "total",
    "order_total",
    "matn"
  ].join(",");
  const rows = [header];

  items.forEach((entry) => {
    const tables = entry.order?.tables || {};
    const tableId = entry.summary?.tableId || Object.keys(tables)[0] || "0";
    const table = tables[tableId] || {};
    const itemList = Array.isArray(table.items) ? table.items : [];
    const orderTotal = entry.summary?.orderTotal ?? table.order_total ?? 0;

    if (itemList.length === 0) {
      rows.push(
        [
          entry.id,
          entry.createdAt,
          entry.sourceLabel,
          tableId,
          entry.summary?.statusLabel || table.status || "",
          "",
          "",
          "",
          "",
          orderTotal,
          entry.transcript
        ]
          .map(toCsvValue)
          .join(",")
      );
    } else {
      itemList.forEach((item) => {
        rows.push(
          [
            entry.id,
            entry.createdAt,
            entry.sourceLabel,
            tableId,
            entry.summary?.statusLabel || table.status || "",
            item.name || "",
            item.quantity ?? "",
            item.price ?? "",
            item.total ?? "",
            orderTotal,
            entry.transcript
          ]
            .map(toCsvValue)
            .join(",")
        );
      });
    }
  });

  return rows.join("\n");
};

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const [status, setStatus] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [notice, setNotice] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioLabel, setAudioLabel] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [pendingEndpoint, setPendingEndpoint] = useState("");
  const [pendingSource, setPendingSource] = useState("");
  const [textInput, setTextInput] = useState("");

  const { isRecording, audioBlob, error: micError, start, stop, reset, clearError } = useAudioRecorder();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    const saved = loadHistory();
    setHistory(saved);
  }, []);

  useEffect(() => {
    if (micError) {
      setError(micError);
      clearError();
    }
  }, [micError, clearError]);

  const setPreview = (file, label, endpoint, source) => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setAudioLabel(label);
    setPendingFile(file);
    setPendingEndpoint(endpoint);
    setPendingSource(source);
  };

  useEffect(() => {
    if (audioBlob) {
      const file = new File([audioBlob], `ovoz-${Date.now()}.webm`, {
        type: audioBlob.type || "audio/webm"
      });
      setPreview(file, "Ovoz yozuvi", "record", "record");
      reset();
    }
  }, [audioBlob, reset]);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const isProcessing = status === "processing";
  const canSend = Boolean(pendingFile) && !isProcessing;
  const canSendText = textInput.trim().length > 0 && !isProcessing;
  const statusLabel = isProcessing
    ? "Ishlanmoqda"
    : pendingFile
      ? "Yuborishga tayyor"
      : "Audio tanlang";

  const handleAudioSend = async (file, endpoint, source) => {
    const validation = validateAudioFile(file);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setError("");
    setWarning("");
    setNotice("");
    setStatus("processing");

    try {
      const data = await sendAudio(file, endpoint);
      setTranscript(data?.transcription || "");
      setOrder(data?.order || null);

      if (data?.warning) {
        setWarning(data.warning);
      }

      if (data?.transcription || data?.order) {
        const entry = buildHistoryEntry({
          transcription: data?.transcription || "",
          order: data?.order || null,
          source
        });
        setHistory((prev) => addHistoryEntry(entry, prev));
      }
    } catch (err) {
      setError(err?.message || DEFAULT_ERROR);
    } finally {
      setStatus("idle");
    }
  };

  const handleTextSend = async () => {
    const text = textInput.trim();
    if (!text) {
      setNotice("Matn kiriting");
      setTimeout(() => setNotice(""), 2000);
      return;
    }

    setError("");
    setWarning("");
    setNotice("");
    setStatus("processing");

    try {
      const data = await sendTextToGemini(text);
      setTranscript(data?.transcription || text);
      setOrder(data?.order || null);

      if (data?.warning) {
        setWarning(data.warning);
      }

      if (data?.transcription || data?.order) {
        const entry = buildHistoryEntry({
          transcription: data?.transcription || text,
          order: data?.order || null,
          source: "text"
        });
        setHistory((prev) => addHistoryEntry(entry, prev));
      }

      setTextInput("");
    } catch (err) {
      setError(err?.message || DEFAULT_ERROR);
    } finally {
      setStatus("idle");
    }
  };

  const handleFileSelect = (file) => {
    setPreview(file, "Yuklangan audio", "upload", "upload");
  };

  const handleSendClick = () => {
    if (!pendingFile) {
      setNotice("Yuborish uchun audio tanlang");
      setTimeout(() => setNotice(""), 2500);
      return;
    }

    handleAudioSend(pendingFile, pendingEndpoint || "upload", pendingSource || "upload");
  };

  const handleClearAudio = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl("");
    setAudioLabel("");
    setPendingFile(null);
    setPendingEndpoint("");
    setPendingSource("");
  };

  const handleCopy = async (value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Nusxalandi");
      setTimeout(() => setNotice(""), 2000);
    } catch (err) {
      setNotice("Nusxalash uchun ruxsat berilmadi");
      setTimeout(() => setNotice(""), 2000);
    }
  };

  const handleDownload = (value, filename) => {
    if (!value) return;
    const blob = new Blob([value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportHistoryJson = () => {
    if (history.length === 0) {
      setNotice("Tarix bo'sh");
      return;
    }
    handleDownload(JSON.stringify(history, null, 2), "buyurtmalar-tarixi.json");
  };

  const handleExportHistoryCsv = () => {
    if (history.length === 0) {
      setNotice("Tarix bo'sh");
      return;
    }
    handleDownload(buildHistoryCsv(history), "buyurtmalar-tarixi.csv");
  };

  const handleClearHistory = () => {
    const ok = window.confirm("Tarixni tozalashni xohlaysizmi?");
    if (!ok) return;
    clearHistory();
    setHistory([]);
    setNotice("Tarix tozalandi");
  };

  const handleCopyHistoryItem = (item) => {
    if (!item?.order) return;
    handleCopy(JSON.stringify(item.order, null, 2));
  };

  return (
    <AppShell isDark={isDark} onToggleTheme={() => setIsDark((prev) => !prev)}>
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="card-surface rounded-3xl p-6">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center gap-2">
                <AudioRecorder
                  isRecording={isRecording}
                  onStart={start}
                  onStop={stop}
                  disabled={isProcessing}
                />
                <p className="text-xs text-muted">Mikrofondan foydalanish uchun ruxsat so'raladi</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <AudioUploader onFileSelect={handleFileSelect} disabled={isProcessing} />
                <div className="card-strong flex flex-col items-center justify-center gap-2 rounded-2xl p-4 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border">
                    <FileAudio size={22} />
                  </div>
                  <p className="text-sm font-semibold">Holat</p>
                  <p className="text-xs text-muted">{statusLabel}</p>
                  {notice && <p className="text-xs font-semibold">{notice}</p>}
                </div>
              </div>

              {audioUrl && (
                <div className="card-strong flex flex-col gap-3 rounded-2xl p-4">
                  <p className="text-xs text-muted">{audioLabel}</p>
                  <audio controls src={audioUrl} className="w-full" />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSendClick}
                      disabled={!canSend}
                      className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                        canSend ? "button-accent" : "button-outline opacity-60"
                      }`}
                    >
                      Yuborish
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAudio}
                      className="button-outline rounded-full px-5 py-2 text-sm"
                    >
                      Tozalash
                    </button>
                  </div>
                </div>
              )}

              <div className="card-strong flex flex-col gap-3 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <MessageSquare size={18} />
                  Matnni bevosita yuborish
                </div>
                <textarea
                  value={textInput}
                  onChange={(event) => setTextInput(event.target.value)}
                  rows={3}
                  placeholder="Masalan: 5-stolga 2 ta lavash va 1 ta choy"
                  className="w-full rounded-xl border bg-transparent p-3 text-sm focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleTextSend}
                    disabled={!canSendText}
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                      canSendText ? "button-accent" : "button-outline opacity-60"
                    }`}
                  >
                    Matnni yuborish
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextInput("")}
                    className="button-outline rounded-full px-5 py-2 text-sm"
                  >
                    Tozalash
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="card-surface flex items-center justify-between rounded-3xl p-5">
            <div>
              <p className="text-sm font-semibold">Jarayon holati</p>
              <p className="text-xs text-muted">Transkripsiya va buyurtma tahlili</p>
            </div>
            {isProcessing ? <LoadingAnimation label="Ishlanmoqda" /> : <p className="text-sm">Tayyor</p>}
          </div>

          {warning && (
            <div className="rounded-2xl border border-blue-400/40 bg-blue-100/50 p-4 text-sm text-blue-900">
              {warning}
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-200/40 p-4 text-sm text-amber-900">
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <TranscriptPanel
            text={transcript}
            onCopy={() => handleCopy(transcript)}
            onDownload={() => handleDownload(transcript, "transkripsiya.txt")}
          />
          <OrderResultPanel
            order={order}
            onCopy={() => handleCopy(order ? JSON.stringify(order, null, 2) : "")}
            onDownload={() =>
              handleDownload(order ? JSON.stringify(order, null, 2) : "", "buyurtma.json")
            }
          />
          <OrderHistoryPanel
            items={history}
            onClear={handleClearHistory}
            onExportJson={handleExportHistoryJson}
            onExportCsv={handleExportHistoryCsv}
            onCopyItem={handleCopyHistoryItem}
          />
        </div>
      </div>
    </AppShell>
  );
}







