import { NextRequest, NextResponse } from 'next/server';
import { kieCreateTask, buildKieInput, KIE_MODELS } from 'app/lib/kie';
import { ensureVideoTasksTable } from 'app/db/video-tasks';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { model, prompt, options = {} } = body;

    // Validate model
    if (!model || !Object.values(KIE_MODELS).includes(model)) {
      return NextResponse.json({ error: 'Invalid model' }, { status: 400 });
    }

    // Validate prompt
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // Build Kie.ai input parameters
    const kieInput = buildKieInput(model, { prompt, ...options });

    // Create task with Kie.ai
    const { taskId } = await kieCreateTask({
      model,
      input: kieInput,
      // Optional: Add callback URL for real-time updates
      // callBackUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/video/callback`,
    });

    // Save to database
    const { createVideoTask } = await ensureVideoTasksTable();
    await createVideoTask({
      taskId,
      model,
      prompt,
      options,
      state: 'waiting',
    });

    return NextResponse.json({
      success: true,
      taskId,
      message: 'Video generation started',
    });
  } catch (error) {
    console.error('Error creating video task:', error);
    const message = error instanceof Error ? error.message : 'Failed to create video task';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const runtime = 'nodejs';
