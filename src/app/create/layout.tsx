import type { Metadata } from "next";
import { serverI18n } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await serverI18n()).t("Create a course") };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
