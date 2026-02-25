'use client';

import Link from 'next/link';
import { Play, Sparkles, Zap, Wand2, Film, Palette } from 'lucide-react';
import { useEffect, useRef } from 'react';

const videos = [
  '/video/video-1.mp4',
  '/video/video-2.mp4',
  '/video/video-3.mp4',
  '/video/video-4.mp4',
  '/video/video-5.mp4',
  '/video/video-6.mp4',
  '/video/video-7.mp4',
  '/video/video-8.mp4',
];

const features = [
  {
    icon: <Wand2 className="w-6 h-6" />,
    title: 'AI-Powered Creation',
    description: 'Transform text prompts into stunning videos with cutting-edge AI technology.',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Lightning Fast',
    description: 'Generate professional-quality videos in seconds, not hours.',
  },
  {
    icon: <Palette className="w-6 h-6" />,
    title: 'Multiple Styles',
    description: 'Choose from various artistic styles to match your vision.',
  },
  {
    icon: <Film className="w-6 h-6" />,
    title: 'HD Quality Output',
    description: 'Export in high definition, perfect for social media and professional use.',
  },
];

const stats = [
  { value: '10M+', label: 'Videos Created' },
  { value: '500K+', label: 'Active Users' },
  { value: '99%', label: 'Satisfaction Rate' },
];

export default function LandingClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    videoRefs.current.forEach((video) => {
      if (video) {
        video.play().catch((err) => {
          console.log('Autoplay prevented:', err);
        });
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-black overflow-hidden">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/20 blur-[120px] animate-pulse" />
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[120px] animate-pulse delay-1000" />
        <div className="absolute bottom-[-10%] left-[20%] w-[40%] h-[40%] rounded-full bg-pink-600/20 blur-[120px] animate-pulse delay-2000" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-600/20 blur-[120px] animate-pulse delay-700" />
      </div>

      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="font-heading font-bold text-xl text-white">VibVib</span>
              </Link>
            </div>
            <div className="flex items-center gap-4">
              {!isLoggedIn ? (
                <>
                  <Link href="/login" className="text-gray-300 hover:text-white transition-colors duration-200">
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:opacity-90 transition-opacity duration-200 cursor-pointer"
                  >
                    Get Started
                  </Link>
                </>
              ) : (
                <Link
                  href="/protected"
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:opacity-90 transition-opacity duration-200 cursor-pointer"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-gray-300">Powered by Advanced AI</span>
          </div>

          <h1 className="font-heading font-bold text-5xl sm:text-6xl lg:text-7xl text-white mb-6 leading-tight">
            Create Stunning{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              AI Videos
            </span>
            <br />
            in Seconds
          </h1>

          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Transform your ideas into captivating visual content. No editing skills required.
            Just describe what you want, and let AI do the magic.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href={isLoggedIn ? '/protected' : '/register'}
              className="group px-8 py-4 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 text-white font-semibold text-lg hover:shadow-lg hover:shadow-purple-500/25 transition-all duration-200 cursor-pointer flex items-center gap-2"
            >
              <Play className="w-5 h-5 fill-white group-hover:scale-110 transition-transform duration-200" />
              {isLoggedIn ? 'Go to Dashboard' : 'Start Creating Free'}
            </Link>
            <Link
              href="#showcase"
              className="px-8 py-4 rounded-xl border border-white/20 text-white font-semibold text-lg hover:bg-white/5 transition-all duration-200 cursor-pointer"
            >
              View Examples
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="font-heading font-bold text-3xl sm:text-4xl bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="showcase" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-white mb-4">
              AI-Generated{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                Masterpieces
              </span>
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Explore videos created by our community using VibVib&apos;s AI technology
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {videos.map((video, index) => (
              <div
                key={index}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-purple-500/50 transition-all duration-300"
              >
                <video
                  ref={(el) => {
                    videoRefs.current[index] = el;
                  }}
                  src={video}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-white mb-4">
              Why Choose{' '}
              <span className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
                VibVib?
              </span>
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Everything you need to create professional AI videos
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/30 hover:bg-white/10 transition-all duration-300 group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-200">
                  <div className="text-purple-400">{feature.icon}</div>
                </div>
                <h3 className="font-heading font-semibold text-xl text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-400 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl text-white mb-4">
              How It{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-pink-400 bg-clip-text text-transparent">
                Works
              </span>
            </h2>
          </div>

          <div className="space-y-6">
            {[
              { step: '01', title: 'Describe Your Vision', desc: 'Write a simple text prompt describing the video you want to create.' },
              { step: '02', title: 'Choose Your Style', desc: 'Select from various artistic styles to match your creative vision.' },
              { step: '03', title: 'Generate & Download', desc: 'Let AI work its magic and download your stunning video in seconds.' },
            ].map((item, index) => (
              <div
                key={index}
                className="flex items-start gap-6 p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all duration-300"
              >
                <div className="font-heading font-bold text-5xl text-white/10 shrink-0">{item.step}</div>
                <div>
                  <h3 className="font-heading font-semibold text-xl text-white mb-2">{item.title}</h3>
                  <p className="text-gray-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative p-8 sm:p-12 rounded-3xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-pink-600/20 to-cyan-600/20" />
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            <div className="relative text-center">
              <Sparkles className="w-12 h-12 text-purple-400 mx-auto mb-6" />
              <h2 className="font-heading font-bold text-3xl sm:text-4xl text-white mb-4">
                Ready to Create?
              </h2>
              <p className="text-gray-300 text-lg mb-8 max-w-xl mx-auto">
                Join thousands of creators already using VibVib to bring their ideas to life.
              </p>
              <Link
                href={isLoggedIn ? '/protected' : '/register'}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-white text-black font-semibold text-lg hover:bg-gray-100 transition-colors duration-200 cursor-pointer"
              >
                <Zap className="w-5 h-5" />
                {isLoggedIn ? 'Go to Dashboard' : 'Start Creating Now'}
              </Link>
              <p className="text-gray-500 text-sm mt-4">Free to start • No credit card required</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-heading font-semibold text-white">VibVib</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-gray-500">
            <Link href="/login" className="hover:text-white transition-colors duration-200">Login</Link>
            <Link href="/register" className="hover:text-white transition-colors duration-200">Sign Up</Link>
            <a href="#" className="hover:text-white transition-colors duration-200">Privacy</a>
            <a href="#" className="hover:text-white transition-colors duration-200">Terms</a>
          </div>
          <p className="text-sm text-gray-600">© 2025 VibVib. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

