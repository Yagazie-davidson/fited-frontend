import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">404</p>
      <h1 className="text-h1 font-semibold uppercase tracking-tight text-text-primary">Not found</h1>
      <Link
        href="/wardrobe"
        className="dw-focus font-mono text-caption uppercase tracking-wide text-text-primary underline underline-offset-2"
      >
        Back to wardrobe
      </Link>
    </main>
  );
}
