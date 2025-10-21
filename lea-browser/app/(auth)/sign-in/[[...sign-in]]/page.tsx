/**
 * Sign In Page
 * Uses Clerk's pre-built SignIn component with LEA's dark theme
 */

import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md">
        <SignIn 
          appearance={{
            variables: {
              colorPrimary: '#FFFFFF',
              colorBackground: '#000000',
              colorInputBackground: '#0D0D0D',
              colorText: '#E8E8E8',
              colorTextSecondary: '#6B6B6B',
              fontFamily: 'var(--font-sans)',
              fontSize: '14px',
              borderRadius: '8px',
            },
            elements: {
              rootBox: 'mx-auto',
              card: 'bg-[#0D0D0D] border border-[#2A2A2A] shadow-2xl px-8 py-6',
              headerTitle: 'text-[#E8E8E8] text-2xl font-light tracking-wide',
              headerSubtitle: 'text-[#6B6B6B] text-sm mt-2',
              // Google button with premium neutral grey styling
              socialButtonsBlockButton: 
                '!bg-gradient-to-r !from-neutral-700 !to-neutral-800 !border-2 !border-neutral-600 !text-white hover:!from-neutral-600 hover:!to-neutral-700 hover:!border-neutral-500 !transition-all !duration-300 !shadow-lg !font-semibold !backdrop-blur-sm',
              socialButtonsBlockButtonText: '!font-semibold !text-white !drop-shadow-sm',
              // Primary button with premium neutral grey styling
              formButtonPrimary: 
                '!bg-gradient-to-r !from-neutral-700 !to-neutral-800 !text-white hover:!from-neutral-600 hover:!to-neutral-700 !font-semibold !py-3 !px-6 !transition-all !duration-300 !shadow-lg !border !border-neutral-600 !backdrop-blur-sm',
              // Input fields with premium neutral grey styling
              formFieldInput: 
                '!bg-neutral-800/50 !border-2 !border-neutral-600 !text-white !placeholder-neutral-400 focus:!border-neutral-400 focus:!ring-2 focus:!ring-neutral-400/20 !transition-all !duration-300 !backdrop-blur-sm',
              formFieldLabel: '!text-[#B0B0B0] !text-xs !uppercase !tracking-wider !font-semibold !mb-2',
              // Sign up link with better contrast
              footerActionLink: '!text-white hover:!text-[#B0B0B0] !transition-colors !font-medium',
              dividerLine: '!bg-[#3A3A3A]',
              dividerText: '!text-[#8A8A8A] !text-xs !uppercase !tracking-wide !font-medium',
              identityPreviewText: '!text-[#E8E8E8]',
              identityPreviewEditButton: '!text-[#B0B0B0] hover:!text-white !font-medium',
              formFieldErrorText: '!text-red-400 !text-sm !font-medium',
            },
          }}
        />
      </div>
    </div>
  );
}

