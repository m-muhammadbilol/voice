import { motion } from "framer-motion";
import MicButton from "./MicButton.jsx";

export default function AudioRecorder({ isRecording, onStart, onStop, disabled }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <MicButton
        isRecording={isRecording}
        onClick={isRecording ? onStop : onStart}
        disabled={disabled}
      />
      <motion.p
        className="text-sm text-muted"
        animate={{ opacity: isRecording ? [0.5, 1, 0.5] : 1 }}
        transition={{ duration: 1.2, repeat: isRecording ? Infinity : 0 }}
      >
        {isRecording ? "Yozishni to'xtatish uchun bosing" : "Yozishni boshlash uchun bosing"}
      </motion.p>
    </div>
  );
}

