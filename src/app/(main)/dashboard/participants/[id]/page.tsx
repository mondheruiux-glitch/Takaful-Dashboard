import { ParticipantFile } from "./_components/participant-file";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ParticipantFile id={decodeURIComponent(id)} />;
}
