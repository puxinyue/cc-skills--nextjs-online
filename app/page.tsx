import { auth } from 'app/auth';
import LandingClient from './landing-client';

export default async function VibVibLanding() {
  const session = await auth();
  return <LandingClient isLoggedIn={!!session?.user} />;
}
