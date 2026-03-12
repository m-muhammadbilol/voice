import { Upload } from "lucide-react";

export default function AudioUploader({ onFileSelect, disabled }) {
  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelect(file);
      event.target.value = "";
    }
  };

  return (
    <label className={`card-strong flex cursor-pointer flex-col items-center gap-3 rounded-2xl p-5 text-center transition ${
      disabled ? "opacity-50 pointer-events-none" : "hover:translate-y-[-2px]"
    }`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-full border">
        <Upload size={22} />
      </div>
      <div>
        <p className="text-sm font-semibold">Audio fayl yuklash</p>
        <p className="text-xs text-muted">mp3, wav, m4a, webm</p>
      </div>
      <input
        type="file"
        accept=".mp3,.wav,.m4a,.webm,audio/*"
        className="hidden"
        disabled={disabled}
        onChange={handleChange}
      />
    </label>
  );
}

