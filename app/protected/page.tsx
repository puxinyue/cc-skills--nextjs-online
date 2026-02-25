import { auth } from 'app/auth';
import { redirect } from 'next/navigation';
import VideoGenerator from './video-generator';

export default async function ProtectedPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  return <VideoGenerator email={session.user.email || ''} />;
}
