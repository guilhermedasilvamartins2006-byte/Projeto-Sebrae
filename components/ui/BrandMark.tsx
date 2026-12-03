import Image from "next/image";

export default function BrandMark() {
  return (
    <span className="brand-mark">
      <Image src="/ste-logo.png" alt="STE" width={525} height={192} priority />
    </span>
  );
}
