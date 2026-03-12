import { Copy, Download, FileText } from "lucide-react";

export default function TranscriptPanel({ text, onCopy, onDownload }) {
  return (
    <div className="card-strong flex h-full flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <FileText size={18} />
        <h3 className="text-sm font-semibold">Matnli transkripsiya</h3>
      </div>
      <div className="min-h-[140px] whitespace-pre-wrap rounded-xl border bg-transparent p-3 text-sm">
        {text || "Hali matn yo'q"}
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCopy}
          className="button-outline flex items-center gap-2 rounded-full px-4 py-2 text-xs"
        >
          <Copy size={16} />
          Nusxalash
        </button>
        <button
          type="button"
          onClick={onDownload}
          className="button-outline flex items-center gap-2 rounded-full px-4 py-2 text-xs"
        >
          <Download size={16} />
          Matnni yuklab olish
        </button>
      </div>
    </div>
  );
}
