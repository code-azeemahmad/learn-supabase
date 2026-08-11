// supa_app\src\components\TaskManager.jsx
import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabase-client";

export default function TaskManager() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);

  const fileInputRef = useRef(null);

  // ---------- Helper: Upload Image to Supabase Storage ("task-images") ----------
  const uploadImage = async (file, userId) => {
    if (!file) return null;
    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("task-images")
      .upload(fileName, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("task-images")
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  // ---------- Helper: Delete Image from Supabase Storage ----------
  const deleteImageFromStorage = async (imageUrl) => {
    if (!imageUrl) return;
    try {
      const bucketMarker = "/task-images/";
      const index = imageUrl.indexOf(bucketMarker);
      if (index !== -1) {
        const filePath = imageUrl.substring(index + bucketMarker.length);
        await supabase.storage.from("task-images").remove([filePath]);
      }
    } catch (err) {
      console.error("Failed to delete storage file:", err);
    }
  };

  // ---------- fetchTasks (filtered by user) ----------
  const fetchTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setTasks([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // ---------- File Selection Handlers ----------
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Please select a valid image file.");
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setExistingImageUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ---------- Submit Handler ----------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You must be signed in to perform this action.");

      let finalImageUrl = existingImageUrl;

      if (imageFile) {
        finalImageUrl = await uploadImage(imageFile, user.id);
        if (editingId && existingImageUrl && existingImageUrl !== finalImageUrl) {
          await deleteImageFromStorage(existingImageUrl);
        }
      } else if (editingId && !existingImageUrl) {
        const currentTask = tasks.find((t) => t.id === editingId);
        if (currentTask?.image_url) {
          await deleteImageFromStorage(currentTask.image_url);
        }
        finalImageUrl = null;
      }

      if (editingId) {
        const { error: updateError } = await supabase
          .from("tasks")
          .update({
            title: title.trim(),
            description: description.trim(),
            image_url: finalImageUrl,
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        setTasks(
          tasks.map((task) =>
            task.id === editingId
              ? {
                  ...task,
                  title: title.trim(),
                  description: description.trim(),
                  image_url: finalImageUrl,
                }
              : task
          )
        );
        resetForm();
      } else {
        const { data, error: insertError } = await supabase
          .from("tasks")
          .insert([
            {
              title: title.trim(),
              description: description.trim(),
              image_url: finalImageUrl,
              user_id: user.id,
            },
          ])
          .select()
          .single();

        if (insertError) throw insertError;
        if (data) setTasks([data, ...tasks]);
        resetForm();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setImageFile(null);
    setImagePreview(null);
    setExistingImageUrl(null);
    setEditingId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleEdit = (task) => {
    setTitle(task.title);
    setDescription(task.description || "");
    setEditingId(task.id);
    setExistingImageUrl(task.image_url || null);
    setImagePreview(task.image_url || null);
    setImageFile(null);
  };

  const handleCancelEdit = () => {
    resetForm();
  };

  const handleDelete = async (task) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    setError(null);
    try {
      if (task.image_url) {
        await deleteImageFromStorage(task.image_url);
      }
      const { error } = await supabase.from("tasks").delete().eq("id", task.id);
      if (error) throw error;

      setTasks(tasks.filter((t) => t.id !== task.id));
      if (editingId === task.id) resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  // ---------- Sign Out ----------
  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error("Sign out error:", err.message);
      setError("Failed to sign out. Please try again.");
    }
  };

  // Google Keep dark mode accent colors
  const accentColors = [
    "bg-[#8ab4f8]", // Blue
    "bg-[#81c995]", // Green
    "bg-[#fdd663]", // Yellow
    "bg-[#f28b82]", // Red
  ];

  return (
    <div className="min-h-screen bg-[#202124] text-[#e8eaed] flex flex-col items-center">
      {/* HEADER SECTION - Google Keep Dark Appbar */}
      <header
        className="w-full bg-[#202124] border-b border-[#5f6368]/40 px-6 py-3.5 flex items-center justify-between sticky top-0 z-10"
        data-purpose="header"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#174ea6]/40 text-[#8ab4f8] flex items-center justify-center border border-[#8ab4f8]/30">
            <span className="material-symbols-outlined text-2xl">check_circle</span>
          </div>
          <h1 className="text-xl font-medium text-[#e8eaed] tracking-wide">
            Keep Task Manager
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="w-10 h-10 rounded-full hover:bg-[#3c4043] flex items-center justify-center text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
            title="Settings"
          >
            <span className="material-symbols-outlined text-xl">settings</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 bg-[#2d2e30] hover:bg-[#3c4043] text-[#e8eaed] text-sm font-medium py-1.5 px-4 rounded-full transition-colors border border-[#5f6368]/50"
            title="Sign Out"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main
        className="w-full max-w-5xl flex flex-col gap-8 p-6 md:p-8"
        data-purpose="app-container"
      >
        {/* Error Notification Banner */}
        {error && (
          <div className="w-full max-w-2xl mx-auto bg-[#5c2b29] border border-[#f28b82]/40 text-[#fce8e6] px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-between shadow-md">
            <span>Error: {error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-[#fce8e6] hover:opacity-70"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        )}

        {/* INPUT FORM SECTION - Google Keep Note Creator Box */}
        <section
          className="w-full max-w-2xl mx-auto bg-[#202124] rounded-2xl shadow-lg border border-[#5f6368] overflow-hidden transition-all focus-within:border-[#8ab4f8]"
          data-purpose="task-form"
        >
          <form onSubmit={handleSubmit} className="flex flex-col">
            {/* Task Title Input */}
            <div className="px-6 pt-4 pb-2" data-purpose="input-group">
              <label className="sr-only" htmlFor="task-title">
                Task Title
              </label>
              <input
                id="task-title"
                type="text"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-[#e8eaed] font-medium text-lg border-none focus:outline-none focus:ring-0 placeholder-[#9aa0a6]"
                required
              />
            </div>

            {/* Task Description Textarea */}
            <div className="px-6 pb-2" data-purpose="input-group">
              <label className="sr-only" htmlFor="task-desc">
                Task Description
              </label>
              <textarea
                id="task-desc"
                rows={2}
                placeholder="Take a note..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-transparent text-[#e8eaed]/90 text-sm border-none focus:outline-none focus:ring-0 placeholder-[#9aa0a6] resize-none"
              />
            </div>

            {/* Image Preview Box inside Form */}
            {imagePreview && (
              <div className="px-6 pb-3 relative flex items-center gap-3">
                <div className="relative group rounded-xl overflow-hidden border border-[#5f6368] bg-[#2d2e30] max-h-48">
                  <img
                    src={imagePreview}
                    alt="Task preview"
                    className="max-h-48 object-cover rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 bg-[#202124]/80 hover:bg-[#202124] text-[#e8eaed] rounded-full p-1 border border-[#5f6368] transition-colors"
                    title="Remove attached image"
                  >
                    <span className="material-symbols-outlined text-lg block">close</span>
                  </button>
                </div>
              </div>
            )}

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              id="task-image-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Action Footer */}
            <div
              className="px-6 py-3 flex items-center justify-between bg-[#202124] border-t border-[#3c4043]"
              data-purpose="action-group"
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-9 h-9 rounded-full hover:bg-[#3c4043] flex items-center justify-center text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
                  title="Attach Image"
                >
                  <span className="material-symbols-outlined text-xl">image</span>
                </button>
                <button
                  type="button"
                  className="w-9 h-9 rounded-full hover:bg-[#3c4043] flex items-center justify-center text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
                  title="Remind me"
                >
                  <span className="material-symbols-outlined text-xl">
                    notifications
                  </span>
                </button>
                <button
                  type="button"
                  className="w-9 h-9 rounded-full hover:bg-[#3c4043] flex items-center justify-center text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
                  title="Add label"
                >
                  <span className="material-symbols-outlined text-xl">label</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={submitting}
                    className="text-[#9aa0a6] hover:bg-[#3c4043] hover:text-[#e8eaed] font-medium py-1.5 px-4 rounded-full transition-colors text-sm"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#8ab4f8] hover:bg-[#a6c8ff] text-[#202124] font-medium py-1.5 px-5 rounded-full transition-colors flex items-center gap-1.5 text-sm shadow-sm disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-lg">
                    {submitting ? "sync" : editingId ? "check" : "add"}
                  </span>
                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Update Note"
                    : "Add Note"}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* TASK LIST SECTION - Google Keep Dark Grid */}
        <section data-purpose="task-list">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-2 border-[#5f6368] border-t-[#8ab4f8] rounded-full animate-spin" />
              <p className="text-center text-[#9aa0a6] text-sm font-medium">
                Loading notes...
              </p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <div className="w-14 h-14 rounded-full bg-[#2d2e30] border border-[#5f6368]/40 flex items-center justify-center text-[#9aa0a6]">
                <span className="material-symbols-outlined text-3xl">task_alt</span>
              </div>
              <p className="text-[#e8eaed] font-medium text-base">Notes you add appear here</p>
              <p className="text-[#9aa0a6] text-sm max-w-xs">
                Create a note above with title, description, or attached images.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tasks.map((task, index) => {
                const accentColor = accentColors[index % accentColors.length];
                return (
                  <article
                    key={task.id}
                    className="bg-[#202124] border border-[#5f6368] rounded-xl p-5 flex flex-col gap-3 hover:border-[#8ab4f8]/60 transition-all relative overflow-hidden group shadow-sm hover:shadow-md"
                    data-purpose="task-card"
                  >
                    <div className={`absolute top-0 left-0 w-full h-1 ${accentColor}`} />

                    {/* Task Attached Image */}
                    {task.image_url && (
                      <div className="w-full h-44 rounded-lg overflow-hidden bg-[#2d2e30] border border-[#5f6368]/50 mb-1">
                        <img
                          src={task.image_url}
                          alt={task.title}
                          onClick={() => setViewingImage(task.image_url)}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-200 cursor-pointer"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-2 flex-grow">
                      <h2 className="text-base font-semibold text-[#e8eaed] break-words">
                        {task.title}
                      </h2>
                      {task.description && (
                        <p className="text-[#9aa0a6] text-sm whitespace-pre-wrap break-words leading-relaxed">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-3 border-t border-[#3c4043]">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(task)}
                          className="w-8 h-8 rounded-full hover:bg-[#3c4043] flex items-center justify-center text-[#9aa0a6] hover:text-[#e8eaed] transition-colors"
                          title="Edit"
                        >
                          <span className="material-symbols-outlined text-lg">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(task)}
                          className="w-8 h-8 rounded-full hover:bg-[#5c2b29] flex items-center justify-center text-[#f28b82] transition-colors"
                          title="Delete"
                        >
                          <span className="material-symbols-outlined text-lg">
                            delete
                          </span>
                        </button>
                      </div>

                      <span className="text-xs text-[#9aa0a6]/80 font-medium">
                        {task.created_at
                          ? new Date(task.created_at).toLocaleDateString()
                          : "Just now"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Lightbox Image Preview Modal */}
      {viewingImage && (
        <div
          className="fixed inset-0 z-50 bg-[#202124]/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewingImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-[#5f6368]">
            <img
              src={viewingImage}
              alt="Full size attachment"
              className="max-w-full max-h-[90vh] object-contain rounded-2xl bg-[#202124]"
            />
            <button
              type="button"
              onClick={() => setViewingImage(null)}
              className="absolute top-4 right-4 bg-[#202124]/80 hover:bg-[#202124] text-[#e8eaed] border border-[#5f6368] rounded-full p-2 transition-colors"
              title="Close image view"
            >
              <span className="material-symbols-outlined text-xl block">close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
