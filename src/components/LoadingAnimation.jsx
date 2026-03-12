import { motion } from "framer-motion";

export default function LoadingAnimation({ label = "Ishlanmoqda" }) {
  const bars = [0, 1, 2, 3];

  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <div className="flex items-end gap-1">
        {bars.map((bar) => (
          <motion.span
            key={bar}
            className="block h-3 w-1 rounded-full bg-current"
            animate={{ height: [8, 18, 8] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: bar * 0.12 }}
          />
        ))}
      </div>
      <span>{label}</span>
    </div>
  );
}
