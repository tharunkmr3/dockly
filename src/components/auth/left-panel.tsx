'use client';

import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { ProgressiveBlur } from '@/components/motion-primitives/progressive-blur';

export function AuthLeftPanel() {
  const pathname = usePathname();

  const getContent = () => {
    switch (pathname) {
      case '/login':
        return {
          title: "Organize your tasks with ease",
          description: "Streamline your workflow, collaborate with your team, and achieve more with our intuitive task management platform."
        };
      case '/signup':
        return {
          title: "Join our community",
          description: "Create an account to start organizing your tasks, collaborating with your team, and boosting your productivity."
        };
      case '/forgot-password':
        return {
          title: "Reset your password",
          description: "Enter your email address and we'll send you instructions to reset your password."
        };
      case '/reset-password':
        return {
          title: "Create new password",
          description: "Your new password must be different from previously used passwords."
        };
      case '/verification':
        return {
          title: "Verify your email",
          description: "Please check your email for the verification link to complete your registration."
        };
      default:
        return {
          title: "Welcome to Dockly",
          description: "Your all-in-one task management solution for increased productivity and seamless collaboration."
        };
    }
  };

  const content = getContent();

  return (
    <div className="hidden lg:flex items-end bg-muted rounded-xl rounded-tr-none rounded-br-none overflow-hidden relative">
      <div className='relative size-full overflow-hidden'>
        <Image
          src='https://images.unsplash.com/photo-1535957998253-26ae1ef29506?q=80&w=3605&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'
          alt='Dockly Signup'
          className='object-cover'
          fill
          priority
        />
        <ProgressiveBlur
          className='pointer-events-none absolute bottom-0 left-0 h-[50%] w-full'
          blurIntensity={6}
        />
        <div className='absolute bottom-0 left-0'>
          <div className='flex flex-col items-start gap-2 p-8'>
            <h2 className="text-3xl font-bold">{content.title}</h2>
            <p className="text-neutral-200">{content.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
} 