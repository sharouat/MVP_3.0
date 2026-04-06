export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-neutral-50 to-neutral-100 px-4">
      <div className="card max-w-md text-center">
        <div className="mb-6">
          <h1 className="mb-2 text-4xl font-bold text-primary">ARAMIS</h1>
          <p className="text-neutral-600">ML Experimentation Platform — V1</p>
        </div>

        <div className="mb-8 space-y-2 text-left">
          <p className="text-sm text-neutral-700">
            <span className="font-semibold">Status:</span> Foundation Phase
          </p>
          <p className="text-sm text-neutral-700">
            <span className="font-semibold">Architecture:</span> Monorepo with Next.js, Hono, PostgreSQL
          </p>
          <p className="text-sm text-neutral-700">
            <span className="font-semibold">Stack:</span> TypeScript, Zod, Tailwind CSS, TanStack Query
          </p>
        </div>

        <div className="space-y-3">
          <button className="btn-primary w-full">
            Get Started
          </button>
          <button className="btn-secondary w-full">
            Documentation
          </button>
        </div>

        <div className="mt-6 border-t border-neutral-200 pt-6">
          <p className="text-xs text-neutral-500">
            Wave 0: Foundations — Monorepo, Schemas, Design System
          </p>
        </div>
      </div>
    </main>
  );
}
