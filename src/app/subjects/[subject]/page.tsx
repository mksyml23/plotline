import { serverI18n } from "@/lib/locale";
import { localize } from "@/content/localize";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopicList } from "@/components/TopicList";
import { getSubject, subjects } from "@/content/catalog";

type Props = { params: Promise<{ subject: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => subjects.map((s) => ({ subject: s.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: localize(getSubject((await params).subject), (await serverI18n()).locale)?.title };
}

export default async function Page({ params }: Props) {
  const source = getSubject((await params).subject);
  if (!source) notFound();
  const subject = localize(source, (await serverI18n()).locale);
  return (
    <div className="page">
      <h1>{subject.title}</h1>
      <p>{subject.summary}</p>
      <TopicList subject={source} />
    </div>
  );
}
