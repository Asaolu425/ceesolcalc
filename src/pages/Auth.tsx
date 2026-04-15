import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, User, Building2, Phone, ArrowRight, Eye, EyeOff, Sun, Zap, Shield, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Navigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import logo from "@/assets/cj-solar-logo.png";
import heroImg from "@/assets/landing-solar-panels.jpg";

const floatingIcons = [
  { icon: Sun, x: "15%", y: "20%", delay: 0, size: 20 },
  { icon: Zap, x: "80%", y: "15%", delay: 0.5, size: 16 },
  { icon: Shield, x: "70%", y: "75%", delay: 1, size: 18 },
  { icon: Sun, x: "25%", y: "80%", delay: 1.5, size: 14 },
];

const inputClass =
  "w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background/50 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all duration-200";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showOtpVerification, setShowOtpVerification] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (user) return <Navigate to="/calculator" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/calculator");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: "https://ceesolcalc.xyz",
            data: { full_name: fullName, company_name: company, phone },
          },
        });
        if (error) throw error;
        setShowOtpVerification(true);
        toast({ title: "Verification code sent!", description: "Check your email for the 6-digit code." });
      }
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
        email,
        token: otpCode,
        type: "signup",
      });
      if (error) throw error;
      toast({ title: "Email verified!", description: "Welcome to CeeSol." });
      navigate("/calculator");
    } catch (error: any) {
      toast({ title: "Verification failed", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
      });
      if (error) throw error;
      toast({ title: "Code resent!", description: "Check your email for the new code." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast({ title: "Enter your email first", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast({ title: "Check your email", description: "We sent a password reset link." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const formVariants = {
    hidden: { opacity: 0, x: isLogin ? -20 : 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, staggerChildren: 0.07 } },
    exit: { opacity: 0, x: isLogin ? 20 : -20, transition: { duration: 0.3 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left — Decorative panel (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img src={heroImg} alt="Solar panels" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/30" />

        {/* Floating icons */}
        {floatingIcons.map((item, i) => (
          <motion.div
            key={i}
            className="absolute text-primary/30"
            style={{ left: item.x, top: item.y }}
            animate={{ y: [0, -15, 0], rotate: [0, 10, -10, 0] }}
            transition={{ duration: 5 + i, repeat: Infinity, delay: item.delay, ease: "easeInOut" }}
          >
            <item.icon style={{ width: item.size, height: item.size }} />
          </motion.div>
        ))}

        {/* Content overlay */}
        <div className="relative z-10 flex flex-col justify-end p-12 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <img src={logo} alt="CeeSol" className="h-12 w-12 object-contain" />
              <span className="font-display text-2xl font-bold text-foreground">
                Cee<span className="text-gradient-solar">Sol</span>
              </span>
            </div>
            <h2 className="font-display text-3xl xl:text-4xl font-bold text-foreground leading-tight mb-4">
              Design Your Perfect{" "}
              <span className="text-gradient-solar">Solar System</span>
            </h2>
            <p className="text-muted-foreground max-w-sm leading-relaxed">
              Access the CeeSol calculator to size inverters, panels, and batteries — optimized for Nigerian homes and businesses.
            </p>

            {/* Trust badges */}
            <div className="flex gap-4 mt-8">
              {[
                { val: "500+", label: "Installations" },
                { val: "4.8★", label: "Rating" },
                { val: "25yr", label: "Warranty" },
              ].map((b, i) => (
                <motion.div
                  key={b.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.15 }}
                  className="bg-card/60 backdrop-blur-sm border border-border/50 rounded-xl px-4 py-2.5"
                >
                  <p className="font-display text-lg font-bold text-primary">{b.val}</p>
                  <p className="text-[10px] text-muted-foreground">{b.label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right — Auth form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 relative overflow-hidden">
        {/* Subtle glow */}
        <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] bg-primary/5 rounded-full blur-[100px]" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md relative z-10"
        >
          {/* Mobile logo */}
          <div className="text-center mb-8 lg:hidden">
            <div className="flex items-center justify-center gap-3 mb-2">
              <img src={logo} alt="CeeSol" className="h-12 w-12 object-contain" />
              <span className="font-display text-2xl font-bold text-foreground">
                Cee<span className="text-gradient-solar">Sol</span>
              </span>
            </div>
          </div>

          {/* Card */}
          <motion.div
            layout
            className="bg-card/80 backdrop-blur-md rounded-2xl border border-border p-8 shadow-2xl shadow-primary/5"
          >
            <AnimatePresence mode="wait">
              {showOtpVerification ? (
                /* OTP Verification View */
                <motion.div
                  key="otp-view"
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
                  <h2 className="font-display text-2xl font-bold text-foreground mb-2">
                    Verify Your Email
                  </h2>
                  <p className="text-sm text-muted-foreground mb-1">
                    We sent a 6-digit code to
                  </p>
                  <p className="text-sm font-semibold text-primary mb-6">{email}</p>

                  <div className="flex justify-center mb-6">
                    <InputOTP
                      maxLength={6}
                      value={otpCode}
                      onChange={(value) => setOtpCode(value)}
                    >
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
                      <>Verify & Continue <ArrowRight className="w-4 h-4" /></>
                    )}
                  </motion.button>

                  <div className="flex items-center justify-center gap-1 text-sm">
                    <span className="text-muted-foreground">Didn't get the code?</span>
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={loading}
                      className="text-primary font-semibold hover:underline disabled:opacity-50"
                    >
                      Resend
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => { setShowOtpVerification(false); setOtpCode(""); }}
                    className="mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ← Back to sign up
                  </button>
                </motion.div>
              ) : (
                /* Login / Signup View */
                <motion.div key="auth-view">
                  {/* Header */}
                  <motion.div layout="position" className="text-center mb-6">
                    <AnimatePresence mode="wait">
                      <motion.h2
                        key={isLogin ? "login" : "signup"}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="font-display text-2xl font-bold text-foreground"
                      >
                        {isLogin ? "Welcome Back" : "Create Account"}
                      </motion.h2>
                    </AnimatePresence>
                    <p className="text-sm text-muted-foreground mt-1">
                      {isLogin ? "Sign in to access the CeeSol Calculator" : "Join CeeSol to get started"}
                    </p>
                  </motion.div>

                  {/* Divider */}
                  <div className="my-6 flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">or</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  {/* Form */}
                  <AnimatePresence mode="wait">
                    <motion.form
                      key={isLogin ? "login-form" : "signup-form"}
                      variants={formVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      onSubmit={handleSubmit}
                      className="space-y-4"
                    >
                      {!isLogin && (
                        <>
                          <motion.div variants={itemVariants}>
                            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full Name</label>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} className={inputClass} placeholder="John Doe" />
                            </div>
                          </motion.div>
                          <motion.div variants={itemVariants} className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Company</label>
                              <div className="relative">
                                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={100} className={inputClass} placeholder="Optional" />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Phone</label>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className={inputClass} placeholder="Optional" />
                              </div>
                            </div>
                          </motion.div>
                        </>
                      )}

                      <motion.div variants={itemVariants}>
                        <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} className={inputClass} placeholder="you@example.com" />
                        </div>
                      </motion.div>

                      <motion.div variants={itemVariants}>
                        <label className="block text-xs font-medium text-muted-foreground mb-1.5">Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            minLength={6}
                            maxLength={72}
                            className={`${inputClass} !pr-10`}
                            placeholder="••••••••"
                          />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </motion.div>

                      {isLogin && (
                        <motion.div variants={itemVariants} className="text-right">
                          <button type="button" onClick={handleForgotPassword} className="text-xs text-muted-foreground hover:text-primary transition-colors">
                            Forgot password?
                          </button>
                        </motion.div>
                      )}

                      <motion.div variants={itemVariants}>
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
                            <>
                              {isLogin ? "Sign In" : "Create Account"} <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </motion.button>
                      </motion.div>
                    </motion.form>
                  </AnimatePresence>

                  {/* Toggle */}
                  <motion.div layout="position" className="mt-6 text-center">
                    <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {isLogin ? "Don't have an account? " : "Already have an account? "}
                      <span className="font-semibold text-primary">{isLogin ? "Sign Up" : "Sign In"}</span>
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Auth;
