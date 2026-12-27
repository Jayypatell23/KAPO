export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-navy-brand to-navy-deep text-white">
      <div className="h-14 w-14 animate-bounce rounded-2xl bg-gradient-to-br from-saffron-brand to-marigold-brand shadow-saffron" />
      <p className="mt-4 font-display text-lg font-extrabold tracking-wide text-sky-pale">
        Loading KAPO!...
      </p>
    </div>
  );
}
