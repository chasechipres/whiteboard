import { notFound } from "next/navigation";
import { getProblem, PROBLEMS } from "@/lib/problems/index.ts";
import { Pad } from "@/components/Pad.tsx";

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

export default async function PracticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const problem = getProblem(id);
  if (!problem) notFound();
  return <Pad problem={problem} />;
}
