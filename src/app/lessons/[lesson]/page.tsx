import { serverI18n } from "@/lib/locale";
import { localize } from "@/content/localize";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/LessonPlayer";
import { getLesson, lessons } from "@/content/catalog";

type Props = { params: Promise<{ lesson: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(lessons).map((lesson) => ({ lesson }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: localize(getLesson((await params).lesson), (await serverI18n()).locale)?.title };
}

export default async function Page({ params }: Props) {
  const lesson = getLesson((await params).lesson);
  if (!lesson) notFound();
  return <LessonPlayer lesson={lesson} />;
}
