import { Suspense } from "react";
import { getAnimeData, getRecommendedAnime, GENRE_MAP } from "@/lib/api";
import { getMangaAdaptation } from "@/lib/manga/service";
import AnimePageClient from "./AnimePageClient";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import Navbar from "@/components/Navbar";
import { generateAnimeMetadata } from "@/lib/seo/metadata";
import { JsonLd, createAnimeSeriesSchema, createBreadcrumbSchema } from "@/lib/seo/jsonld";

export const revalidate = 3600; // 1-hour ISR edge revalidation

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const p = await params;
  const data = await getAnimeData(p.slug);

  if (!data) {
    return {
      title: "Anime Not Found | AniWaveX",
      robots: { index: false, follow: true },
    };
  }

  return generateAnimeMetadata(data);
}

export default async function AnimePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await params;
  const data = await getAnimeData(p.slug);

  if (!data) {
    notFound();
  }

  const [recommendations, mangaAdaptation] = await Promise.all([
    getRecommendedAnime(data.slug, data.tags, data.title),
    getMangaAdaptation(data.title, data.anilistId).catch(() => null),
  ]);

  // Determine primary genre for breadcrumbs
  const primaryGenre = (data.tags || []).find(
    (t: string) => GENRE_MAP[t.toLowerCase()]
  );
  const primaryGenreSlug = primaryGenre ? primaryGenre.toLowerCase() : null;

  const breadcrumbItems = [
    { name: "Anime", path: "/anime" },
    ...(primaryGenreSlug
      ? [{ name: `${primaryGenre} Anime`, path: `/genre/${primaryGenreSlug}` }]
      : []),
    { name: data.title, path: `/anime/${data.slug}` },
  ];

  return (
    <>
      <JsonLd schema={createAnimeSeriesSchema(data)} />
      <JsonLd schema={createBreadcrumbSchema(breadcrumbItems)} />
      <Navbar />
      <div className="page-top-spacer" />
      <Suspense fallback={null}>
        <AnimePageClient
          data={data}
          recommendations={recommendations}
          mangaAdaptation={mangaAdaptation}
        />
      </Suspense>
    </>
  );
}
