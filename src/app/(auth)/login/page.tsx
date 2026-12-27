import Link from "next/link";

import { loginAction } from "@/app/(auth)/actions";
import { Brand } from "@/components/brand";

export const instant = false;

type LoginPageProps = { searchParams: Promise<{ error?: string }> };

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <div className="auth-page auth-page-login">
      <aside className="auth-aside auth-aside-login">
        <Brand inverted />
        <div aria-hidden="true" className="auth-photo auth-photo-login" />
        <p className="auth-quote">
          &ldquo;Welcome back to the story your family is writing.&rdquo;
          <small>Your memories are waiting, privately and safely.</small>
        </p>
      </aside>
      <main className="auth-main">
        <section aria-labelledby="login-title" className="auth-panel auth-panel-login">
          <p className="eyebrow">Welcome back</p>
          <h1 className="display auth-title" id="login-title">Pick up the story.</h1>
          <p className="auth-copy">Sign in to return to your family&apos;s little chapters.</p>
          {error ? <p className="form-alert" role="alert">{error}</p> : null}
          <form action={loginAction} className="form-stack">
            <div className="field">
              <label className="field-label" htmlFor="email">Email</label>
              <input autoComplete="email" className="field-input" defaultValue="demo@littlechapters.app" id="email" name="email" type="email" required />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="password">Password</label>
              <input autoComplete="current-password" className="field-input" defaultValue="LittleChaptersDemo26!" id="password" name="password" type="password" required />
            </div>
            <button className="button button-primary" type="submit">Log in</button>
          </form>
          <p className="form-footnote">New here? <Link href="/register">Create an account</Link></p>
        </section>
      </main>
    </div>
  );
}
