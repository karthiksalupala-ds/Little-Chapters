import Link from "next/link";

import { registerAction } from "@/app/(auth)/actions";
import { Brand } from "@/components/brand";
import { VoiceDictatedInput } from "@/components/ai-assisted-textarea";

export const instant = false;

type RegisterPageProps = { searchParams: Promise<{ error?: string }> };

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { error } = await searchParams;

  return <div className="auth-page">
    <aside className="auth-aside auth-aside-register"><Brand inverted /><div aria-hidden="true" className="auth-photo auth-photo-register" /><p className="auth-quote">&ldquo;The smallest moments become the stories we return to.&rdquo;<small>Your private family archive starts here.</small></p></aside>
    <main className="auth-main"><section className="auth-panel"><p className="eyebrow">Your family home</p><h1 className="display auth-title">Create your account.</h1><p className="auth-copy">A private, thoughtful place for every little chapter.</p>{error ? <p className="form-alert" role="alert">{error}</p> : null}<form action={registerAction} className="form-stack"><div className="field"><label className="field-label" htmlFor="name">Your name</label><VoiceDictatedInput context="profile" autoComplete="name" className="field-input" id="name" name="name" required maxLength={120} /></div><div className="field"><label className="field-label" htmlFor="email">Email</label><input autoComplete="email" className="field-input" id="email" name="email" type="email" required /></div><div className="field"><label className="field-label" htmlFor="password">Password</label><input autoComplete="new-password" className="field-input" id="password" minLength={8} name="password" type="password" required /></div><button className="button button-primary" type="submit">Create account</button></form><p className="form-footnote">Already have an account? <Link href="/login">Log in</Link></p></section></main>
  </div>;
}
