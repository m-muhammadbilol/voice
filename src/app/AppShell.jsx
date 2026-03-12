import { Moon, Sun } from "lucide-react";

export default function AppShell({ children, isDark, onToggleTheme }) {
  return (
    <div className="min-h-screen">
      <header className="px-4 pt-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 rounded-3xl border border-transparent bg-transparent">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted">Ovozli buyurtma markazi</p>
              <h1 className="title-font text-3xl font-semibold sm:text-4xl">
                Ovoz orqali buyurtma qabul qilish
              </h1>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="button-outline flex items-center gap-2 rounded-full px-4 py-2 text-sm"
              aria-label="Mavzuni almashtirish"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              <span>{isDark ? "Yorug' rejim" : "Qorong'i rejim"}</span>
            </button>
          </div>
          <p className="max-w-2xl text-muted">
            Buyurtmani ayting yoki audio fayl yuklang. Tizim matnni chiqaradi va oshxonaga yuboriladigan
            buyurtma JSON natijasini tayyorlaydi.
          </p>
        </div>
      </header>
      <main className="px-4 pb-16 pt-8">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
