import Image from "next/image";

export function Logo({ className = "h-9 sm:h-12" }: { className?: string }) {
  return (
    <Image
      src="/images/logo-eg-creation.svg"
      alt="E-G Création — Tailleur à Paris"
      width={298}
      height={76}
      unoptimized
      className={`${className} w-auto`}
    />
  );
}
