import Link from "next/link";

export type BreadcrumbItem = {
  name: string;
  href?: string;
};

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      className="breadcrumb"
      aria-label="Breadcrumb"
      style={{ margin: "0 0 1rem", fontSize: "0.9rem" }}
    >
      <ol style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", listStyle: "none", margin: 0, padding: 0 }}>
        {items.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            {index > 0 && <span aria-hidden="true" style={{ marginRight: "0.35rem" }}>/</span>}
            {item.href ? <Link href={item.href}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
