import { motion } from "framer-motion";
import { Mic, Square } from "lucide-react";

export default function MicButton({ isRecording, onClick, disabled }) {
  return (
    <div className="relative flex items-center justify-center">
      {isRecording && (
        <motion.div
          className="absolute h-40 w-40 rounded-full border border-dashed"
          animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0.1, 0.6] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`relative flex h-32 w-32 items-center justify-center rounded-full border text-lg font-semibold transition ${
          isRecording ? "button-accent glow" : "card-strong"
        } ${disabled ? "opacity-50" : "hover:scale-[1.02]"}`}
        whileTap={{ scale: 0.95 }}
      >
        {isRecording ? <Square size={42} /> : <Mic size={42} />}
      </motion.button>
    </div>
  );
}

