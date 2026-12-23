// In-app navigation only needs a small indicator while the page streams.
export default function Loading() {
  return (
    <div className="sz-route-loading" role="status">
      <span className="sr-only">Loading…</span>
    </div>
  );
}
