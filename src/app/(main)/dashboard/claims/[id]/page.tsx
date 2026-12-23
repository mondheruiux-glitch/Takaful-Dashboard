import { ClaimFile } from "./_components/claim-file";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClaimFile id={decodeURIComponent(id)} />;
}
