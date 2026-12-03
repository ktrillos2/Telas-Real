import { ProductCard } from "@/components/product-card"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { client } from "@/sanity/lib/client"
import { groq } from "next-sanity"
import { ACTIVE_PROMOTION_QUERY, type PromotionSettings } from "@/lib/promotions"
import { HOME_PICKS_QUERY, HOME_PRODUCT_PROJECTION, OFFER_CANDIDATE_FILTER, isOfferProduct, isOutOfStock, mapHomeProduct, mergePicked, offerCandidateParams, type HomePicks } from "@/lib/home-picks"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"

export async function OffersCarousel() {
  let products: any[] = []

  try {
    // Telas rebajadas: precio de oferta, etiqueta/categoría "oferta" o % de la promoción activa
    // (las de la promoción se filtran con el mismo cálculo de precio de la tienda)
    const [picks, promo] = await Promise.all([
      client.fetch<HomePicks | null>(HOME_PICKS_QUERY, {}, { next: { revalidate: 600 } }).catch(() => null),
      client.fetch<PromotionSettings | null>(ACTIVE_PROMOTION_QUERY, {}, { next: { revalidate: 600 } }).catch(() => null),
    ])
    const data = await client.fetch(groq`
      *[_type == "product" && stockStatus != "outOfStock" && stock_status != "outofstock" && count(images) > 0 && !(
        references(*[_type == "category" && (slug.current in ["tijeras", "hilos", "insumos"])]._id) ||
        title match "*tijera*" || title match "*hilo*" || slug.current match "*tijera*" || slug.current match "*hilo*"
      ) && ${OFFER_CANDIDATE_FILTER}] | order(_createdAt desc) [0...120] ${HOME_PRODUCT_PROJECTION}
    `, offerCandidateParams(promo), { next: { revalidate: 3600 } })

    const selected = (picks?.ofertas || []).filter((p: any) => p?._id && !isOutOfStock(p)).map(mapHomeProduct)
    const offers = (data || []).filter((p: any) => isOfferProduct(p, promo)).map(mapHomeProduct)
    products = mergePicked(selected, offers, !!picks?.ofertasOnlySelected).slice(0, 24)
  } catch (error) {
    console.error("Failed to fetch offers", error)
  }

  if (products.length === 0) return null

  return (
    <section className="py-8 md:py-10 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-6 md:mb-8">
          <h2 className="text-3xl md:text-4xl font-light mb-2 text-primary">Ofertas</h2>
          <p className="text-lg font-light text-muted-foreground">
            Aprovecha nuestros mejores descuentos
          </p>
        </div>

        <div className="relative px-4 md:px-12">
          {/* MOBILE 2x2 CAROUSEL */}
          <div className="md:hidden w-full relative">
            <Carousel
              opts={{ align: "start", loop: false }}
              className="w-full"
            >
              <CarouselContent className="-ml-4">
                {Array.from({ length: Math.ceil(products.length / 4) }).map((_, chunkIndex) => {
                  const chunk = products.slice(chunkIndex * 4, chunkIndex * 4 + 4)
                  return (
                    <CarouselItem key={chunkIndex} className="pl-4 basis-full">
                      <div className="grid grid-cols-2 gap-4">
                        {chunk.map((product, index) => (
                          <div key={product.id} className="w-full">
                            <ProductCard
                              {...product}
                              priority={chunkIndex === 0 && index < 4}
                              sizes="(max-width: 768px) 50vw"
                            />
                          </div>
                        ))}
                      </div>
                    </CarouselItem>
                  )
                })}
              </CarouselContent>
              <div className="flex justify-center gap-6 mt-6 pb-0">
                <CarouselPrevious className="static transform-none h-10 w-10 border-primary bg-background hover:bg-muted shadow-sm flex items-center justify-center" />
                <CarouselNext className="static transform-none h-10 w-10 border-primary bg-background hover:bg-muted shadow-sm flex items-center justify-center" />
              </div>
            </Carousel>
          </div>

          {/* DESKTOP CAROUSEL */}
          <Carousel
            opts={{
              align: "start",
              loop: true,
            }}
            className="hidden md:block w-full"
          >
            <CarouselContent className="-ml-4">
              {products.map((product) => (
                <CarouselItem key={product.id} className="pl-4 basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5">
                  <ProductCard
                    {...product}
                    priority={false}
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-0 md:-left-12" />
            <CarouselNext className="right-0 md:-right-12" />
          </Carousel>
        </div>

        <div className="mt-6 text-center hidden md:block">
          <Link href="/tienda">
            <Button variant="outline" className="text-primary border-primary hover:bg-primary hover:text-white">Ver Todos los Productos</Button>
          </Link>
        </div>
        <div className="mt-6 text-center md:hidden">
          <Link href="/tienda">
            <Button variant="outline" className="text-primary border-primary hover:bg-primary hover:text-white">Ver Todos los Productos</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
