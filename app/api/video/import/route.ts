import { NextRequest, NextResponse } from 'next/server';
import { auth } from 'app/auth';
import { kieQueryTask } from 'app/lib/kie';
import { ensureVideoTasksTable } from 'app/db/video-tasks';

function safeJsonParse(value: string): unknown | null {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({} as any));
    const taskId = typeof body?.taskId === 'string' ? body.taskId.trim() : '';

    if (!taskId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
    }

    const result = await kieQueryTask(taskId);
    const rawData = result.raw.data;

    const model = rawData?.model || 'unknown';
    const parsedParam = rawData?.param ? safeJsonParse(rawData.param) : null;
    const prompt =
      (parsedParam && typeof parsedParam === 'object' && parsedParam !== null
        ? (parsedParam as any)?.prompt
        : undefined) || '';

    const options =
      (parsedParam && typeof parsedParam === 'object' && parsedParam !== null
        ? (parsedParam as any)?.options
        : undefined) || undefined;

    const { getTaskById, createVideoTask, updateVideoTask } =
      await ensureVideoTasksTable();

    const existing = await getTaskById(taskId);

    if (!existing) {
      await createVideoTask({
        taskId,
        model,
        prompt,
        options: options && typeof options === 'object' ? options : undefined,
        state: result.state,
      });
    }

    await updateVideoTask(taskId, {
      state: result.state,
      resultUrls: result.resultUrls,
      failCode: result.failCode,
      failMsg: result.failMsg,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error importing video task:', error);
    const message = error instanceof Error ? error.message : 'Failed to import video task';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
