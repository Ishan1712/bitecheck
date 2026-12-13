export const metadata = { title: "Sign in · bitecheck" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 pt-10">
      <h1 className="font-display text-3xl font-bold tracking-tight">bitecheck</h1>
      <p className="text-[14px] text-ink-2">Enter your passcode. This device stays signed in for a year.</p>
      <form method="post" action="/api/login" className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next ?? "/"} />
        <input name="passcode" type="password" autoComplete="current-password" autoFocus required
          aria-label="Passcode" aria-invalid={error ? true : undefined}
          className="rounded-lg border border-rule bg-surface px-3 py-3 text-[16px]" />
        {error && <p role="alert" className="text-[13px] text-risk">That passcode didn&rsquo;t match.</p>}
        <button className="rounded-lg bg-accent px-4 py-3 text-[14px] font-semibold text-white">Sign in</button>
      </form>
      <p className="text-[12px] leading-relaxed text-ink-3">
        Anything logged while signed out is kept on this phone and sent after you sign in.
      </p>
    </div>
  );
}
