import React, { useState } from "react";
import { api } from "../../api/client.js";
import { formatCount } from "../../utils/format.js";

export default function YouTubeLookup() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookup(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const data = await api("/youtube/lookup", {
        method: "POST",
        body: JSON.stringify({ url }),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel mt-6">
      <h2 className="mb-1">YouTube channel lookup</h2>
      <p className="mb-4 text-sm text-muted">
        Paste any public YouTube channel URL to retrieve its statistics.
      </p>
      <form onSubmit={lookup} className="flex gap-2">
        <input
          className="input flex-1"
          placeholder="https://www.youtube.com/@MrBeast"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <button className="btn-primary" disabled={loading}>
          {loading ? "Looking up…" : "Look up"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-700">{error}</p>
      )}

      {result && (
        <div className="mt-5 flex gap-4">
          {result.thumbnail && (
            <img
              src={result.thumbnail}
              alt={result.name}
              className="h-20 w-20 rounded-full object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{result.name}</p>
            {result.handle && (
              <p className="text-sm text-muted">{result.handle}</p>
            )}
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[
                ["Subscribers", result.subscribers],
                ["Total views", result.views],
                ["Videos", result.videos],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-muted">{label}</p>
                  <p className="mt-1 text-lg font-bold">{formatCount(val)}</p>
                </div>
              ))}
            </div>
            {result.created_at && (
              <p className="mt-3 text-xs text-muted">
                Channel created:{" "}
                {new Date(result.created_at).toLocaleDateString("en-NP")}
              </p>
            )}
            {result.description && (
              <p className="mt-2 line-clamp-3 text-xs text-muted">
                {result.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
