import Link from "next/link";

export default async function ReferPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <div className="min-h-screen bg-[#000] text-[#fafafa] flex flex-col items-center justify-center px-6">
      <h1 className="text-2xl font-medium text-[#E1FF00] mb-2">buildnight</h1>
      <p className="text-[#a3a3a3] mb-6">
        Te invitaron a BuildNight. Registrate y contanos tu idea.
      </p>
      <Link
        href="/"
        className="text-[#E1FF00] hover:underline text-[15px]"
      >
        Ir al chat →
      </Link>
    </div>
  );
}
