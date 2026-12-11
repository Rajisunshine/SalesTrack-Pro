import React, { useState } from 'react';
import { formatINR } from '../utils/currency';

export default function VisualSearchPage({ products, onViewDetails, onAddToCart }) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [minScore, setMinScore] = useState(55);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);

  const runVisualSearch = async (dataUrl, threshold = minScore) => {
    if (!dataUrl) return;
    setLoading(true);
    setError('');
    try {
      const resp = await fetch('/api/visual-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUrl,
          minScore: threshold,
          products,
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      const rawText = await resp.text();

      let payload = null;
      if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
        try {
          payload = JSON.parse(rawText);
        } catch {
          throw new Error('The Visual Search service returned malformed JSON.');
        }
      } else {
        if (resp.status === 404) {
          throw new Error('Visual Search API endpoint (/api/visual-search) was not found (404).');
        }
        if (resp.status >= 500) {
          throw new Error('Visual Search service encountered a server error (500). Please try again.');
        }
        throw new Error('Unexpected non-JSON response from server. Please ensure the backend API is running.');
      }

      if (!resp.ok) {
        if (resp.status === 404) {
          throw new Error(payload?.error || 'Visual Search endpoint not found (404).');
        }
        if (resp.status >= 500) {
          throw new Error(payload?.error || 'Visual Search server error (500). Please try again.');
        }
        throw new Error(payload?.error || `Visual search failed (HTTP ${resp.status}).`);
      }

      setResults(payload);
    } catch (err) {
      if (err instanceof TypeError) {
        setError('Unable to reach the Visual Search server. Please check that the backend is running.');
      } else {
        setError(err.message || 'Unable to connect to OpenCV Visual Search service.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
          runVisualSearch(reader.result, minScore);
        }
      };
      reader.onerror = () => setError('Failed to read the selected image.');
      reader.readAsDataURL(file);
    } catch {
      setError('Failed to process uploaded image.');
    }
  };

  return (
    <section className="space-y-4">
      <div className="p-4 rounded-2xl grad-wine-rose flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div>
          <h3 className="text-sm font-extrabold">Visual Product Search &amp; Similarity Matching</h3>
          <p className="text-xs text-rose-100">OpenCV Perceptual Hashing (dHash) + HSV Colour Histogram Matching</p>
        </div>
        <span className="px-2.5 py-1 rounded-full badge-peach text-xs font-bold">OpenCV + SQLite</span>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="px-4 py-2 rounded-xl btn-coral text-xs font-bold cursor-pointer inline-flex items-center gap-2 shadow-sm">
              <span>📷 Upload Product Image</span>
              <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
            </label>
            {previewUrl && (
              <button
                type="button"
                onClick={() => runVisualSearch(previewUrl, minScore)}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl badge-peach text-xs font-bold disabled:opacity-50"
              >
                Re-run Match
              </button>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#54243F]">
            <span>Min Similarity: {minScore}%</span>
            <input
              type="range"
              min="30"
              max="95"
              step="5"
              value={minScore}
              onChange={(e) => {
                const next = Number(e.target.value);
                setMinScore(next);
                if (previewUrl) runVisualSearch(previewUrl, next);
              }}
              className="accent-[#E66B72]"
            />
          </label>
        </div>

        {previewUrl && (
          <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-[#FFF7F2] border border-[#F2A36F]/40">
            <img src={previewUrl} alt="Uploaded query" className="w-20 h-20 rounded-xl object-cover border border-[#F2A36F]/50" />
            <div className="text-xs space-y-1">
              <div className="font-bold text-[#54243F]">Uploaded Query Image</div>
              {results && (
                <div className="text-[#6B535D]">
                  Perceptual dHash: <code className="font-mono font-bold text-[#873B5D]">{results.queryHash}</code> &bull; Scanned {results.totalScanned} database products
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-800 text-xs font-semibold">{error}</div>
        )}
      </div>

      {loading && (
        <div className="p-8 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm flex items-center justify-center gap-2.5 text-xs font-semibold text-[#54243F]">
          <span className="w-4 h-4 rounded-full border-2 border-[#E66B72] border-t-transparent animate-spin" />
          <span>Running OpenCV perceptual hash &amp; HSV colour comparison...</span>
        </div>
      )}

      {!loading && results && (
        results.matches.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm text-center space-y-1.5">
            <div className="text-sm font-bold text-[#54243F]">No similar products found</div>
            <p className="text-xs text-[#6B535D]">
              No catalog products matched the uploaded image at or above {minScore}% similarity. Try uploading another product image or lowering the minimum similarity threshold.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.matches.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-white border border-[#F2A36F]/40 shadow-sm flex flex-col gap-2.5">
                <div className="relative">
                  {m.image ? (
                    <img src={m.image} alt={m.name} className="h-36 w-full rounded-xl object-cover border border-[#F2A36F]/30" />
                  ) : (
                    <div className="h-36 rounded-xl grad-wine-rose flex items-center justify-center text-4xl">📦</div>
                  )}
                  <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full badge-peach text-xs font-extrabold shadow">
                    {m.similarityScore}% Match
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#2B1F24] truncate">{m.name}</div>
                    <div className="text-[11px] text-[#6B535D]">{m.category} &bull; {m.sku}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${m.stock <= 0 ? 'bg-rose-100 text-rose-800' : m.stock <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {m.stock <= 0 ? 'Out of Stock' : m.stock <= 5 ? `Low (${m.stock})` : `In Stock (${m.stock})`}
                  </span>
                </div>

                <div className="text-[11px] text-[#6B535D] bg-[#FFF7F2] px-2.5 py-1.5 rounded-lg border border-[#F2A36F]/30">
                  dHash: <strong>{m.hashScore}%</strong> &bull; Colour: <strong>{m.colorScore}%</strong>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <strong className="text-base text-[#54243F]">{formatINR(m.price)}</strong>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onViewDetails(m)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-xs font-bold text-[#54243F]"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      disabled={m.stock <= 0}
                      onClick={() => onAddToCart(m.id)}
                      className="px-2.5 py-1.5 rounded-lg btn-coral text-xs font-bold disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </section>
  );
}
