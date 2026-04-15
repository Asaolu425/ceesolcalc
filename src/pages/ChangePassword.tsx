import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ArrowRight, CheckCircle, KeyRound, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import logo from "@/assets/cj-solar-logo.png";

type Step = "request" | "verify" | "newPassword" | "success";

const ChangePassword = () => {
  const [step, setStep] = useState<Step>("request");
  const [otpCode, setOtpCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleRequestCode = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.reauthenticate();
      if (error) throw error;
      setStep("verify");
      toast({ title: "Verification code sent!", description: "Check your email for the 6-digit code." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6) {
      toast({ title: "Enter the full 6-digit code", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: user?.email ?? "",
        token: otpCode,
        type: "email",
      });
      if (error) throw error;
      setStep("newPassword");
      toast({ title: "Identity verified!" });
    } catch (error: any) {
      toast({ title: "Verification failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setStep("success");
      setTimeout(() => navigate("/calculator"), 3000);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background/50 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all duration-200";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <img src={logo} alt="CeeSol" className="h-14 w-14 object-contain" />
            <span className="font-display text-2xl font-bold text-foreground">
              Cee<span className="text-gradient-solar">Sol</span>
            </span>
          </div>
        </div>

        <div className="bg-card/80 backdrop-blur-md rounded-2xl border border-border p-8 shadow-2xl shadow-primary/5">
          <AnimatePresence mode="wait">
            {step === "request" && (
              <motion.div
                key="request"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <ShieldCheck className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h2 className="font-display text-xl font-bold text-foreground mb-2">Change Password</h2>
                <p className="text-sm text-muted-foreground mb-2">
                  For security, we'll send a verification code to
                </p>
                <p className="text-sm font-semibold text-primary mb-6">{user?.email}</p>
                <motion.button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestCode}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-solar text-primary-foreground py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)] transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full" />
                  ) : (
                    <>Send Verification Code <ArrowRight className="w-4 h-4" /></>
                  )}
                </motion.button>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Go back
                </button>
              </motion.div>
            )}

            {step === "verify" && (
              <motion.div
                key="verify"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <KeyRound className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h2 className="font-display text-xl font-bold text-foreground mb-2">Enter Verification Code</h2>
                <p className="text-sm text-muted-foreground mb-1">We sent a 6-digit code to</p>
                <p className="text-sm font-semibold text-primary mb-6">{user?.email}</p>

                <div className="flex justify-center mb-6">
                  <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <motion.button
                  type="button"
                  disabled={loading || otpCode.length !== 6}
                  onClick={handleVerifyOtp}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-gradient-solar text-primary-foreground py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)] transition-all disabled:opacity-50 mb-4"
                >
                  {loading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full" />
                  ) : (
                    <>Verify <ArrowRight className="w-4 h-4" /></>
                  )}
                </motion.button>

                <div className="flex items-center justify-center gap-1 text-sm">
                  <span className="text-muted-foreground">Didn't get the code?</span>
                  <button type="button" onClick={handleRequestCode} disabled={loading} className="text-primary font-semibold hover:underline disabled:opacity-50">
                    Resend
                  </button>
                </div>
                <button type="button" onClick={() => { setStep("request"); setOtpCode(""); }} className="mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors">
                  ← Back
                </button>
              </motion.div>
            )}

            {step === "newPassword" && (
              <motion.div
                key="newPassword"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <h2 className="font-display text-xl font-bold text-foreground mb-2 text-center">Set New Password</h2>
                <p className="text-muted-foreground text-sm text-center mb-6">Enter your new password below</p>
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input type="password" required minLength={6} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input type="password" required minLength={6} maxLength={72} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} placeholder="••••••••" />
                    </div>
                  </div>
                  <motion.button
                    type="submit"
                    disabled={loading}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-gradient-solar text-primary-foreground py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)] transition-all disabled:opacity-50"
                  >
                    {loading ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full" />
                    ) : (
                      <>Update Password <ArrowRight className="w-4 h-4" /></>
                    )}
                  </motion.button>
                </form>
              </motion.div>
            )}

            {step === "success" && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-8"
              >
                <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
                <h2 className="font-display text-xl font-bold text-foreground mb-2">Password Updated!</h2>
                <p className="text-muted-foreground text-sm">Redirecting to calculator...</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default ChangePassword;
