import { Copy, Download, Braces } from "lucide-react";

export default function OrderResultPanel({ order, onCopy, onDownload }) {
  const pretty = order ? JSON.stringify(order, null, 2) : "";

  return (
    <div className="card-strong flex h-full flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <Braces size={18} />
        <h3 className="text-sm font-semibold">AI JSON natijasi</h3>
      </div>
      <pre className="min-h-[180px] overflow-x-auto rounded-xl border bg-transparent p-3 text-xs">
        {pretty || "Hali natija yo'q"}
      </pre>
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
          JSONni yuklab olish
        </button>
      </div>
    </div>
  );
}
