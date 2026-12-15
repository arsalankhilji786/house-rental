import Link from "next/link";

export default function NotFound() {
  return (
    <div className="narrow">
      <h1>This page is not available</h1>
      <p>The home may have been rented or removed. <Link href="/explore">Search homes for rent</Link>.</p>
    </div>
  );
}
