import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-md bg-charcoal text-sm font-bold text-white">IH</span>
      <span className="font-semibold tracking-tight">OPIc IH Master</span>
    </Link>
  );
}
