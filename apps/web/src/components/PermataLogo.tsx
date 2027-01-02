import Image from "next/image";

type PermataLogoProps = {
  tone: "light" | "dark";
  size: number;
  className?: string;
  loading?: "eager" | "lazy";
};

// Tone follows the surface behind the logo. The adjacent wordmark names the brand.
export default function PermataLogo({
  tone,
  size,
  className = "",
  loading = "eager",
}: PermataLogoProps) {
  return (
    <Image
      src={tone === "dark" ? "/permata-dark.png" : "/permata.png"}
      alt=""
      width={size}
      height={size}
      loading={loading}
      unoptimized
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
