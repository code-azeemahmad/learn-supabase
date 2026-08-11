// supa_app/src/App.jsx
import { useState, useEffect } from "react";
import { supabase } from "../supabase-client.js";
import TaskManager from "./components/TaskManager";
import { Auth } from "./components/Auth";

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-outline-variant border-t-primary rounded-full animate-spin" />
        <p className="text-on-surface-variant text-sm font-medium">Loading application...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {session ? <TaskManager /> : <Auth />}
    </div>
  );
}

