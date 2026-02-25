import Link from 'next/link';
import { Form } from 'app/form';
import { redirect } from 'next/navigation';
import { createUser, getUser } from 'app/db';
import { SubmitButton } from 'app/submit-button';
import { Sparkles } from 'lucide-react';

export default function Register({
  searchParams,
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  async function register(formData: FormData) {
    'use server';
    let email = formData.get('email') as string;
    let password = formData.get('password') as string;
    let user = await getUser(email);

    if (user.length > 0) {
      redirect('/register?error=exists');
    } else {
      await createUser(email, password);
      redirect('/login');
    }
  }

  let error = searchParams?.error === 'exists' ? 'User already exists' : null;

  return (
    <div className="min-h-screen bg-black relative overflow-hidden flex items-center justify-center px-4">
      {/* Aurora Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-20%] left-[-20%] w-[50%] h-[50%] rounded-full bg-purple-600/15 blur-[150px] animate-pulse" />
        <div className="absolute top-[-20%] right-[-20%] w-[50%] h-[50%] rounded-full bg-blue-600/15 blur-[150px] animate-pulse delay-1000" />
        <div className="absolute bottom-[-20%] left-[10%] w-[50%] h-[50%] rounded-full bg-pink-600/15 blur-[150px] animate-pulse delay-2000" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[50%] h-[50%] rounded-full bg-cyan-600/15 blur-[150px] animate-pulse delay-700" />
      </div>

      <div className="w-full max-w-md">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <span className="font-heading font-bold text-2xl text-white">VibVib</span>
        </Link>

        {/* Form Card */}
        <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xl">
          {/* Top gradient line */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />

          <div className="px-6 py-8 sm:px-10">
            <div className="text-center mb-8">
              <h1 className="font-heading font-bold text-2xl text-white mb-2">
                Create Account
              </h1>
              <p className="text-gray-400 text-sm">
                Start creating amazing AI videos today
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <Form action={register}>
              <SubmitButton>Create Account</SubmitButton>
            </Form>

            <p className="text-center text-sm text-gray-400 mt-6">
              {'Already have an account? '}
              <Link href="/login" className="font-semibold text-purple-400 hover:text-purple-300 transition-colors">
                Sign in
              </Link>
              {' instead.'}
            </p>
          </div>

          {/* Bottom gradient line */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>

        {/* Back to home */}
        <div className="text-center mt-6">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
