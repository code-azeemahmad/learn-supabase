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
      // SIGN UP
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          throw error;
        }

        console.log("Sign up response:", data);

        setMessage({
          type: "success",
          text: "Account created! Check your email for the confirmation link.",
        });

        setEmail("");
        setPassword("");
      }

      // SIGN IN
      else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (error) {
          throw error;
        }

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
    <div className="min-h-screen bg-[#181818] px-4 py-10 text-gray-200">
      <main className="mx-auto flex w-full max-w-md flex-col items-center">

        {/* Title */}
        <h1 className="mb-8 text-3xl font-bold text-gray-100">
          {isSignUp ? "Sign Up" : "Sign In"}
        </h1>

        {/* Feedback Message */}
        {message && (
          <div
            className={`mb-4 w-full rounded-md border p-3 text-center text-xs ${
              message.type === "error"
                ? "border-red-500/50 bg-red-950/40 text-red-300"
                : "border-emerald-500/50 bg-emerald-950/40 text-emerald-300"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Auth Form */}
        <form
          onSubmit={handleAuth}
          className="flex w-full flex-col items-center space-y-4"
        >
          {/* Email */}
          <div className="relative w-full">
            <label
              className="sr-only"
              htmlFor="email"
            >
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-[#444] bg-[#2a2a2a] px-4 py-2.5 text-sm text-white placeholder-[#777] transition-colors focus:border-[#666] focus:outline-none focus:ring-1 focus:ring-[#666]"
            />
          </div>

          {/* Password */}
          <div className="relative w-full">
            <label
              className="sr-only"
              htmlFor="password"
            >
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              placeholder="Password"
              autoComplete={
                isSignUp ? "new-password" : "current-password"
              }
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-[#444] bg-[#2a2a2a] px-4 py-2.5 text-sm text-white placeholder-[#777] transition-colors focus:border-[#666] focus:outline-none focus:ring-1 focus:ring-[#666]"
            />
          </div>

          {/* Submit */}
          <div className="w-full pb-2 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#2a2a2a] px-6 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#3a3a3a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Processing..."
                : isSignUp
                  ? "Sign Up"
                  : "Sign In"}
            </button>
          </div>

          {/* Switch Mode */}
          <button
            type="button"
            onClick={handleSwitchMode}
            className="rounded-lg bg-[#1a1a1a] px-4 py-2 text-sm font-medium text-[#ccc] transition-colors hover:bg-[#2a2a2a] hover:text-white"
          >
            {isSignUp
              ? "Switch to Sign In"
              : "Switch to Sign Up"}
          </button>
        </form>
      </main>
    </div>
  );
};