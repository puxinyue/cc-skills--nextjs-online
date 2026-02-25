'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Wand2, LogOut, Video, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { KIE_MODELS, MODEL_INFO, type KieModel } from 'app/lib/kie';
import { logoutAction } from 'app/actions/auth';

type TaskState = 'idle' | 'creating' | 'waiting' | 'success' | 'fail';
type VideoTask = {
  id: number;
  taskId: string;
  model: string;
  prompt: string;
  state: 'waiting' | 'success' | 'fail' | 'timeout';
  resultUrls?: string[];
  failCode?: string;
  failMsg?: string;
  createdAt: string;
};

export default function VideoGenerator({ email }: { email: string }) {
  const [selectedModel, setSelectedModel] = useState<KieModel>(KIE_MODELS.KLING_V2_1);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null);
  const [currentTaskState, setCurrentTaskState] = useState<TaskState>('idle');
  const [resultUrls, setResultUrls] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<VideoTask[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [importTaskId, setImportTaskId] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Model-specific parameters
  const [klingDuration, setKlingDuration] = useState<'5' | '10'>('5');
  const [klingAspectRatio, setKlingAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [klingNegativePrompt, setKlingNegativePrompt] = useState('');

  const [wanResolution, setWanResolution] = useState<'480p' | '580p' | '720p'>('720p');
  const [wanAspectRatio, setWanAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('16:9');

  const [soraAspectRatio, setSoraAspectRatio] = useState<'portrait' | 'landscape'>('landscape');
  const [soraNFrames, setSoraNFrames] = useState<'10' | '15'>('10');
  const [soraSize, setSoraSize] = useState<'standard' | 'high'>('standard');

  // Load user's tasks
  useEffect(() => {
    loadTasks();
  }, []);

  // Poll for task status when waiting
  useEffect(() => {
    if (currentTaskState === 'waiting' && currentTaskId) {
      const pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/video/status/${currentTaskId}`);
          const data = await res.json();

          if (data.success) {
            if (data.state === 'success') {
              setCurrentTaskState('success');
              setResultUrls(data.resultUrls || []);
              setIsGenerating(false);
              clearInterval(pollInterval);
              loadTasks(); // Refresh task list
            } else if (data.state === 'fail') {
              setCurrentTaskState('fail');
              setError(data.error?.message || 'Generation failed');
              setIsGenerating(false);
              clearInterval(pollInterval);
              loadTasks();
            }
          }
        } catch (err) {
          console.error('Polling error:', err);
        }
      }, 3000);

      return () => clearInterval(pollInterval);
    }
  }, [currentTaskState, currentTaskId]);

  async function loadTasks({ refresh }: { refresh?: boolean } = {}) {
    setIsLoadingTasks(true);
    setTasksError(null);
    try {
      const res = await fetch(`/api/video/tasks${refresh ? '?refresh=1' : ''}`);
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) {
        throw new Error(data?.error || `Failed to load tasks (${res.status})`);
      }
      if (data.success) setTasks(data.tasks || []);
      else throw new Error(data.error || 'Failed to load tasks');
    } catch (err) {
      console.error('Failed to load tasks:', err);
      setTasksError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setIsLoadingTasks(false);
    }
  }

  async function handleImportTask() {
    const taskId = importTaskId.trim();
    if (!taskId) return;

    setIsImporting(true);
    setImportError(null);
    try {
      const res = await fetch('/api/video/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) throw new Error(data?.error || `Import failed (${res.status})`);
      if (!data?.success) throw new Error(data?.error || 'Import failed');

      setImportTaskId('');
      await loadTasks({ refresh: true });
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  }

  async function handleGenerate() {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setCurrentTaskState('creating');
    setResultUrls([]);

    // Build options based on selected model
    let options: Record<string, unknown> = {};

    switch (selectedModel) {
      case KIE_MODELS.KLING_V2_1:
        options = {
          duration: klingDuration,
          aspect_ratio: klingAspectRatio,
          negative_prompt: klingNegativePrompt || undefined,
        };
        break;
      case KIE_MODELS.WAN_2_2_TURBO:
        options = {
          resolution: wanResolution,
          aspect_ratio: wanAspectRatio,
        };
        break;
      case KIE_MODELS.SORA_2_PRO:
        options = {
          aspect_ratio: soraAspectRatio,
          n_frames: soraNFrames,
          size: soraSize,
        };
        break;
    }

    try {
      const res = await fetch('/api/video/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: selectedModel,
          prompt,
          options,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setCurrentTaskId(data.taskId);
        setCurrentTaskState('waiting');
      } else {
        throw new Error(data.error || 'Failed to create task');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start generation';
      setError(message);
      setIsGenerating(false);
      setCurrentTaskState('fail');
    }
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Aurora Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/15 blur-[150px] animate-pulse" />
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/15 blur-[150px] animate-pulse delay-1000" />
        <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] rounded-full bg-pink-600/15 blur-[150px] animate-pulse delay-2000" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="font-heading font-bold text-xl text-white">VibVib</span>
              </Link>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-gray-400">{email}</span>
              </div>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all duration-200"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Left: Generation Panel */}
            <div className="space-y-6">
              {/* Model Selector */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <h2 className="font-heading font-semibold text-lg text-white mb-4 flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-purple-400" />
                  Select AI Model
                </h2>
                <div className="grid gap-3">
                  {(Object.entries(MODEL_INFO) as [KieModel, { name: string; description: string }][]).map(
                    ([model, info]) => (
                      <button
                        key={model}
                        onClick={() => setSelectedModel(model)}
                        className={`p-4 rounded-xl border transition-all duration-200 text-left ${selectedModel === model
                          ? 'border-purple-500/50 bg-purple-500/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                          }`}
                      >
                        <div className="font-medium text-white mb-1">{info.name}</div>
                        <div className="text-sm text-gray-400">{info.description}</div>
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Parameters */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <h2 className="font-heading font-semibold text-lg text-white mb-4">
                  Parameters
                </h2>

                {/* Kling v2.1 Parameters */}
                {selectedModel === KIE_MODELS.KLING_V2_1 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Duration</label>
                      <div className="flex gap-2">
                        {(['5', '10'] as const).map((dur) => (
                          <button
                            key={dur}
                            onClick={() => setKlingDuration(dur)}
                            className={`px-4 py-2 rounded-lg border transition-all ${klingDuration === dur
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {dur}s
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Aspect Ratio</label>
                      <div className="flex gap-2">
                        {(['16:9', '9:16', '1:1'] as const).map((ar) => (
                          <button
                            key={ar}
                            onClick={() => setKlingAspectRatio(ar)}
                            className={`px-4 py-2 rounded-lg border transition-all ${klingAspectRatio === ar
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {ar}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Negative Prompt (optional)</label>
                      <input
                        type="text"
                        value={klingNegativePrompt}
                        onChange={(e) => setKlingNegativePrompt(e.target.value)}
                        placeholder="blur, low quality, watermark..."
                        className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-all"
                      />
                    </div>
                  </div>
                )}

                {/* Wan 2.2 Parameters */}
                {selectedModel === KIE_MODELS.WAN_2_2_TURBO && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Resolution</label>
                      <div className="flex gap-2">
                        {(['480p', '580p', '720p'] as const).map((res) => (
                          <button
                            key={res}
                            onClick={() => setWanResolution(res)}
                            className={`px-4 py-2 rounded-lg border transition-all ${wanResolution === res
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {res}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Aspect Ratio</label>
                      <div className="flex gap-2">
                        {(['16:9', '9:16', '1:1'] as const).map((ar) => (
                          <button
                            key={ar}
                            onClick={() => setWanAspectRatio(ar)}
                            className={`px-4 py-2 rounded-lg border transition-all ${wanAspectRatio === ar
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {ar}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Sora 2 Pro Parameters */}
                {selectedModel === KIE_MODELS.SORA_2_PRO && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Aspect Ratio</label>
                      <div className="flex gap-2">
                        {(['landscape', 'portrait'] as const).map((ar) => (
                          <button
                            key={ar}
                            onClick={() => setSoraAspectRatio(ar)}
                            className={`px-4 py-2 rounded-lg border transition-all capitalize ${soraAspectRatio === ar
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {ar}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Duration</label>
                      <div className="flex gap-2">
                        {(['10', '15'] as const).map((frames) => (
                          <button
                            key={frames}
                            onClick={() => setSoraNFrames(frames)}
                            className={`px-4 py-2 rounded-lg border transition-all ${soraNFrames === frames
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {frames}s
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Quality</label>
                      <div className="flex gap-2">
                        {(['standard', 'high'] as const).map((size) => (
                          <button
                            key={size}
                            onClick={() => setSoraSize(size)}
                            className={`px-4 py-2 rounded-lg border transition-all capitalize ${soraSize === size
                              ? 'border-purple-500 bg-purple-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Prompt Input */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <label className="block text-sm text-gray-300 mb-2">Describe your video</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A cinematic drone shot through a futuristic city at sunset, with flying cars and holographic advertisements..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-all resize-none"
                  disabled={isGenerating}
                />
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !prompt.trim()}
                  className="w-full mt-4 h-12 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 text-white font-semibold hover:opacity-90 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate Video
                    </>
                  )}
                </button>
                {error && (
                  <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {error}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Result & History */}
            <div className="space-y-6">
              {/* Current Generation Result */}
              {(currentTaskState !== 'idle' || resultUrls.length > 0) && (
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                  <h2 className="font-heading font-semibold text-lg text-white mb-4 flex items-center gap-2">
                    <Video className="w-5 h-5 text-cyan-400" />
                    Current Generation
                  </h2>

                  {currentTaskState === 'waiting' && (
                    <div className="aspect-video rounded-xl bg-white/5 flex items-center justify-center">
                      <div className="text-center">
                        <Loader2 className="w-12 h-12 text-purple-400 animate-spin mx-auto mb-4" />
                        <p className="text-gray-400">Generating your video...</p>
                        <p className="text-gray-500 text-sm mt-2">This may take 1-3 minutes</p>
                      </div>
                    </div>
                  )}

                  {currentTaskState === 'success' && resultUrls.length > 0 && (
                    <div className="space-y-4">
                      {resultUrls.map((url, index) => (
                        <div key={index} className="rounded-xl overflow-hidden bg-black">
                          <video src={url} controls autoPlay className="w-full" />
                        </div>
                      ))}
                      <a
                        href={`/api/video/download?url=${encodeURIComponent(resultUrls[0])}&filename=video-${currentTaskId || 'result'}.mp4`}
                        className="block w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-center text-white hover:bg-white/10 transition-all"
                      >
                        Download Video
                      </a>
                    </div>
                  )}

                  {currentTaskState === 'fail' && (
                    <div className="aspect-video rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                      <div className="text-center">
                        <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                        <p className="text-red-400">Generation failed</p>
                        {error && <p className="text-red-300 text-sm mt-2">{error}</p>}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Task History */}
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h2 className="font-heading font-semibold text-lg text-white flex items-center gap-2">
                    <Clock className="w-5 h-5 text-pink-400" />
                    Recent Generations
                  </h2>
                  <button
                    type="button"
                    onClick={() => loadTasks({ refresh: true })}
                    disabled={isLoadingTasks}
                    className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoadingTasks ? 'Loading...' : 'Refresh'}
                  </button>
                </div>

                <div className="mb-4">
                  <label className="block text-sm text-gray-300 mb-2">Import by Task ID</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={importTaskId}
                      onChange={(e) => setImportTaskId(e.target.value)}
                      placeholder="task_kling_..."
                      className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-all"
                    />
                    <button
                      type="button"
                      onClick={handleImportTask}
                      disabled={isImporting || !importTaskId.trim()}
                      className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isImporting ? 'Importing...' : 'Import'}
                    </button>
                  </div>
                  {importError && (
                    <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                      {importError}
                    </div>
                  )}
                </div>

                {tasksError && (
                  <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    {tasksError}
                  </div>
                )}

                {tasks.length === 0 ? (
                  <div className="text-sm text-gray-500">No history yet.</div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-sm line-clamp-2 mb-2">{task.prompt}</p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span>{MODEL_INFO[task.model as KieModel]?.name || task.model}</span>
                              <span>•</span>
                              <span>{new Date(task.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className="shrink-0">
                            {task.state === 'waiting' && (
                              <Loader2 className="w-5 h-5 text-yellow-400 animate-spin" />
                            )}
                            {task.state === 'success' && (
                              <CheckCircle2 className="w-5 h-5 text-green-400" />
                            )}
                            {(task.state === 'fail' || task.state === 'timeout') && (
                              <XCircle className="w-5 h-5 text-red-400" />
                            )}
                          </div>
                        </div>
                        {task.state === 'success' && task.resultUrls && task.resultUrls.length > 0 && (
                          <div className="mt-3 rounded-lg overflow-hidden">
                            <video src={task.resultUrls[0]} className="w-full" controls />
                          </div>
                        )}
                        {task.state === 'success' && task.resultUrls && task.resultUrls.length > 0 && (
                          <a
                            href={`/api/video/download?url=${encodeURIComponent(task.resultUrls[0])}&filename=video-${task.taskId}.mp4`}
                            className="mt-3 block w-full px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-center text-sm text-white hover:bg-white/10 transition-all"
                          >
                            Download
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
