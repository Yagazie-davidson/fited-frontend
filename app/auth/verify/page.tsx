import { VerifyFlow } from "./verify-flow";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? (params.token[0] ?? null) : (params.token ?? null);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-8 px-6 py-24 md:px-12">
      <VerifyFlow token={token} />
    </main>
  );
}
