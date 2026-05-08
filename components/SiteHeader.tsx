import Link from "next/link";

export default function SiteHeader() {
  return (
    <Link
      href="/"
      className="fixed top-4 left-4 sm:top-6 sm:left-6 z-10 font-serif text-base sm:text-lg text-[#a8a8a8] hover:text-[#f5f5f5] transition-colors duration-200 no-underline"
    >
      FrameNotes
    </Link>
  );
}
