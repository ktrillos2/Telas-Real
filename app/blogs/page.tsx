import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, ChevronLeft, ChevronRight, Calendar } from "lucide-react"
import { client } from "@/sanity/lib/client"
import type { Metadata } from "next"
import { JsonLd, ORGANIZATION_REF } from "@/components/json-ld"
import { absoluteUrl } from "@/lib/seo"

export const revalidate = 3600 // Revalidate every hour

const POSTS_PER_PAGE = 9

function pageFrom(value?: string): number {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n > 1 ? n : 1
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }): Promise<Metadata> {
  const { page, q } = await searchParams
  const current = pageFrom(page)
  return {
    title: current > 1 ? `Blog de Telas: Guías y Consejos (página ${current})` : "Blog de Telas: Guías, Usos y Consejos de Confección",
    description:
      "Guías prácticas sobre tipos de telas, usos recomendados, cuidados, sublimación y confección. Aprende a elegir la tela ideal para cada proyecto con Telas Real.",
    alternates: { canonical: current > 1 ? `/blogs?page=${current}` : "/blogs" },
    // Los resultados de búsqueda no se indexan
    ...(q ? { robots: { index: false, follow: true } } : {}),
  }
}

/** Números de página a mostrar: 1 … 4 5 6 … 12 */
function pageNumbers(current: number, total: number): Array<number | "…"> {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total))
  const sorted = Array.from(pages).sort((a, b) => a - b)
  const out: Array<number | "…"> = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…")
    out.push(n)
  })
  return out
}

