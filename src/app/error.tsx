"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="narrow">
      <h1>This page did not load</h1>
      <p>Something went wrong on our side.</p>
      <button className="button" onClick={reset}>Try again</button>
    </div>
  );
}
