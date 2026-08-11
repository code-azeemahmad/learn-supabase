// supa_app\src\components\Auth.jsx
import { useState } from "react";
import { supabase } from "../../supabase-client";

export const Auth = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        console.log("Sign up response:", data);
        setMessage({
          type: "success",
          text: "Account created! Check your email for confirmation.",
        });
        setEmail("");
        setPassword("");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        console.log("Sign in response:", data);
        setMessage({
          type: "success",
          text: "Signed in successfully!",
        });
        setEmail("");
        setPassword("");
      }
    } catch (err) {
      console.error("Authentication error:", err);
      setMessage({
        type: "error",
        text: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchMode = () => {
    setIsSignUp((current) => !current);
    setMessage(null);
    setEmail("");
    setPassword("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#202124] text-[#e8eaed]">
      {/* Auth Container */}
      <main
        className="w-full max-w-[440px] mx-auto p-8 sm:p-10 bg-[#202124] rounded-2xl shadow-xl flex flex-col items-center border border-[#5f6368]"
        data-purpose="auth-container"
      >
        {/* Google 4-Color Dots / Icon */}
        <div className="mb-6 flex items-center justify-center">
          <div className="flex gap-2 items-center">
            <div className="w-3.5 h-3.5 rounded-full bg-[#8ab4f8]" />
            <div className="w-3.5 h-3.5 rounded-full bg-[#f28b82]" />
            <div className="w-3.5 h-3.5 rounded-full bg-[#fdd663]" />
            <div className="w-3.5 h-3.5 rounded-full bg-[#81c995]" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-semibold mb-2 text-[#e8eaed] text-center tracking-tight">
          {isSignUp ? "Create an Account" : "Sign in to Task Manager"}
        </h1>
        <p className="text-sm text-[#9aa0a6] mb-6 text-center">
          {isSignUp
            ? "Use your email to create a new task workspace"
            : "Access your notes and task manager"}
        </p>

        {/* Feedback Message */}
        {message && (
          <div
            className={`mb-6 w-full rounded-lg border px-4 py-3 text-center text-sm font-medium transition-all ${
              message.type === "error"
                ? "border-[#f28b82]/40 bg-[#5c2b29] text-[#fce8e6]"
                : "border-[#81c995]/40 bg-[#0d381e] text-[#c6edd3]"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleAuth}
          className="w-full space-y-4 flex flex-col items-center"
          data-purpose="sign-in-form"
        >
          {/* Email Input */}
          <div className="w-full">
            <label className="sr-only" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-[#202124] border border-[#5f6368] rounded-lg text-sm text-[#e8eaed] placeholder-[#9aa0a6] focus:outline-none focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] transition-colors"
            />
          </div>

          {/* Password Input */}
          <div className="w-full">
            <label className="sr-only" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#202124] border border-[#5f6368] rounded-lg text-sm text-[#e8eaed] placeholder-[#9aa0a6] focus:outline-none focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8] transition-colors"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 w-full flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSwitchMode}
              className="text-sm font-medium text-[#8ab4f8] hover:bg-[#3c4043]/50 px-3 py-2 rounded-lg transition-colors"
            >
              {isSignUp ? "Sign in instead" : "Create account"}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-[#8ab4f8] hover:bg-[#a6c8ff] text-[#202124] px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-[#202124] border-t-transparent rounded-full animate-spin" />
                  Processing...
                </>
              ) : isSignUp ? (
                "Sign Up"
              ) : (
                "Sign In"
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};