function formatDate(dateString: string) {
  if (!dateString) return ""
  return new Date(dateString).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export default async function BlogsPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const { page, q } = await searchParams
  const search = String(q || "").trim().slice(0, 80)
  const requestedPage = pageFrom(page)

  const { draftMode } = await import('next/headers')
  const { isEnabled: isDraftMode } = await draftMode()

  // Antes siempre se pedían los 9 primeros: "Siguiente" mostraba los mismos artículos
  const filter = `_type == "post" && (!defined(publishedAt) || publishedAt <= now())${search ? " && (title match $q || metaDescription match $q)" : ""}`
  const params = search ? { q: search.split(/\s+/).map((w) => `${w}*`) } : {}
  const fetchOptions = {
      perspective: isDraftMode ? 'previewDrafts' : 'published',
      stega: isDraftMode,
      token: isDraftMode ? process.env.SANITY_API_TOKEN : undefined,
  } as const
  const totalPosts: number = await client.fetch(`count(*[${filter}])`, params, fetchOptions)
  const totalPages = Math.max(1, Math.ceil(totalPosts / POSTS_PER_PAGE))
  const currentPage = Math.min(requestedPage, totalPages)
  const start = (currentPage - 1) * POSTS_PER_PAGE

  const posts = await client.fetch(`
    *[${filter}] | order(coalesce(publishedAt, _createdAt) desc) [${start}...${start + POSTS_PER_PAGE}] {
      _id,
      title,
      slug,
      "excerpt": metaDescription,
      mainImage {
        asset -> {
          url
        },
        alt
      },
      _createdAt,
      publishedAt
    }
  `, params, fetchOptions)

  const pageHref = (n: number) => {
    const qs = new URLSearchParams()
    if (search) qs.set("q", search)
    if (n > 1) qs.set("page", String(n))
    const str = qs.toString()
    return str ? `/blogs?${str}` : "/blogs"
  }

  return (
    <div className="min-h-screen">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Blog de Telas Real",
          description: "Guías sobre tipos de telas, usos, cuidados, sublimación y confección.",
          url: absoluteUrl("/blogs"),
          inLanguage: "es-CO",
          publisher: ORGANIZATION_REF,
          blogPost: (posts || [])
            .filter((p: any) => p?.slug?.current)
            .map((p: any) => ({
              "@type": "BlogPosting",
              headline: p.title,
              url: absoluteUrl(`/blog/${encodeURIComponent(p.slug.current)}`),
              ...(p.publishedAt || p._createdAt ? { datePublished: p.publishedAt || p._createdAt } : {}),
              ...(p.mainImage?.asset?.url ? { image: p.mainImage.asset.url } : {}),
            })),
        }}
      />
      <main>
        {/* Hero Section */}
        <section className="relative py-20 bg-gradient-to-b from-primary/5 to-background">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-light mb-4 text-balance">Blog de Telas Real</h1>
            <p className="text-xl font-light text-muted-foreground mb-6 text-pretty max-w-2xl mx-auto">
              Consejos, guías y tendencias del mundo de las telas
            </p>

            {/* Search Bar */}
            <form action="/blogs" method="get" role="search" className="max-w-2xl mx-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input type="search" name="q" defaultValue={search} placeholder="Buscar artículos..." aria-label="Buscar artículos" className="pl-10 h-12" />
              </div>
            </form>
            {search && (
              <p className="mt-4 text-sm text-muted-foreground">
                {totalPosts} {totalPosts === 1 ? "resultado" : "resultados"} para “{search}” ·{" "}
                <Link href="/blogs" className="text-primary underline-offset-4 hover:underline">Ver todos</Link>
              </p>
            )}
          </div>
        </section>

        {/* Blog Grid */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            {posts.length === 0 ? (
                <div className="text-center py-20">
                    <p className="text-muted-foreground">{search ? "No encontramos artículos con esa búsqueda." : "No hay artículos disponibles en este momento."}</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {posts.map((post: any) => (
                    <Link key={post._id} href={`/blog/${post.slug.current}`}>
                    <article className="group bg-background rounded-2xl overflow-hidden border border-border/40 hover:shadow-md transition-all duration-300 h-full flex flex-col">
                        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                            <Image
                            src={post.mainImage?.asset?.url || "/placeholder.svg"}
                            alt={post.mainImage?.alt || post.title}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                        </div>
                        <div className="p-6 flex flex-col flex-1">
                            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-3">
                                <span className="px-2 py-1 bg-primary/10 text-primary rounded-full uppercase tracking-wider">Blog</span>
                                <span>•</span>
                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(post.publishedAt || post._createdAt)}</span>
                            </div>
                            <h3
                                className="font-light text-2xl group-hover:text-primary transition-colors text-balance mb-3"
                            >
                                {post.title}
                            </h3>
                            <p className="text-sm font-light text-muted-foreground text-pretty line-clamp-3">
                                {post.excerpt || 'Descubre más sobre este artículo...'}
                            </p>
                        </div>
                    </article>
                    </Link>
                ))}
                </div>
            )}

            {/* Paginación */}
            {totalPages > 1 && (
                <nav aria-label="Páginas del blog" className="flex flex-wrap justify-center items-center gap-2 mt-16">
                {currentPage > 1 ? (
                    <Button variant="outline" size="sm" asChild>
                    <Link href={pageHref(currentPage - 1)} rel="prev">
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Anterior
                    </Link>
                    </Button>
                ) : null}

                {pageNumbers(currentPage, totalPages).map((n, i) =>
                    n === "…" ? (
                        <span key={`gap-${i}`} className="px-1 text-muted-foreground">…</span>
                    ) : (
                        <Button key={n} variant={n === currentPage ? "default" : "outline"} size="sm" className="min-w-9" asChild>
                        <Link href={pageHref(n)} aria-current={n === currentPage ? "page" : undefined}>{n}</Link>
                        </Button>
                    )
                )}

                {currentPage < totalPages ? (
                    <Button variant="outline" size="sm" asChild>
                    <Link href={pageHref(currentPage + 1)} rel="next">
                        Siguiente
                        <ChevronRight className="h-4 w-4 ml-1" />
                    </Link>
                    </Button>
                ) : null}
                </nav>
            )}
          </div>
        </section>

        {/* Newsletter */}
        <section className="py-16 bg-primary/5">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-light mb-4 text-balance">Suscríbete a Nuestro Newsletter</h2>
            <p className="text-xl font-light text-muted-foreground mb-8 text-pretty max-w-2xl mx-auto">
              Recibe las últimas tendencias, consejos y ofertas directamente en tu correo
            </p>
            <div className="max-w-md mx-auto flex gap-2">
              <Input
                type="email"
                placeholder="Tu correo electrónico"
                className="bg-background"
              />
              <Button size="lg" className="font-medium">
                Suscribirse
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
