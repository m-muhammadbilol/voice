import { Archive, Download, Copy } from "lucide-react";

function formatSum(value) {
  if (typeof value !== "number") return "0";
  return value.toLocaleString("uz-UZ");
}

function formatDate(value) {
  if (!value) return "";
  try {
    const date = new Date(value);
    return date.toLocaleString("uz-UZ", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (err) {
    return value;
  }
}

export default function OrderHistoryPanel({ items, onClear, onExportJson, onExportCsv, onCopyItem }) {
  return (
    <div className="card-strong flex flex-col gap-4 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Buyurtmalar tarixi</h3>
          <p className="text-xs text-muted">Oxirgi {items.length} ta yozuv saqlanmoqda</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="button-outline flex items-center gap-2 rounded-full px-3 py-2 text-xs"
          >
            <Download size={16} />
            JSON eksport
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="button-outline flex items-center gap-2 rounded-full px-3 py-2 text-xs"
          >
            <Download size={16} />
            CSV eksport
          </button>
          <button
            type="button"
            onClick={onClear}
            className="button-outline flex items-center gap-2 rounded-full px-3 py-2 text-xs"
          >
            <Archive size={16} />
            Tarixni tozalash
          </button>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Hali tarix yo'q</p>
      ) : (
        <div className="flex max-h-[340px] flex-col gap-3 overflow-y-auto pr-1">
          {items.map((item) => {
            const summary = item.summary || {};
            const tableId = summary.tableId ?? "0";
            const statusLabel = summary.statusLabel || "Noma'lum";
            const orderTotal = typeof summary.orderTotal === "number" ? summary.orderTotal : 0;

            return (
              <div key={item.id} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">{formatDate(item.createdAt)}</p>
                  <p className="text-xs text-muted">Manba: {item.sourceLabel || "Noma'lum"}</p>
                </div>
                <p className="text-sm font-semibold">
                  Stol {tableId} · {statusLabel} · {formatSum(orderTotal)} so'm
                </p>
                <p className="text-xs text-muted">{item.transcript || "Matn topilmadi"}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onCopyItem(item)}
                    className="button-outline flex items-center gap-2 rounded-full px-3 py-1.5 text-xs"
                  >
                    <Copy size={14} />
                    JSONni nusxalash
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
