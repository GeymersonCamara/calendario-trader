export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4">
      <p
        role="status"
        className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
      >
        {message}
      </p>
    </div>
  );
}
