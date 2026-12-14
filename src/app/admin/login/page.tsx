import { redirect } from 'next/navigation';
import { currentStaff } from '@/lib/auth';
import { signInAction } from '../actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentStaff()) redirect('/admin');
  const { error } = await searchParams;
  return (
    <div style={{ maxWidth: 420, margin: '0 auto' }}>
      <h1 className="page-title">Sign in</h1>
      {error && <p className="flash err" role="alert">{error === 'rate' ? 'Too many attempts. Try again in 15 minutes.' : 'Email or password is incorrect.'}</p>}
      <form action={signInAction} className="panel" style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <label className="field">Email<input name="email" type="email" required autoComplete="username" /></label>
        <label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn btn-primary" type="submit">Sign in</button>
      </form>
    </div>
  );
}
