import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Download,
  Image as ImageIcon,
  Upload,
  RotateCw,
  Sliders,
  History,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api';
import { GeneratedImage } from '../../types';

export const ImageStudioView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate' | 'transform' | 'history'>('generate');
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('ghibli');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentResult, setCurrentResult] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Transform mode state
  const [sourceImageBase64, setSourceImageBase64] = useState<string | null>(null);

  const stylePresets = [
    { id: 'ghibli', name: 'Studio Ghibli', badge: 'Whimsical' },
    { id: 'anime', name: 'Anime Illustration', badge: 'Vibrant' },
    { id: 'cartoon', name: '3D Pixar Cartoon', badge: 'Character' },
    { id: 'watercolor', name: 'Watercolor Painting', badge: 'Artistic' },
    { id: 'oil_painting', name: 'Classical Oil Canvas', badge: 'Textured' },
    { id: 'digital_illustration', name: 'Digital Illustration', badge: 'Modern' },
    { id: 'comic_book', name: 'Vintage Comic Pop', badge: 'Halftone' },
    { id: 'pencil_sketch', name: 'Pencil Sketch', badge: 'Graphite' },
    { id: 'cinematic', name: 'Cinematic 35mm', badge: 'Photoreal' },
    { id: 'cyberpunk', name: 'Cyberpunk Neon', badge: 'Sci-Fi' },
    { id: 'fantasy', name: 'Epic Fantasy', badge: 'Ethereal' },
    { id: 'portrait_enhancement', name: 'Studio Portrait', badge: 'Pro 85mm' },
  ];

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await api.getImageHistory();
      setHistory(data);
    } catch (e: any) {
      console.error('Failed to load history', e);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const res = await api.generateImage({
        prompt,
        negative_prompt: negativePrompt || undefined,
        style_preset: selectedStyle,
        aspect_ratio: aspectRatio,
        seed: seed || Math.floor(Math.random() * 1000000),
      });
      setCurrentResult(res);
      setHistory((prev) => [res, ...prev]);
    } catch (err: any) {
      setErrorMsg(err.message || 'Image generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSourceImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTransform = async () => {
    if (!sourceImageBase64 || isGenerating) return;

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const res = await api.transformImage({
        source_image_base64: sourceImageBase64,
        style_preset: selectedStyle,
        prompt: prompt || undefined,
      });
      setCurrentResult(res);
      setHistory((prev) => [res, ...prev]);
    } catch (err: any) {
      setErrorMsg(err.message || 'Image transformation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteImage(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (currentResult?.id === id) {
        setCurrentResult(null);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 p-6 overflow-y-auto">
      {/* Top Studio Nav Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('generate')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'generate'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            Text to Image
          </button>
          <button
            onClick={() => setActiveTab('transform')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'transform'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            Artistic Transformation
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History ({history.length})</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="flex-1">{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Mode 1: Text to Image */}
      {activeTab === 'generate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Text Prompt
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your scene in detail (e.g. A whimsical cottage nestled in an enchanted ancient forest with glowing bioluminescent fungi)..."
                  rows={4}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 transition-colors resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Negative Prompt (Optional)
                </label>
                <input
                  type="text"
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  placeholder="blurry, distorted anatomy, low quality, watermarks"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              {/* Aspect Ratio */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Aspect Ratio</label>
                <div className="grid grid-cols-4 gap-2">
                  {['1:1', '16:9', '9:16', '4:3'].map((ratio) => (
                    <button
                      type="button"
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                        aspectRatio === ratio
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Presets */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Artistic Style Preset
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {stylePresets.map((style) => (
                    <button
                      type="button"
                      key={style.id}
                      onClick={() => setSelectedStyle(style.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        selectedStyle === style.id
                          ? 'bg-emerald-500/10 border-emerald-500/80 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-semibold">{style.name}</div>
                      <div className="text-[10px] text-slate-500">{style.badge}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating || !prompt.trim()}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all duration-150"
              >
                {isGenerating ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Synthesizing Artwork...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Artwork</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Canvas Display */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center min-h-[450px] bg-slate-900/50 border border-slate-800 rounded-3xl p-6 relative">
            {currentResult ? (
              <div className="w-full flex flex-col items-center gap-4 animate-fade-in">
                <div className="relative group max-h-[500px] overflow-hidden rounded-2xl border border-slate-800 shadow-2xl">
                  <img
                    src={currentResult.image_url}
                    alt={currentResult.prompt}
                    className="max-h-[480px] w-auto object-contain rounded-2xl"
                  />
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity">
                    <a
                      href={currentResult.image_url}
                      download={`nova-art-${Date.now()}.jpg`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download HD</span>
                    </a>
                  </div>
                </div>
                <div className="text-center max-w-lg">
                  <p className="text-xs text-slate-300 font-medium">"{currentResult.prompt}"</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Style: {currentResult.style_preset?.toUpperCase()} • Ratio: {currentResult.aspect_ratio} • Provider: {currentResult.provider}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center text-slate-500">
                <ImageIcon className="w-16 h-16 stroke-1 text-slate-700 mb-3" />
                <p className="text-sm font-semibold text-slate-400">Artwork Canvas Ready</p>
                <p className="text-xs text-slate-600 max-w-xs mt-1">
                  Enter a prompt and select an artistic style to synthesize high-resolution imagery.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 2: Artistic Image-to-Image Transformation */}
      {activeTab === 'transform' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                1. Upload Source Photograph
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-emerald-400 hover:file:bg-slate-700 cursor-pointer"
              />
              {sourceImageBase64 && (
                <div className="mt-3 relative rounded-xl overflow-hidden border border-slate-700 h-40">
                  <img src={sourceImageBase64} alt="Source" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                2. Select Artistic Transformation Style
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {stylePresets.map((style) => (
                  <button
                    type="button"
                    key={style.id}
                    onClick={() => setSelectedStyle(style.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      selectedStyle === style.id
                        ? 'bg-emerald-500/10 border-emerald-500/80 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-semibold">{style.name}</div>
                    <div className="text-[10px] text-slate-500">{style.badge}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleTransform}
              disabled={isGenerating || !sourceImageBase64}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
            >
              {isGenerating ? <RotateCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Transform Photograph</span>
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-900/50 border border-slate-800 rounded-3xl p-6">
            {currentResult && currentResult.source_image_url ? (
              <div className="w-full space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 text-center">
                  Side-by-Side Comparison
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-[11px] text-slate-400 font-semibold mb-1">Original Photo</p>
                    <img
                      src={currentResult.source_image_url}
                      alt="Original"
                      className="rounded-xl border border-slate-800 max-h-72 w-full object-cover"
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] text-emerald-400 font-semibold mb-1">
                      {currentResult.style_preset?.toUpperCase()} Style
                    </p>
                    <img
                      src={currentResult.image_url}
                      alt="Stylized"
                      className="rounded-xl border border-slate-800 max-h-72 w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-500">
                <Sliders className="w-16 h-16 stroke-1 text-slate-700 mb-3 mx-auto" />
                <p className="text-sm font-semibold text-slate-400">Photo Transformation Studio</p>
                <p className="text-xs text-slate-600 max-w-xs mt-1">
                  Upload any portrait or landscape photo to re-render in Studio Ghibli, Anime, or Watercolor styles.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: History Gallery */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {history.map((img) => (
            <div key={img.id} className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
              <img src={img.image_url} alt={img.prompt} className="w-full h-48 object-cover" />
              <div className="p-3">
                <p className="text-xs font-medium text-slate-200 truncate">{img.prompt}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{img.style_preset || 'Default'}</p>
              </div>
              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <a
                  href={img.image_url}
                  download
                  className="p-1.5 bg-slate-900/80 text-white hover:text-emerald-400 rounded-lg backdrop-blur-sm"
                  title="Download"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => handleDelete(img.id)}
                  className="p-1.5 bg-slate-900/80 text-slate-400 hover:text-red-400 rounded-lg backdrop-blur-sm"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {history.length === 0 && (
            <p className="col-span-full text-center text-xs text-slate-500 py-12">No images generated yet.</p>
          )}
        </div>
      )}
    </div>
  );
};
