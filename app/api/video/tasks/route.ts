import { NextRequest, NextResponse } from 'next/server';
import { getUserTasks, ensureVideoTasksTable } from 'app/db/video-tasks';
import { auth } from 'app/auth';
import { kieQueryTask } from 'app/lib/kie';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    const refresh = searchParams.get('refresh') === '1';

    let tasks = await getUserTasks(session.user.email, limit, offset);

    if (refresh) {
      const candidates = tasks
        .filter((t) => t.state !== 'success' || !(t.resultUrls && t.resultUrls.length > 0))
        .slice(0, 5);

      if (candidates.length > 0) {
        const { updateVideoTask } = await ensureVideoTasksTable();

        await Promise.all(
          candidates.map(async (t) => {
            try {
              const result = await kieQueryTask(t.taskId);
              await updateVideoTask(t.taskId, {
                state: result.state,
                resultUrls: result.resultUrls,
                failCode: result.failCode,
                failMsg: result.failMsg,
              });
            } catch (e) {
              console.error('Error refreshing task:', t.taskId, e);
            }
          })
        );

        tasks = await getUserTasks(session.user.email, limit, offset);
      }
    }

    return NextResponse.json({
      success: true,
      tasks,
    });
  } catch (error) {
    console.error('Error fetching user tasks:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch tasks';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
