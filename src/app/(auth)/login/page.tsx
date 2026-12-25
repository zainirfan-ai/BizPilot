import { Suspense } from 'react';
import { Metadata } from 'next';
import LoginForm from './login-form';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to your BizPilot account to manage products, customers, orders, and AI insights.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
