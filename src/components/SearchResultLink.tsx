"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

type SearchResultLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick" | "scroll"> & {
  href: string;
};

export function SearchResultLink({ href, ...props }: SearchResultLinkProps) {
  const router = useRouter();

  return (
    <Link
      {...props}
      href={`${href}#rental-results`}
      scroll={false}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        document.getElementById("rental-results")?.scrollIntoView({
          behavior: "auto",
          block: "start",
        });
        router.push(href, { scroll: false });
      }}
    />
  );
}
