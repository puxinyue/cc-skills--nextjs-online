import { NextRequest, NextResponse } from 'next/server';
import { kieQueryTask } from 'app/lib/kie';
import { ensureVideoTasksTable } from 'app/db/video-tasks';

export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const { taskId } = params;

    // Query Kie.ai
    const result = await kieQueryTask(taskId);

    // Update database with latest status
    const { updateVideoTask } = await ensureVideoTasksTable();
    await updateVideoTask(taskId, {
      state: result.state,
      resultUrls: result.resultUrls,
      failCode: result.failCode,
      failMsg: result.failMsg,
    });

    return NextResponse.json({
      success: true,
      taskId,
      state: result.state,
      resultUrls: result.resultUrls,
      error: result.state === 'fail' ? {
        code: result.failCode,
        message: result.failMsg,
      } : null,
    });
  } catch (error) {
    console.error('Error querying video task:', error);
    const message = error instanceof Error ? error.message : 'Failed to query task status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const runtime = 'nodejs';
