import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, AlertCircle, Smartphone } from "lucide-react";

interface OTPVerificationProps {
  email: string;
  onVerified: () => void;
  onBack: () => void;
}

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;
const MAX_ATTEMPTS = 3;

const OTPVerification = ({ email, onVerified, onBack }: OTPVerificationProps) => {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN);
  const [attempts, setAttempts] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => setResendTimer((p) => p - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleChange = useCallback(
    (index: number, value: string) => {
      if (!/^\d*$/.test(value)) return;
      setError("");
      const newOtp = [...otp];
      newOtp[index] = value.slice(-1);
      setOtp(newOtp);
      if (value && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
    },
    [otp]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent) => {
      if (e.key === "Backspace" && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
    },
    [otp]
  );

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    const newOtp = Array(OTP_LENGTH).fill("");
    pastedData.split("").forEach((char, i) => (newOtp[i] = char));
    setOtp(newOtp);
    inputRefs.current[Math.min(pastedData.length, OTP_LENGTH - 1)]?.focus();
  }, []);

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit code");
      return;
    }

    if (attempts >= MAX_ATTEMPTS) {
      setError("Maximum attempts exceeded. Please request a new code.");
      return;
    }

    setIsVerifying(true);
    setError("");

    setTimeout(() => {
      if (code === "000000") {
        setAttempts((p) => p + 1);
        setError(`Invalid OTP. ${MAX_ATTEMPTS - attempts - 1} attempt(s) remaining.`);
        setIsVerifying(false);
      } else {
        setIsVerifying(false);
        onVerified();
      }
    }, 1500);
  };

  const handleResend = () => {
    setResendTimer(RESEND_COOLDOWN);
    setOtp(Array(OTP_LENGTH).fill(""));
    setError("");
    setAttempts(0);
    inputRefs.current[0]?.focus();
  };

  const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + "•".repeat(Math.max(b.length, 3)) + c);

  const formatTime = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return min > 0 ? `${min}:${sec.toString().padStart(2, "0")}` : `${sec}s`;
  };

  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-2xl p-8 shadow-2xl">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-white/40 hover:text-white/70 text-xs mb-6 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to login
      </button>

      {/* Icon */}
      <div className="flex justify-center mb-6">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center"
        >
          <Smartphone className="w-7 h-7 text-accent" />
        </motion.div>
      </div>

      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Two-Factor Authentication</h2>
        <p className="text-white/40 text-sm">
          Enter the 6-digit code sent to
          <br />
          <span className="text-white/60 font-medium">{maskedEmail}</span>
        </p>
      </div>

      {/* OTP Inputs */}
      <div className="flex justify-center gap-3 mb-6" onPaste={handlePaste}>
        {otp.map((digit, index) => (
          <motion.input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`w-14 h-16 text-center text-xl font-bold rounded-xl bg-white/[0.06] border text-white placeholder:text-white/20 focus:outline-none transition-all duration-300 ${
              error
                ? "border-destructive/50 focus:border-destructive/70"
                : digit
                ? "border-accent/40 bg-accent/5"
                : "border-white/10 focus:border-accent/50 focus:ring-1 focus:ring-accent/30"
            }`}
          />
        ))}
      </div>

      {/* Error */}
      {error && (
        <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 text-destructive text-xs mb-4">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </motion.div>
      )}

      {/* Verify Button */}
      <Button
        onClick={handleVerify}
        disabled={isVerifying || otp.join("").length !== OTP_LENGTH || attempts >= MAX_ATTEMPTS}
        className="w-full h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold text-sm tracking-wide shadow-lg shadow-accent/20 transition-all duration-300 disabled:opacity-40"
      >
        {isVerifying ? (
          <span className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Verifying...
          </span>
        ) : (
          "Verify & Continue"
        )}
      </Button>

      {/* Resend */}
      <div className="text-center mt-5">
        {resendTimer > 0 ? (
          <p className="text-white/30 text-xs">
            Resend code in <span className="text-accent/70 font-semibold tabular-nums">{formatTime(resendTimer)}</span>
          </p>
        ) : (
          <button onClick={handleResend} className="text-accent/80 hover:text-accent text-xs font-medium transition-colors">
            Resend Code
          </button>
        )}
      </div>

      {/* Expiry info */}
      <div className="mt-6 pt-5 border-t border-white/[0.06] flex items-center justify-between">
        <p className="text-white/20 text-[11px]">Code expires in 5 minutes</p>
        <p className="text-white/20 text-[11px]">
          Attempts: <span className="text-white/40">{attempts}/{MAX_ATTEMPTS}</span>
        </p>
      </div>
    </div>
  );
};

export default OTPVerification;
