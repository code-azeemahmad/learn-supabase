// supa_app\src\components\TaskManager.jsx
import { useState, useEffect } from "react";
import { supabase } from '../../supabase-client'

export default function TaskManager() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---------- fetchTasks defined BEFORE useEffect ----------
  const fetchTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setTasks(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---------- useEffect ----------
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTasks();
  }, []);

  // ---------- Handlers ----------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);

    try {
      if (editingId) {
        const { error } = await supabase
          .from("tasks")
          .update({ title, description })
          .eq("id", editingId);
        if (error) throw error;
        setTasks(
          tasks.map((task) =>
            task.id === editingId ? { ...task, title, description } : task,
          ),
        );
        setEditingId(null);
      } else {
        const { data, error } = await supabase
          .from("tasks")
          .insert([{ title, description }])
          .select();
        if (error) throw error;
        if (data) setTasks([data[0], ...tasks]);
      }
      setTitle("");
      setDescription("");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (task) => {
    setTitle(task.title);
    setDescription(task.description);
    setEditingId(task.id);
  };

  const handleCancelEdit = () => {
    setTitle("");
    setDescription("");
    setEditingId(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    setError(null);
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
      setTasks(tasks.filter((task) => task.id !== id));
      if (editingId === id) handleCancelEdit();
    } catch (err) {
      setError(err.message);
    }
  };

  // ---------- JSX (all variables used) ----------
  return (
    <div className="min-h-screen bg-[#1a1a1a] text-[#e5e7eb] flex items-center justify-center p-4 font-sans">
      <main className="w-full max-w-md flex flex-col gap-8">
        <header className="text-center">
          <h1 className="text-2xl font-bold text-gray-100">
            Task Manager CRUD
          </h1>
        </header>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-2 rounded-md text-sm">
            Error: {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="sr-only" htmlFor="task-title">
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              placeholder="Task Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#242424] text-gray-200 border border-gray-600 rounded-md p-3 focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-400 placeholder-gray-500 transition-colors"
              required
            />
          </div>
          <div>
            <label className="sr-only" htmlFor="task-desc">
              Task Description
            </label>
            <textarea
              id="task-desc"
              rows={2}
              placeholder="Task Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#242424] text-gray-200 border border-gray-600 rounded-md p-3 focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-400 placeholder-gray-500 transition-colors resize-y"
            />
          </div>
          <div className="flex justify-center gap-2 mt-2">
            <button
              type="submit"
              className="bg-[#2a2a2a] hover:bg-[#333] text-gray-200 font-medium py-2 px-6 rounded-md transition-colors border border-transparent hover:border-gray-600"
            >
              {editingId ? "Update Task" : "Add Task"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="bg-[#242424] hover:bg-[#333] text-gray-400 font-medium py-2 px-4 rounded-md transition-colors border border-transparent hover:border-gray-600"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="flex flex-col gap-4 mt-4">
          {loading ? (
            <p className="text-center text-gray-500 text-sm">
              Loading tasks...
            </p>
          ) : tasks.length === 0 ? (
            <p className="text-center text-gray-500 text-sm">No tasks found.</p>
          ) : (
            tasks.map((task) => (
              <article
                key={task.id}
                className="border border-gray-600 rounded-lg p-4 flex items-center justify-between gap-4 bg-transparent"
              >
                <div className="flex flex-col gap-1 text-left min-w-0 flex-1">
                  <h2 className="text-lg font-bold text-gray-100 truncate">
                    {task.title}
                  </h2>
                  <p className="text-gray-300 text-sm wrap-break-word">
                    {task.description}
                  </p>
                </div>
                <div className="flex gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(task)}
                    className="bg-[#242424] hover:bg-[#333] text-gray-200 text-sm font-medium py-1.5 px-4 rounded-md transition-colors border border-transparent hover:border-gray-600"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="bg-[#242424] hover:bg-[#333] text-gray-200 text-sm font-medium py-1.5 px-4 rounded-md transition-colors border border-transparent hover:border-gray-600"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
