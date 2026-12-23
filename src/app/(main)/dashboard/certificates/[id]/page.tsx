import { CertificateFile } from "./_components/certificate-file";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CertificateFile id={decodeURIComponent(id)} />;
}
