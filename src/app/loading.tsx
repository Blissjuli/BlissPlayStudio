// A real loading skeleton for route transitions; no blank white flash.
export default function Loading() {
  return (
    <main className="wb-route-loading" aria-busy="true" aria-label="Loading page">
      <div className="wb-route-skeleton wb-route-skeleton-nav" />
      <div className="wb-route-skeleton wb-route-skeleton-title" />
      <div className="wb-route-skeleton wb-route-skeleton-line" />
      <div className="wb-route-skeleton wb-route-skeleton-line short" />
      <div className="wb-route-grid">
        <div className="wb-route-skeleton" />
        <div className="wb-route-skeleton" />
        <div className="wb-route-skeleton" />
      </div>
    </main>
  );
}
