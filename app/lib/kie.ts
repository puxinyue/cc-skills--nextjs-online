/**
 * Kie.ai API Integration Service
 *
 * Docs: https://kie.ai
 */

const KIE_BASE_URL = 'https://api.kie.ai';
const KIE_API_KEY = process.env.KIE_API_KEY;

// Supported models
export const KIE_MODELS = {
  KLING_V2_1: 'kling/v2-1-master-text-to-video',
  WAN_2_2_TURBO: 'wan/2-2-a14b-text-to-video-turbo',
  SORA_2_PRO: 'sora-2-pro-text-to-video',
} as const;

export type KieModel = (typeof KIE_MODELS)[keyof typeof KIE_MODELS];

// Model display info
export const MODEL_INFO = {
  [KIE_MODELS.KLING_V2_1]: {
    name: 'Kling v2.1 Master',
    description: 'High-quality cinematic video generation',
    defaultDuration: '5',
    defaultAspectRatio: '16:9',
  },
  [KIE_MODELS.WAN_2_2_TURBO]: {
    name: 'Wan 2.2 Turbo',
    description: 'Fast video generation with good quality',
    defaultResolution: '720p',
    defaultAspectRatio: '16:9',
  },
  [KIE_MODELS.SORA_2_PRO]: {
    name: 'Sora 2 Pro',
    description: 'Professional AI video generation',
    defaultNFrames: '10',
    defaultAspectRatio: 'landscape',
  },
} as const;

// Parameter types for each model
export type KlingParams = {
  prompt: string;
  duration?: '5' | '10';
  aspect_ratio?: '16:9' | '9:16' | '1:1';
  negative_prompt?: string;
  cfg_scale?: number;
};

export type WanParams = {
  prompt: string;
  resolution?: '480p' | '580p' | '720p';
  aspect_ratio?: '16:9' | '9:16' | '1:1';
  enable_prompt_expansion?: boolean;
  seed?: number;
  acceleration?: 'none' | 'regular';
};

export type SoraParams = {
  prompt: string;
  aspect_ratio?: 'portrait' | 'landscape';
  n_frames?: '10' | '15';
  size?: 'standard' | 'high';
  remove_watermark?: boolean;
};

// API Response Types
type CreateTaskResponse = {
  code: number;
  msg: string;
  data?: { taskId: string };
};

type RecordInfoResponse = {
  code: number;
  msg: string;
  data?: {
    taskId: string;
    model: string;
    state: 'waiting' | 'success' | 'fail';
    param: string;
    resultJson: string;
    failCode: string | null;
    failMsg: string | null;
    costTime: number | null;
    completeTime: number | null;
    createTime: number;
  };
};

function requireApiKey(): string {
  if (!KIE_API_KEY) {
    throw new Error('Missing env: KIE_API_KEY');
  }
  return KIE_API_KEY;
}

function safeJsonParse(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/**
 * Create a video generation task
 */
export async function kieCreateTask(params: {
  model: KieModel;
  input: Record<string, unknown>;
  callBackUrl?: string;
}): Promise<{ taskId: string }> {
  const apiKey = requireApiKey();

  const res = await fetch(`${KIE_BASE_URL}/api/v1/jobs/createTask`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Kie createTask failed: HTTP ${res.status} ${text}`);
  }

  const json = (await res.json()) as CreateTaskResponse;

  if (json.code !== 200 || !json.data?.taskId) {
    throw new Error(`Kie createTask error: code=${json.code} msg=${json.msg}`);
  }

  return { taskId: json.data.taskId };
}

/**
 * Query task status and result
 */
export async function kieQueryTask(taskId: string): Promise<{
  state: 'waiting' | 'success' | 'fail';
  resultUrls?: string[];
  failCode?: string | null;
  failMsg?: string | null;
  raw: RecordInfoResponse;
}> {
  const apiKey = requireApiKey();

  const url = new URL(`${KIE_BASE_URL}/api/v1/jobs/recordInfo`);
  url.searchParams.set('taskId', taskId);

  const res = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Kie recordInfo failed: HTTP ${res.status} ${text}`);
  }

  const json = (await res.json()) as RecordInfoResponse;

  if (json.code !== 200 || !json.data) {
    throw new Error(`Kie recordInfo error: code=${json.code} msg=${json.msg}`);
  }

  const { state, resultJson, failCode, failMsg } = json.data;

  if (state === 'success') {
    const parsed = safeJsonParse(resultJson) as { resultUrls?: string[] } | null;
    const resultUrls = parsed?.resultUrls ?? [];
    return { state, resultUrls, failCode, failMsg, raw: json };
  }

  return { state, failCode, failMsg, raw: json };
}

/**
 * Poll task status with exponential backoff
 */
export async function kiePollTask(
  taskId: string,
  options: {
    maxDuration?: number; // Default 10 minutes
    onProgress?: (state: 'waiting' | 'success' | 'fail') => void;
  } = {}
): Promise<{ resultUrls?: string[]; failCode?: string; failMsg?: string }> {
  const { maxDuration = 10 * 60 * 1000, onProgress } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < maxDuration) {
    const result = await kieQueryTask(taskId);
    onProgress?.(result.state);

    if (result.state === 'success') {
      return { resultUrls: result.resultUrls };
    }

    if (result.state === 'fail') {
      return { failCode: result.failCode ?? undefined, failMsg: result.failMsg ?? undefined };
    }

    // Exponential backoff: 2s -> 5s -> 10s -> 15s
    const elapsed = Date.now() - startTime;
    let delay = 2000;
    if (elapsed > 2 * 60 * 1000) delay = 10000;
    else if (elapsed > 30 * 1000) delay = 5000;

    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  throw new Error('Task timeout');
}

/**
 * Build input parameters based on model
 */
export function buildKieInput(
  model: KieModel,
  params: Record<string, unknown>
): Record<string, unknown> {
  switch (model) {
    case KIE_MODELS.KLING_V2_1:
      const kling: KlingParams = {
        prompt: params.prompt as string,
        duration: (params.duration as KlingParams['duration']) || '5',
        aspect_ratio: (params.aspect_ratio as KlingParams['aspect_ratio']) || '16:9',
      };
      if (params.negative_prompt) kling.negative_prompt = params.negative_prompt as string;
      if (params.cfg_scale !== undefined) kling.cfg_scale = params.cfg_scale as number;
      return kling;

    case KIE_MODELS.WAN_2_2_TURBO:
      const wan: WanParams = {
        prompt: params.prompt as string,
        resolution: (params.resolution as WanParams['resolution']) || '720p',
        aspect_ratio: (params.aspect_ratio as WanParams['aspect_ratio']) || '16:9',
      };
      if (params.enable_prompt_expansion !== undefined)
        wan.enable_prompt_expansion = params.enable_prompt_expansion as boolean;
      if (params.seed !== undefined) wan.seed = params.seed as number;
      if (params.acceleration) wan.acceleration = params.acceleration as WanParams['acceleration'];
      return wan;

    case KIE_MODELS.SORA_2_PRO:
      const sora: SoraParams = {
        prompt: params.prompt as string,
        aspect_ratio: (params.aspect_ratio as SoraParams['aspect_ratio']) || 'landscape',
        n_frames: (params.n_frames as SoraParams['n_frames']) || '10',
        size: (params.size as SoraParams['size']) || 'standard',
        remove_watermark: params.remove_watermark !== false,
      };
      return sora;

    default:
      throw new Error(`Unknown model: ${model}`);
  }
}
