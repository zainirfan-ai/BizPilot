import { Suspense } from 'react';
import { Metadata } from 'next';
import SignupForm from './signup-form';

export const metadata: Metadata = {
  title: 'Sign up',
  description: 'Create your BizPilot account and start managing your shop with inventory, orders, and AI insights.',
};

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Loading...</div>}>
      <SignupForm />
    </Suspense>
  );
}
