"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { offerLabel } from "@/lib/offer-label"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProductDetailTabs } from "@/components/product-detail-tabs"
import { ProductReviews } from "@/components/product-reviews"
import { ProductCard } from "@/components/product-card"
import { DesignSelector } from "@/components/design-selector"
import { VolumePriceTable } from "@/components/volume-price-table"
import { RollPurchase, SaleModeToggle, type SaleMode } from "@/components/roll-purchase"
import { useVolumePricing } from "@/lib/hooks/use-volume-pricing"
import { matchPriceRow, rollInfo, rollQuote, ROLL_NAME_SUFFIX } from "@/lib/volume-pricing"
import { EventTagBadge } from "@/components/event-tag-badge"
import { BEST_SELLER_LABEL, useIsBestSeller } from "@/lib/hooks/use-best-seller"
import { effectiveSalePrice } from "@/lib/promotions"
import { badgeInlineStyle, hasBadgeStyle } from "@/lib/badge-style"
import Image from "next/image"
import { Minus, Plus, ShoppingCart, CreditCard, Info, Search, Truck, Check, Star, FileText, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCart } from "@/lib/contexts/CartContext"
import { useHomeDataContext } from "@/lib/contexts/HomeDataContext"
import { toast } from "sonner"
import { stegaClean } from "next-sanity"
import { DotLottieReact } from '@lottiefiles/dotlottie-react'
import { InlineCalculator } from "@/components/inline-calculator"
import { ShippingDispatchNotice } from "@/components/shipping-dispatch-notice"
import { isFinishedProduct, isUnitProduct } from "@/lib/utils"
import { getWhatsAppUrl } from "@/lib/utils/whatsapp"
import { openWhatsAppTracked } from "@/lib/whatsapp-origin"
import * as fpixel from "@/lib/fpixel"
import * as gtag from "@/lib/gtag"

interface ProductProps {
    product: any
    featuredProducts: any[]
    initialReviews?: any[]
    /** Diseño sublimado preseleccionado (?diseno=<id>, ej. desde una colección comercial) */
    initialDesignId?: string
}

interface ColorSwatchItemProps {
    variant: any
    isSelected: boolean
    onSelect: (variant: any) => void
    containerRef: React.RefObject<HTMLDivElement | null>
}

function ColorSwatchItem({
    variant,
    isSelected,
    onSelect,
    containerRef,
}: ColorSwatchItemProps) {
    const slotRef = useRef<HTMLDivElement>(null)
    const [isHovered, setIsHovered] = useState(false)
    const [expandLeft, setExpandLeft] = useState(false)

    const updateExpandDirection = () => {
        if (slotRef.current && containerRef.current) {
            const slotRect = slotRef.current.getBoundingClientRect()
            const containerRect = containerRef.current.getBoundingClientRect()
            const spaceOnRight = containerRect.right - slotRect.left
            setExpandLeft(spaceOnRight < 175)
        }
    }

    useEffect(() => {
        if (isSelected) {
            updateExpandDirection()
            const timer = setTimeout(updateExpandDirection, 80)
            return () => clearTimeout(timer)
        }
    }, [isSelected])

    const handleMouseEnter = () => {
        updateExpandDirection()
        setIsHovered(true)
    }

    const handleMouseLeave = () => {
        setIsHovered(false)
    }

    const isExpanded = isHovered

    return (
        <div ref={slotRef} className="relative w-10 h-10 flex-shrink-0">
            <button
                type="button"
                onClick={() => onSelect(variant)}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onFocus={handleMouseEnter}
                onBlur={handleMouseLeave}
                className={`group absolute top-0 h-10 rounded-full border transition-all duration-300 ease-out cursor-pointer select-none motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    expandLeft ? "right-0 flex flex-row-reverse" : "left-0 flex flex-row"
                } items-center ${
                    isExpanded ? "w-max max-w-[220px] shadow-lg bg-background z-40 border-primary ring-2 ring-primary/30" : "w-10 overflow-hidden bg-background z-10"
                } ${
                    isSelected
                        ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 shadow-sm"
                        : "border-border/80 hover:border-primary/50"
                }`}
                title={`${variant.name} ($${(variant.price || 0).toLocaleString()})`}
            >
                {/* Soft brand tint for selected variant */}
                <div
                    className={`absolute inset-0 rounded-full transition-colors duration-300 pointer-events-none ${
                        isSelected ? "bg-primary/10" : "bg-transparent"
                    }`}
                />

                {/* Circular image thumbnail (always exact 40x40 circle) */}
                <div className="relative h-10 w-10 aspect-square rounded-full overflow-hidden flex-shrink-0 bg-muted z-10">
                    {variant.thumbnail ? (
                        <Image
                            src={variant.thumbnail}
                            alt={variant.name}
                            fill
                            className={`object-cover transition-transform duration-300 ${
                                isHovered ? "scale-110" : ""
                            }`}
                            sizes="40px"
                        />
                    ) : (
                        <span
                            className="w-full h-full block"
                            style={{ backgroundColor: variant.toneHex || "#e2e8f0" }}
                        />
                    )}
                    {/* Active checkmark badge for selected variant */}
                    {isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full z-20 pointer-events-none">
                            <Check className="w-4 h-4 text-white drop-shadow stroke-[3]" />
                        </div>
                    )}
                </div>

                {/* Expanded text label that overlays without moving adjacent swatches (only on hover) */}
                <div
                    className={`overflow-hidden transition-all duration-300 ease-out flex items-center whitespace-nowrap min-w-0 z-10 ${
                        isExpanded
                            ? expandLeft
                                ? "max-w-[170px] opacity-100 pr-2 pl-3.5"
                                : "max-w-[170px] opacity-100 pl-2 pr-3.5"
                            : "max-w-0 opacity-0 p-0"
                    }`}
                >
                    <span
                        className={`truncate text-xs sm:text-sm font-semibold tracking-normal transition-transform duration-300 ease-out inline-block ${
                            isSelected
                                ? "text-primary translate-x-0 font-bold"
                                : isHovered
                                ? "text-foreground translate-x-0"
                                : expandLeft
                                ? "translate-x-2"
                                : "-translate-x-2"
                        }`}
                    >
                        {variant.name}
                    </span>
                </div>
            </button>
        </div>
    )
}

/** Versión pequeña de una imagen de Sanity (para miniaturas del carrito) */
const cartThumb = (url?: string) =>
    url && url.includes("cdn.sanity.io") ? `${url.split("?")[0]}?auto=format&w=300&h=300&fit=crop&q=75` : url

export default function ClientProductView({ product, featuredProducts, initialReviews = [], initialDesignId }: ProductProps) {
    const isDemoProduct = Boolean(product?.isDemo || product?.id === 'satin-colores-prueba' || product?.slug === 'satin-colores-prueba' || product?.isPurchasable === false);
    const [activeDetailTab, setActiveDetailTab] = useState<string>("spec-sheet");
    const reviewsCount = initialReviews.length;
    const reviewsAverage = reviewsCount > 0
        ? initialReviews.reduce((acc: number, r: any) => acc + (r.rating || 5), 0) / reviewsCount
        : 5.0;
    const [quantity, setQuantity] = useState(1)
    // Venta por rollo cerrado: productos de rollo, o la tela por metros con su producto de rollo ligado ("Por metros | Rollo cerrado")
    const [saleMode, setSaleMode] = useState<SaleMode>("meters")
    const [rolls, setRolls] = useState(1)
    const [selectedImageIndex, setSelectedImageIndex] = useState(0)
    const mobileSliderRef = useRef<HTMLDivElement>(null)
    const swatchesContainerRef = useRef<HTMLDivElement>(null)
    const isManualScrollingRef = useRef(false)
    const router = useRouter()

    const handleMobileScroll = () => {
        if (!mobileSliderRef.current || isManualScrollingRef.current) return
        const el = mobileSliderRef.current
        const width = el.offsetWidth
        if (width <= 0) return
        const newIndex = Math.round(el.scrollLeft / width)
        if (newIndex >= 0 && newIndex !== selectedImageIndex && newIndex < activeImages.length) {
            setSelectedImageIndex(newIndex)
        }
    }

    const thumbsRef = useRef<HTMLDivElement>(null)
    const goToImage = (step: number) => {
        const total = activeImages?.length || 0
        if (total < 2) return
        const next = (selectedImageIndex + step + total) % total
        scrollToSlide(next)
        const thumb = thumbsRef.current?.children[next] as HTMLElement | undefined
        thumb?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }
    const scrollThumbs = (dir: number) => thumbsRef.current?.scrollBy({ top: dir * 192, behavior: "smooth" })

    const scrollToSlide = (index: number) => {
        setSelectedImageIndex(index)
        setSelectedDesign(null)
        if (mobileSliderRef.current) {
            isManualScrollingRef.current = true
            const width = mobileSliderRef.current.offsetWidth
            mobileSliderRef.current.scrollTo({
                left: index * width,
                behavior: "smooth"
            })
            setTimeout(() => {
                isManualScrollingRef.current = false
            }, 350)
        }
    }

    useEffect(() => {
        if (product && product.id) {
            fpixel.event('ViewContent', {
                content_ids: [product.id],
                content_name: product.name,
                content_type: 'product',
                value: product.sale_price || product.regular_price || 0,
                currency: 'COP'
            })
            gtag.event('view_item', {
                currency: 'COP',
                value: product.sale_price || product.regular_price || 0,
                items: [{
                    item_id: product.id.toString(),
                    item_name: product.name,
                    price: product.sale_price || product.regular_price || 0
                }]
            })
        }
    }, [product])

    // State for selected design
    const [selectedDesign, setSelectedDesign] = useState<{
        category: string;
        design: string;
        isCustom: boolean;
        name?: string;
    } | null>(null)

    // State for color variant search & family filter
    const [colorSearch, setColorSearch] = useState("")
    const [selectedToneFilter, setSelectedToneFilter] = useState("Todos")

    // Función para detectar si es producto de sublimado
    const isSublimadoProduct = useCallback(() => {
        if (!product) return false
        if (product.designSelectionEnabled) return true

        const slug = (product.slug || '').toLowerCase()
        const name = (product.name || product.title || '').toLowerCase()
        if (slug.includes('sublimad') || name.includes('sublimad')) return true

        const hasSublimadoCategory = product.categories?.some((cat: any) => {
            const cSlug = typeof cat.slug === 'string' ? cat.slug : cat.slug?.current || ''
            const cName = cat.name || cat.title || ''
            return cSlug.toLowerCase().includes('sublimado') || cName.toLowerCase().includes('sublimado')
        })
        const inSlugs = product.categorySlugs?.some((s: string) => (s || '').toLowerCase().includes('sublimad'))
        return Boolean(hasSublimadoCategory || inSlugs)
    }, [product])

    // Filter only in-stock color variants (hide all out of stock variations, and always empty for sublimated products)
    const inStockColorVariants = useMemo(() => {
        if (isSublimadoProduct() || !product.colorVariants || product.colorVariants.length === 0) return []
        return product.colorVariants.filter((v: any) => 
            v.stockStatus !== 'outOfStock' && 
            v.stockStatus !== 'outofstock' &&
            v.stock_status !== 'outOfStock' &&
            v.stock_status !== 'outofstock'
        )
    }, [product.colorVariants, isSublimadoProduct])

    // State for selected color variant (for grouped fabrics like Brush or Satin)
    const initialVariant = useMemo(() => {
        if (isSublimadoProduct()) return null
        const variants = inStockColorVariants.length > 0 ? inStockColorVariants : (product.colorVariants || [])
        if (variants.length === 0) return null
        if (product.selectedColorSlug) {
            const found = variants.find(
                (v: any) => v.slug === product.selectedColorSlug || v.id === product.selectedColorSlug || v.name?.toLowerCase() === product.selectedColorSlug.toLowerCase()
            )
            if (found) return found
        }
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search)
            const colorParam = params.get('color')
            if (colorParam) {
                const found = variants.find(
                    (v: any) => v.slug === colorParam || v.id === colorParam || v.name?.toLowerCase() === colorParam.toLowerCase()
                )
                if (found) return found
            }
        }
        return variants.find((v: any) => v.stockStatus === 'inStock') || variants[0]
    }, [product, inStockColorVariants, isSublimadoProduct])

    const [selectedColorVariant, setSelectedColorVariant] = useState<any>(initialVariant)

    useEffect(() => {
        if (initialVariant) {
            setSelectedColorVariant(initialVariant)
        }
    }, [initialVariant])

    const handleSelectVariant = (variant: any) => {
        setSelectedColorVariant(variant)
        setSelectedImageIndex(0)
        setSelectedDesign(null)
        if (mobileSliderRef.current) {
            mobileSliderRef.current.scrollTo({ left: 0, behavior: "instant" })
        }
        if (typeof window !== 'undefined' && variant?.slug) {
            const url = new URL(window.location.href)
            url.searchParams.set('color', variant.slug)
            window.history.replaceState({}, '', url.toString())
            if (variant.name) {
                const baseName = product.baseTitle || (product.name ? product.name.split('|')[0].trim() : "Tela")
                document.title = `${baseName} ${variant.name} X Metros - Telas Real Colombia`
            }
        }
    }

    // Líneas / subcategorías de color (ej. "Unicolor" y "Crispo" en Satín): siempre hay una seleccionada
    // y solo se muestran sus colores.
    const variantLines = useMemo(() => {
        const variants = inStockColorVariants.length > 0 ? inStockColorVariants : (product.colorVariants || [])
        const counts = new Map<string, number>()
        variants.forEach((v: any) => { if (v.line) counts.set(v.line, (counts.get(v.line) || 0) + 1) })
        return Array.from(counts.entries())
            .map(([line, count]) => ({ line, count }))
            .sort((a, b) => b.count - a.count || a.line.localeCompare(b.line))
    }, [inStockColorVariants, product.colorVariants])
    const hasVariantLines = variantLines.length > 1
    const activeLine = hasVariantLines ? (selectedColorVariant?.line || variantLines[0].line) : null

    const handleSelectLine = (line: string) => {
        if (line === activeLine) return
        const variants = inStockColorVariants.length > 0 ? inStockColorVariants : (product.colorVariants || [])
        const first = variants.find((v: any) => v.line === line && v.stockStatus === 'inStock') || variants.find((v: any) => v.line === line)
        setSelectedToneFilter("Todos")
        setColorSearch("")
        if (first) handleSelectVariant(first)
    }

    const availableToneFamilies = useMemo(() => {
        const variants = (inStockColorVariants.length > 0 ? inStockColorVariants : (product.colorVariants || []))
            .filter((v: any) => !activeLine || v.line === activeLine)
        if (variants.length === 0) return ["Todos"]
        const tones = new Set<string>()
        variants.forEach((v: any) => {
            if (v.toneTitle) tones.add(v.toneTitle)
        })
        return ["Todos", ...Array.from(tones)]
    }, [inStockColorVariants, product.colorVariants, activeLine])

    const filteredColorVariants = useMemo(() => {
        const variants = inStockColorVariants.length > 0 ? inStockColorVariants : (product.colorVariants || [])
        if (variants.length === 0) return []
        return variants.filter((v: any) => {
            const matchesSearch = !colorSearch.trim() || 
                v.name.toLowerCase().includes(colorSearch.toLowerCase()) ||
                (v.fullName && v.fullName.toLowerCase().includes(colorSearch.toLowerCase()))
            const matchesTone = selectedToneFilter === "Todos" || v.toneTitle === selectedToneFilter
            const matchesLine = !activeLine || v.line === activeLine
            return matchesSearch && matchesTone && matchesLine
        })
    }, [inStockColorVariants, product.colorVariants, colorSearch, selectedToneFilter, activeLine])

    const { data: homeData } = useHomeDataContext()
    const activePrice = selectedColorVariant?.price || product.price || 0
    const activeRegularPrice = selectedColorVariant?.price || product.regular_price || product.regularPrice || activePrice
    // Precio rebajado: oferta manual o, si no hay, el % del evento activo (mecánica de precio automático)
    // En las telas unificadas cada color trae sus propias categorías (las del producto pueden ser genéricas)
    const productCategorySlugs: string[] = product.categories?.map((c: any) => c.slug?.current || c.slug).filter(Boolean) || []
    const promoCategorySlugs: string[] = selectedColorVariant?.categorySlugs?.length ? selectedColorVariant.categorySlugs : productCategorySlugs
    const activeSalePrice = effectiveSalePrice(
        activeRegularPrice,
        selectedColorVariant?.sale_price || product.sale_price,
        { slug: selectedColorVariant?.slug || product.slug, categorySlugs: promoCategorySlugs },
        homeData?.eventSettings as any
    )
    const hasActivePromo = activeSalePrice > 0 && activeSalePrice < activeRegularPrice
    const isCurrentVariantInStock = isDemoProduct
        ? false
        : selectedColorVariant
        ? (selectedColorVariant.stockStatus !== 'outOfStock' && selectedColorVariant.stockStatus !== 'outofstock')
        : product.is_in_stock

    const { addItem } = useCart()
    // El botón de WhatsApp de la ficha manda el mensaje con código → número de e-commerce
    const whatsappNumber = homeData?.whatsappSettings?.ecommerceWhatsappNumber || "573159021516"

    const eventSettings = homeData?.eventSettings
    const isEventActive = () => {
        if (!eventSettings?.isActive) return false;
        const now = new Date();
        const start = eventSettings.startDate ? new Date(eventSettings.startDate) : null;
        const end = eventSettings.endDate ? new Date(eventSettings.endDate) : null;
        if (start && now < start) return false;
        if (end && now > end) return false;

        const hasApplicableCategories = eventSettings.applicableCategories && eventSettings.applicableCategories.length > 0;
        const hasApplicableProducts = eventSettings.applicableProducts && eventSettings.applicableProducts.length > 0;

        if (hasApplicableCategories || hasApplicableProducts) {
            let matchesCategory = false;
            let matchesProduct = false;

            if (hasApplicableCategories) {
                matchesCategory = product.categories?.some((cat: any) => 
                    eventSettings.applicableCategories?.includes(cat.slug)
                ) ?? false;
            }

            if (hasApplicableProducts) {
                matchesProduct = eventSettings.applicableProducts?.includes(product.slug) ?? false;
            }

            if (!matchesCategory && !matchesProduct) return false;
        }

        return true;
    }

    const hasPromo = product.sale_price > 0 && product.sale_price < product.regular_price;
    const isPercentagePromo = eventSettings?.discountType === 'percentage' || (!eventSettings?.discountType && !eventSettings?.discountNoPromo && !!eventSettings?.discountPercentage);
    const applicableDiscount = hasPromo ? eventSettings?.discountPromo : eventSettings?.discountNoPromo;
    const applicablePercentage = hasPromo ? (eventSettings?.discountPromoPercentage || eventSettings?.discountPercentage) : eventSettings?.discountPercentage;


    // Handler para cuando se selecciona un diseño
    const handleDesignSelect = (category: string, design: string, isCustom: boolean, fileName?: string) => {
        setSelectedDesign({ category, design, isCustom, name: fileName })
    }

    const isUnit = isUnitProduct(product)
    const isHilo = useMemo(() => {
        const name = (product?.name || product?.title || '').toLowerCase()
        const slug = (product?.slug || '').toLowerCase()
        const inSlugs = product?.categorySlugs?.some((s: string) => /hilo/i.test(s))
        const inCats = product?.categories?.some((c: any) => /hilo/i.test(c?.slug?.current || c?.slug || c?.name || c?.title || ''))
        return /hilo/i.test(name) || /hilo/i.test(slug) || inSlugs || inCats || (isUnit && !isFinishedProduct(product) && !/tijera/i.test(name || slug))
    }, [product, isUnit])

    // Rollo cerrado (lista de precios por volumen): se cobra desde el 2º precio y mejora con más rollos
    const volumePricing = useVolumePricing()
    const isBestSeller = useIsBestSeller(product?.slug, selectedColorVariant?.slug)
    const variantName = selectedColorVariant ? `${product.name} (${selectedColorVariant.name})` : product.name
    /** Producto de rollo ligado a esta tela (sus fotos, precio e id se usan al elegir "Rollo cerrado") */
    const rollProduct: any = product?.soldByRoll ? null : product?.rollProduct || null
    const rollRow = (p: { id?: string; name: string; slug?: string }) =>
        matchPriceRow(volumePricing.rows, { ...p, isSublimated: isSublimadoProduct() })
    const roll = isUnit || isHilo
        ? null
        : product?.soldByRoll === true
        ? rollInfo(rollRow({ id: selectedColorVariant?.id || product.id, name: variantName, slug: selectedColorVariant?.slug || product.slug }), volumePricing.settings)
        : rollProduct
        ? rollInfo(
            rollRow({ id: rollProduct.id, name: rollProduct.name, slug: rollProduct.slug }) ||
                rollRow({ id: selectedColorVariant?.id || product.id, name: variantName, slug: selectedColorVariant?.slug || product.slug }),
            volumePricing.settings
        )
        : null
    const isRollMode = !!roll && (product?.soldByRoll === true || saleMode === "roll")
    /** Rollo de otro producto: fotos, precio e id del producto de rollo */
    const linkedRoll = isRollMode && rollProduct ? rollProduct : null
    const cartUnitPrice = linkedRoll
        ? (Number(linkedRoll.sale_price) > 0 && Number(linkedRoll.sale_price) < Number(linkedRoll.price) ? Number(linkedRoll.sale_price) : Number(linkedRoll.price) || 0)
        : activeSalePrice > 0 && activeSalePrice < activeRegularPrice ? activeSalePrice : activeRegularPrice
    const rollQ = isRollMode && roll ? rollQuote(roll, rolls, volumePricing.settings, cartUnitPrice) : null
    /** Metros (o unidades) que se compran: en rollo cerrado, rollos × metros del rollo */
    const purchaseQuantity = rollQ ? rollQ.meters : quantity

    // Extraer el rendimiento y precio por kilo (priorizando el producto individual, con fallback a su categoría)
    const categoryWithDetails = isUnit ? null : product?.categories?.find((c: any) => c.rendimiento || c.pricePerKilo);
    const rendimientoAttr = isUnit ? undefined : (product?.rendimiento || categoryWithDetails?.rendimiento);
    const pricePerKilo = isUnit ? undefined : (product?.pricePerKilo || categoryWithDetails?.pricePerKilo);

    // Extraer el ancho del producto si lo tiene (de attributes, selectedColorVariant, o campos directos)
    const anchoAttr = useMemo(() => {
        if (isUnit) return undefined;
        const findAncho = (attrs?: any[]) => {
            if (!Array.isArray(attrs)) return undefined;
            const found = attrs.find((a: any) => a?.name && /^ancho/i.test(String(a.name).trim()));
            return found?.value ? String(found.value).trim() : undefined;
        };

        const raw = 
            findAncho(product?.attributes) ||
            findAncho(selectedColorVariant?.attributes) ||
            (product?.width ? String(product.width).trim() : undefined) ||
            (product?.ancho ? String(product.ancho).trim() : undefined);

        if (!raw) return undefined;
        const clean = raw.replace(/^ancho:\s*/i, "").trim();
        if (!clean) return undefined;
        if (/\b(m|metro|metros|cm)\b/i.test(clean)) {
            return clean;
        }
        return `${clean} metros`;
    }, [isUnit, product, selectedColorVariant]);

    let yieldValueFromSanity: number | undefined = undefined;
    if (rendimientoAttr) {
        // Asumiendo que el formato puede ser "3,2", "3.2", "3.2 m/kg" o "3.2 m / kilo"
        const numericMatch = String(rendimientoAttr).replace(',', '.').match(/[\d.]+/);
        if (numericMatch) {
            yieldValueFromSanity = parseFloat(numericMatch[0]);
        }
    }

    const getWhatsappMessage = () => {
        if (!product) return ""

        const price = selectedColorVariant?.sale_price || selectedColorVariant?.price || product.sale_price || product.price || 0
        const unit = isUnit ? (quantity === 1 ? "unidad" : "unidades") : "metros"
        const variantText = selectedColorVariant ? `\nColor: ${selectedColorVariant.name}` : ""
        const quantityText = rollQ
            ? `${rollQ.rolls} ${rollQ.rolls === 1 ? "rollo cerrado" : "rollos cerrados"} (≈ ${rollQ.meters} metros)`
            : `${quantity} ${unit}`

        let message = `Hola, me gustaría información sobre:\n` +
            `Producto: ${product.name}${variantText}\n` +
            `Cantidad: ${quantityText}\n` +
            `Precio: $${price.toLocaleString()}`

        if (pricePerKilo && !isUnit) {
            message += `\n(Precio por Kilo)`
        }

        if (selectedDesign) {
            message += `\nDiseño: ${selectedDesign.category}\nURL: ${selectedDesign.isCustom ? 'Diseño Personalizado' : selectedDesign.design}`
        }

        return encodeURIComponent(message)
    }

    const handleAddToCart = (redirect: boolean = false) => {
        if (!product) return

        if (isDemoProduct || !product.is_in_stock) {
            toast.error("Este producto es una muestra de demostración y no se encuentra disponible para la compra.")
            return
        }

        // Un diseño de otra tela no se cobra con el precio de esta (ej. diseño de Brush Standard en la ficha del Premium)
        const designCat = String(stegaClean(selectedDesign?.category) || "").trim().toLowerCase()
        const productCat = String(stegaClean(product.designCategory) || "").trim().toLowerCase()
        if (selectedDesign && !selectedDesign.isCustom && designCat && productCat && productCat !== "todos" && designCat !== productCat) {
            toast.error("Ese diseño es de otra tela. Elige uno de la galería de esta tela para agregarlo al carrito.")
            setSelectedDesign(null)
            return
        }

        if (isSublimadoProduct() && !selectedDesign) {
            toast.custom((t: any) => (
                <div className="flex items-center gap-3 w-full bg-white dark:bg-zinc-900 border border-border p-4 rounded-xl shadow-lg animate-fade-in border-l-4 border-l-yellow-500">
                    <div className="h-12 w-12 flex-shrink-0">
                        <DotLottieReact
                            src="https://lottie.host/ac6ad0c5-8b24-465a-b623-12ec409c2759/z2FvT0JUzy.lottie"
                            loop={false}
                            autoplay
                        />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-medium text-sm">Atención</span>
                        <span className="text-xs text-muted-foreground">
                            Por favor selecciona un diseño antes de agregar al carrito
                        </span>
                    </div>
                </div>
            ), { duration: 4000, position: "top-right" })
            return
        }

        // Validación de cantidad mínima para diseños personalizados
        if (selectedDesign?.isCustom && purchaseQuantity < 10) {
            toast.custom((t: any) => (
                <div className="flex items-center gap-3 w-full bg-white dark:bg-zinc-900 border border-border p-4 rounded-xl shadow-lg animate-fade-in border-l-4 border-l-red-500">
                    <div className="h-12 w-12 flex-shrink-0">
                        <DotLottieReact
                            src="https://lottie.host/9e419811-9656-4299-b1d5-c967d287310d/lRB2z0i9Oq.lottie"
                            loop={false}
                            autoplay
                        />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-medium text-sm">Cantidad Insuficiente</span>
                        <span className="text-xs text-muted-foreground">
                            Para diseños personalizados, la cantidad mínima es de 10 metros.
                        </span>
                    </div>
                </div>
            ), { duration: 4000, position: "top-right" })
            return
        }

        let designName = ""
        if (selectedDesign) {
            if (selectedDesign.isCustom) {
                designName = selectedDesign.name || "Diseño Personalizado"
            } else {
                const parts = selectedDesign.design.split('/')
                designName = selectedDesign.name || parts[parts.length - 1]
            }
        }

        const baseName = selectedDesign
            ? `${product.name} - ${selectedDesign.isCustom ? 'Diseño Personalizado' : selectedDesign.category}`
            : selectedColorVariant
            ? `${product.name} (${selectedColorVariant.name})`
            : product.name
        const rollBaseName = linkedRoll ? (selectedColorVariant ? `${linkedRoll.name} (${selectedColorVariant.name})` : linkedRoll.name) : baseName
        const finalName = rollQ && roll ? `${rollBaseName}${ROLL_NAME_SUFFIX}` : baseName

        const finalImage = selectedDesign?.isCustom
            ? (product.images[0]?.src || product.image || "/placeholder.svg")
            // Miniatura del carrito: versión liviana del diseño (la grande pesa hasta ~450 KB)
            : (cartThumb(selectedDesign?.design) || selectedColorVariant?.image || product.images[0]?.src || product.image || "/placeholder.svg")

        const finalRegularPrice = linkedRoll ? Number(linkedRoll.price) || cartUnitPrice : selectedColorVariant?.price || product.regular_price || product.regularPrice || product.price
        const finalPrice = linkedRoll ? cartUnitPrice : activeSalePrice > 0 && activeSalePrice < finalRegularPrice ? activeSalePrice : finalRegularPrice

        addItem({
            id: linkedRoll ? linkedRoll.id : selectedColorVariant?.id || product.id,
            name: finalName,
            price: finalPrice,
            image: linkedRoll ? linkedRoll.images?.[0]?.src || linkedRoll.image || finalImage : finalImage,
            slug: linkedRoll ? linkedRoll.slug : selectedColorVariant?.slug || product.slug,
            designName: designName,
            designUrl: selectedDesign?.design,
            isCustom: selectedDesign?.isCustom,
            hasPromo: !!((finalPrice && finalRegularPrice && Number(finalPrice) > 0 && Number(finalPrice) < Number(finalRegularPrice))),
            regularPrice: finalRegularPrice,
            categorySlugs: [
                ...promoCategorySlugs,
                ...(isUnit && !isFinishedProduct(product) ? (/tijera/i.test(product.name || product.slug || '') ? ['tijeras'] : ['hilos']) : [])
            ],
            ...(rollQ && roll ? { isRoll: true, rollMeters: roll.meters } : {})
        }, purchaseQuantity)

        if (redirect) {
            router.push('/checkout')
        } else {
            // El aviso es el globito "¡Agregado al carrito!" sobre el ícono del carrito (CartAddedBubble)

            setQuantity(1)
            setRolls(1)
        }
    }

    const activeImages = linkedRoll?.images?.length
        ? linkedRoll.images
        : (selectedColorVariant?.images && selectedColorVariant.images.length > 0)
        ? selectedColorVariant.images
        : (product.images || [])

    const mainImageSrc = selectedDesign?.isCustom ?
        ((activeImages && activeImages[selectedImageIndex]?.src) || (product.image) || "/placeholder.svg")
        : (selectedDesign?.design ||
        (activeImages && activeImages[selectedImageIndex]?.src) ||
        (selectedColorVariant?.image) ||
        (product.image) ||
        "/placeholder.svg");

    const renderProductBadges = () => {
        // Oferta manual o precio del evento (mismo cálculo que el precio mostrado)
        const hasDiscount = Number(activeSalePrice) > 0 && Number(activeSalePrice) < Number(activeRegularPrice);
        const badges: string[] = [];
        const offerText = hasDiscount ? offerLabel(product.offerBadgeText) : null;
        if (offerText) badges.push(offerText);
        if (product.badge) {
            const customBadges = product.badge.split(',').map((b: string) => b.trim()).filter((b: string) => b.length > 0);
            customBadges.forEach((cb: string) => {
                if (!badges.some(b => b.toLowerCase() === cb.toLowerCase())) {
                    badges.push(cb);
                }
            });
        }
        // "MÁS VENDIDO" automático según los pedidos
        if (isBestSeller && !badges.some((b) => /m[aá]s\s+vendido/i.test(b))) badges.push(BEST_SELLER_LABEL);

        return (
            <div className="absolute top-3.5 right-3.5 z-10 flex flex-col gap-1.5 items-end pointer-events-none">
                {badges.map((b, idx) => (
                    <span
                        key={idx}
                        className="bg-[#E50914] text-white text-[11px] sm:text-[12px] px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full font-bold shadow-md uppercase tracking-wide"
                        // Mismo estilo de la etiqueta que en las tarjetas (Sanity / Edición Masiva); "OFERTA" queda igual
                        style={b !== offerText && hasBadgeStyle(product.badgeStyle) ? badgeInlineStyle(product.badgeStyle) : undefined}
                    >
                        {b}
                    </span>
                ))}
                <EventTagBadge productCategories={product.categories?.map((c: any) => c.slug)} productSlug={product.slug} />
            </div>
        );
    };

    // "Ideal para", tonos y descripción: van debajo de los colores / diseños
    const productInfoBlock = (
        <>
                            {/* Usages (Usos) */}
                            {product.usages && product.usages.length > 0 && (
                                <div className="mb-4">
                                    <p className="text-sm font-semibold mb-2">Ideal para:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {product.usages.map((usage: any) => (
                                            <span key={usage.slug || usage.title} className="text-xs px-2 py-1 border border-border rounded-md">
                                                {usage.title}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Tones (Tonos) */}
                            {!isSublimadoProduct() && product.tones && product.tones.length > 0 && (
                                <div className="mb-4">
                                    <p className="text-sm font-semibold mb-2">Tonos disponibles:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {product.tones.map((tone: any) => (
                                            <span key={tone.slug || tone.title} className="flex items-center gap-1 text-xs px-2 py-1 border border-border rounded-md">
                                                {tone.value && <span className="w-3 h-3 rounded-full border border-gray-300" style={{ backgroundColor: tone.value }}></span>}
                                                {tone.title}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {product.short_description && (
                                <div
                                    className="text-sm font-light text-muted-foreground mb-6"
                                    dangerouslySetInnerHTML={{ __html: product.short_description }}
                                />
                            )}
        </>
    )

    return (
        <div className="min-h-screen">
            <main className="py-12">
                <div className="container mx-auto px-4">
                    {/* Breadcrumb */}
                    <div className="mb-8 text-sm font-light">
                        <Link href="/" className="text-muted-foreground hover:text-foreground">
                            Inicio
                        </Link>
                        <span className="mx-2 text-muted-foreground">/</span>
                        <Link href="/tienda" className="text-muted-foreground hover:text-foreground">
                            Tienda
                        </Link>
                        <span className="mx-2 text-muted-foreground">/</span>
                        <span>{product.name}</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                        {/* Product Images */}
                        <div className={`flex flex-col ${isHilo ? 'lg:flex-col' : 'lg:flex-row'} gap-4 h-fit lg:sticky`} style={{ top: '8.5rem' }}>
                            {/* Con una sola imagen se reserva igual el espacio de las miniaturas: la foto
                                principal queda del mismo tamaño en todos los productos */}
                            {!isHilo && !(activeImages && activeImages.length > 1) && (
                                <div className="hidden lg:block w-20 flex-shrink-0" aria-hidden />
                            )}
                            {!isHilo && activeImages && activeImages.length > 1 && (
                                // La columna toma el alto de la foto principal (cuadrada) y se desplaza si hay muchas miniaturas
                                <div className="hidden lg:block relative w-20 flex-shrink-0 group/thumbs">
                                {activeImages.length > 4 && (
                                    <>
                                        <button type="button" onClick={() => scrollThumbs(-1)} aria-label="Ver miniaturas anteriores"
                                            className="absolute left-1/2 top-1 z-20 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-foreground shadow-md ring-1 ring-border transition hover:bg-primary hover:text-white">
                                            <ChevronUp className="h-4 w-4" />
                                        </button>
                                        <button type="button" onClick={() => scrollThumbs(1)} aria-label="Ver más miniaturas"
                                            className="absolute bottom-1 left-1/2 z-20 -translate-x-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-foreground shadow-md ring-1 ring-border transition hover:bg-primary hover:text-white">
                                            <ChevronDown className="h-4 w-4" />
                                        </button>
                                    </>
                                )}
                                <div ref={thumbsRef} className="absolute inset-0 flex flex-col gap-4 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
                                    {activeImages.map((image: any, index: number) => (
                                        <button
                                            key={image.id || index}
                                            onClick={() => scrollToSlide(index)}
                                            className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all flex-shrink-0 w-20 cursor-pointer ${selectedImageIndex === index && !selectedDesign
                                                ? "border-primary ring-2 ring-primary/20"
                                                : "border-border hover:border-muted-foreground"
                                                }`}
                                        >
                                            <Image
                                                src={image.thumbnail || image.src || "/placeholder.svg"}
                                                alt={image.alt || `${product.name || "Producto"} - Vista ${index + 1}`}
                                                fill
                                                className="object-cover"
                                                sizes="80px"
                                            />
                                        </button>
                                    ))}
                                </div>
                                </div>
                            )}

                            {/* Mobile swipeable carousel (lg:hidden) */}
                            <div className="lg:hidden relative w-full aspect-square overflow-hidden rounded-2xl bg-muted order-1 lg:order-none">
                                <div
                                    ref={mobileSliderRef}
                                    onScroll={handleMobileScroll}
                                    className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                                    style={{ WebkitOverflowScrolling: "touch" }}
                                >
                                    {activeImages && activeImages.length > 0 ? (
                                        activeImages.map((image: any, index: number) => {
                                            const currentSrc = selectedDesign && selectedImageIndex === index
                                                ? selectedDesign.design || image.src
                                                : (image.src || image.thumbnail || "/placeholder.svg");
                                            return (
                                                <div
                                                    key={image.id || index}
                                                    className="min-w-full w-full h-full flex-shrink-0 snap-center relative"
                                                >
                                                    <Image
                                                        src={currentSrc}
                                                        alt={image.alt || `${product.name || "Producto"} - Vista ${index + 1}`}
                                                        fill
                                                        className="object-cover select-none pointer-events-none"
                                                        priority={index === 0}
                                                        sizes="100vw"
                                                        unoptimized={currentSrc.startsWith("blob:")}
                                                    />
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="min-w-full w-full h-full flex-shrink-0 snap-center relative">
                                            <Image
                                                src={mainImageSrc}
                                                alt={product.name || "Producto"}
                                                fill
                                                className="object-cover select-none pointer-events-none"
                                                priority
                                                sizes="100vw"
                                                unoptimized={mainImageSrc.startsWith("blob:")}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Badges overlaying image */}
                                {renderProductBadges()}

                                {/* Small pagination dots ("puntos pequeños") */}
                                {activeImages && activeImages.length > 1 && (
                                    <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15 shadow-md pointer-events-auto">
                                        {activeImages.map((_: any, dotIdx: number) => (
                                            <button
                                                key={dotIdx}
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    scrollToSlide(dotIdx);
                                                }}
                                                aria-label={`Ir a imagen ${dotIdx + 1} de ${activeImages.length}`}
                                                className={`transition-all duration-300 rounded-full cursor-pointer ${
                                                    selectedImageIndex === dotIdx
                                                        ? "w-4 h-1.5 bg-white shadow-xs"
                                                        : "w-1.5 h-1.5 bg-white/60 hover:bg-white"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Mobile thumbnails (horizontal) */}
                            {activeImages && activeImages.length > 1 && (
                                <div className="flex gap-3 overflow-x-auto pb-2 mb-2 lg:hidden w-full order-2 lg:order-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                                    {activeImages.map((image: any, index: number) => (
                                        <button
                                            key={image.id || index}
                                            onClick={() => scrollToSlide(index)}
                                            className={`relative h-16 w-16 sm:h-20 sm:w-20 aspect-square overflow-hidden rounded-lg border-2 transition-all flex-shrink-0 cursor-pointer ${selectedImageIndex === index && !selectedDesign
                                                ? "border-primary ring-2 ring-primary/20"
                                                : "border-border hover:border-muted-foreground"
                                                }`}
                                        >
                                            <Image
                                                src={image.thumbnail || image.src || "/placeholder.svg"}
                                                alt={image.alt || `${product.name || "Producto"} - Vista ${index + 1}`}
                                                fill
                                                className="object-cover"
                                                sizes="80px"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Desktop static main image (hidden lg:block) */}
                            <div className={`hidden lg:block ${isHilo ? 'w-full' : 'flex-1'} relative w-full h-auto aspect-square overflow-hidden rounded-2xl bg-muted`}>
                                <Image
                                    src={mainImageSrc}
                                    alt={
                                        selectedDesign
                                            ? `${product.name} - ${selectedDesign.category}`
                                            : (product.images && product.images[selectedImageIndex]?.alt)
                                                ? product.images[selectedImageIndex].alt
                                                : (product.name || "Producto")
                                    }
                                    fill
                                    className="object-cover"
                                    priority
                                    sizes="50vw"
                                    unoptimized={mainImageSrc.startsWith("blob:")}
                                />
                                {renderProductBadges()}
                                {activeImages && activeImages.length > 1 && (
                                    <>
                                        <button type="button" onClick={() => goToImage(-1)} aria-label="Imagen anterior"
                                            className="absolute left-3 top-1/2 z-10 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md ring-1 ring-border transition hover:bg-primary hover:text-white">
                                            <ChevronLeft className="h-5 w-5" />
                                        </button>
                                        <button type="button" onClick={() => goToImage(1)} aria-label="Imagen siguiente"
                                            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md ring-1 ring-border transition hover:bg-primary hover:text-white">
                                            <ChevronRight className="h-5 w-5" />
                                        </button>
                                    </>
                                )}
                            </div>

                            {/* Desktop thumbnails below main image (for Hilos) */}
                            {isHilo && activeImages && activeImages.length > 1 && (
                                <div className="hidden lg:flex flex-wrap gap-2.5 w-full pt-1">
                                    {activeImages.map((image: any, index: number) => (
                                        <button
                                            key={image.id || index}
                                            type="button"
                                            onClick={() => scrollToSlide(index)}
                                            className={`relative h-20 w-20 aspect-square overflow-hidden rounded-xl border-2 transition-all flex-shrink-0 cursor-pointer ${
                                                selectedImageIndex === index && !selectedDesign
                                                    ? "border-primary ring-2 ring-primary/20 scale-[1.02]"
                                                    : "border-border hover:border-muted-foreground/60 opacity-80 hover:opacity-100"
                                            }`}
                                        >
                                            <Image
                                                src={image.thumbnail || image.src || "/placeholder.svg"}
                                                alt={image.alt || `${product.name || "Producto"} - Vista ${index + 1}`}
                                                fill
                                                className="object-cover"
                                                sizes="80px"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Product Info */}
                        <div>
                            <h1 className="text-4xl font-light mb-4">{product.name}</h1>

                            {product.categories && product.categories.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {product.categories.map((category: any) => {
                                        const catSlug = typeof category.slug === 'string' ? category.slug : category.slug?.current;
                                        const targetSlug = /hilo/i.test(catSlug || category.name || '') ? 'hilos' : /tijera/i.test(catSlug || category.name || '') ? 'tijeras' : catSlug;
                                        return (
                                            <Link
                                                key={category.id || category._id || catSlug}
                                                href={`/tienda?categoria=${targetSlug}`}
                                                className="text-xs px-3 py-1 bg-muted rounded-full hover:bg-muted/80 transition-colors"
                                            >
                                                {category.name}
                                            </Link>
                                        )
                                    })}
                                </div>
                            )}

                            {/* Acceso Rápido: Reseñas de Clientes y Ficha Técnica Oficial */}
                            <div className="flex flex-wrap items-center gap-2.5 mb-5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        document.getElementById("resenas-producto")?.scrollIntoView({ behavior: "smooth" })
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-medium hover:bg-amber-500/20 transition-all cursor-pointer"
                                    title="Ver opiniones y calificaciones de clientes"
                                >
                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                    <span>
                                        {reviewsCount > 0
                                            ? `${reviewsAverage.toFixed(1)} (${reviewsCount} reseña${reviewsCount === 1 ? "" : "s"})`
                                            : "Dejar primera reseña"}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveDetailTab("spec-sheet")
                                        document.getElementById("detalles-producto-tabs")?.scrollIntoView({ behavior: "smooth" })
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-all cursor-pointer"
                                    title="Ver ficha técnica completa del producto"
                                >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Ver Ficha Técnica</span>
                                </button>
                            </div>

                        {/* Badges moved to image overlay */}

                            <div className="mb-6">
                                {hasActivePromo ? (
                                    <div>
                                        <p className="text-4xl font-normal md:text-3xl md:font-light text-primary">
                                            ${activeSalePrice.toLocaleString("es-CO")}
                                            <span className="text-base md:text-sm text-muted-foreground font-light">{isUnit ? ' /unidad' : ' /metro'}</span>
                                        </p>
                                        <p className="text-xl md:text-lg font-light text-muted-foreground line-through">
                                            ${activeRegularPrice.toLocaleString("es-CO")}
                                        </p>
                                        {!isUnit && (pricePerKilo > 0 || rendimientoAttr || anchoAttr) && (
                                            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                                                {anchoAttr && <p>• Ancho: {anchoAttr}</p>}
                                                {rendimientoAttr ? (
                                                    <p>• Rendimiento: {
                                                        String(rendimientoAttr).includes('m') || String(rendimientoAttr).includes('kilo')
                                                            ? rendimientoAttr
                                                            : `${rendimientoAttr} m / kilo aprox.`
                                                    }</p>
                                                ) : (pricePerKilo && activeSalePrice) ? (
                                                    <p>• Rendimiento: {(pricePerKilo / activeSalePrice).toFixed(1).replace('.', ',')} m / kilo aprox.</p>
                                                ) : null}
                                                {pricePerKilo > 0 && (
                                                    <p>
                                                        • Precio por kilo: ${pricePerKilo.toLocaleString("es-CO")}
                                                    </p>
                                                )}
                                                {pricePerKilo > 0 && (
                                                    <p className="text-xs">En la tienda en línea pagas el precio por metro publicado, con corte a la medida.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <p className="text-4xl font-normal md:text-3xl md:font-light text-primary">
                                            ${(activePrice || 0).toLocaleString("es-CO")}
                                            <span className="text-base md:text-sm text-muted-foreground font-light">{isUnit ? ' /unidad' : ' /metro'}</span>
                                        </p>

                                        {!isUnit && (pricePerKilo > 0 || rendimientoAttr || anchoAttr) && (
                                            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                                                {anchoAttr && <p>• Ancho: {anchoAttr}</p>}
                                                {rendimientoAttr ? (
                                                    <p>• Rendimiento: {
                                                        String(rendimientoAttr).includes('m') || String(rendimientoAttr).includes('kilo')
                                                            ? rendimientoAttr
                                                            : `${rendimientoAttr} m / kilo aprox.`
                                                    }</p>
                                                ) : (pricePerKilo && activeRegularPrice) ? (
                                                    <p>• Rendimiento: {(pricePerKilo / activeRegularPrice).toFixed(1).replace('.', ',')} m / kilo aprox.</p>
                                                ) : null}
                                                {pricePerKilo > 0 && (
                                                    <p>
                                                        • Precio por kilo: ${pricePerKilo.toLocaleString("es-CO")}
                                                    </p>
                                                )}
                                                {pricePerKilo > 0 && (
                                                    <p className="text-xs">En la tienda en línea pagas el precio por metro publicado, con corte a la medida.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {isEventActive() && (
                                isPercentagePromo ? (
                                    <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                                        <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2 mb-1">
                                            {(eventSettings?.eventTag || eventSettings?.tiers?.[0]?.name) && (
                                                <span className="bg-[#E50914] text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                                                    {eventSettings?.eventTag || eventSettings?.tiers?.[0]?.name}
                                                </span>
                                            )}
                                            <span>{eventSettings?.campaignName || 'Promoción Especial'}</span>
                                        </h3>
                                        <p className="text-sm text-emerald-700 dark:text-emerald-300">
                                            {eventSettings?.tiers && eventSettings.tiers.length > 0 ? (
                                                // Texto armado con las mecánicas de Sanity (antes era un texto fijo de otra promoción)
                                                <EventTiersText tiers={eventSettings.tiers} />
                                            ) : (
                                                <>
                                                    Lleva un <strong>{applicablePercentage || 3.5}% de descuento</strong> en este producto.
                                                </>
                                            )}
                                        </p>
                                    </div>
                                ) : (applicableDiscount && applicableDiscount > 0 ? (
                                    <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                                        <h3 className="text-sm font-bold text-green-800 flex items-center gap-2 mb-1">
                                            <span className="bg-[#E50914] text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">{eventSettings?.eventTag || 'OFERTA'}</span>
                                        </h3>
                                        <p className="text-sm text-green-700">
                                            Lleva un descuento adicional de <strong>${applicableDiscount.toLocaleString("es-CO")}</strong> por cada {isUnit ? 'unidad' : 'Kg'} en este producto.
                                        </p>
                                    </div>
                                ) : null)
                            )}

                            <div className="mb-6">
                                {isDemoProduct ? (
                                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5">
                                        <Info className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-semibold text-amber-900">Muestra de Demostración</p>
                                            <p className="text-xs text-amber-700 leading-relaxed mt-0.5">
                                                Esta tela es exclusivamente una muestra de visualización y no se encuentra disponible para la compra al público.
                                            </p>
                                        </div>
                                    </div>
                                ) : isCurrentVariantInStock ? (
                                    <p className="text-sm text-green-600 font-medium flex items-center gap-1.5">
                                        <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                        ✓ Disponible {selectedColorVariant ? `en color ${selectedColorVariant.name}` : ''} {product.stock_quantity > 0 && `(${product.stock_quantity} en stock)`}
                                    </p>
                                ) : (
                                    <p className="text-sm text-red-600 font-medium flex items-center gap-1.5">
                                        <span className="inline-block w-2 h-2 rounded-full bg-red-500"></span>
                                        ✕ Agotado temporalmente {!isSublimadoProduct() && selectedColorVariant ? `en color ${selectedColorVariant.name}` : ''}
                                    </p>
                                )}
                            </div>

                            {/* Color Variants Selector (Grouped fabrics) */}
                            {!isSublimadoProduct() && inStockColorVariants.length > 0 && (
                                <div className="mb-6 p-4 md:p-5 bg-muted/30 rounded-2xl border border-border">
                                    {/* Header */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
                                        <div>
                                            <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                                                Variación de Color
                                            </Label>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <div className="w-5 h-5 rounded-md overflow-hidden relative border border-black/15 shadow-2xs flex-shrink-0 bg-muted">
                                                    {selectedColorVariant?.thumbnail ? (
                                                        <Image
                                                            src={selectedColorVariant.thumbnail}
                                                            alt={selectedColorVariant.name}
                                                            fill
                                                            className="object-cover"
                                                            sizes="20px"
                                                        />
                                                    ) : (
                                                        <span
                                                            className="w-full h-full block"
                                                            style={{ backgroundColor: selectedColorVariant?.toneHex || "#e2e8f0" }}
                                                        />
                                                    )}
                                                </div>
                                                <span className="font-bold text-foreground text-lg">
                                                    {selectedColorVariant?.name || "Selecciona un color"}
                                                </span>
                                                {selectedColorVariant && (
                                                    <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700 border border-green-200">
                                                        Disponible
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-muted-foreground bg-background px-2.5 py-1 rounded-full border font-medium">
                                                {hasVariantLines
                                                    ? `${variantLines.find((l) => l.line === activeLine)?.count || 0} colores en ${activeLine}`
                                                    : `${inStockColorVariants.length} colores disponibles`}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Selector de línea / subcategoría (ej. Unicolor | Crispo) */}
                                    {hasVariantLines && (
                                        <div className="mb-3.5" role="radiogroup" aria-label="Tipo de tela">
                                            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Tipo</p>
                                            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-background border">
                                                {variantLines.map(({ line, count }) => (
                                                    <button
                                                        key={line}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={activeLine === line}
                                                        onClick={() => handleSelectLine(line)}
                                                        className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                                                            activeLine === line
                                                                ? "bg-primary text-primary-foreground shadow-xs"
                                                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                                        }`}
                                                    >
                                                        {line} <span className="opacity-75 text-xs">({count})</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Search input & Tone family filter */}
                                    <div className="space-y-2.5 mb-3.5">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                            <Input
                                                type="text"
                                                placeholder="Buscar tono (ej: Negro, Lila, Menta, Mostaza)..."
                                                value={colorSearch}
                                                onChange={(e) => setColorSearch(e.target.value)}
                                                className="pl-8 h-9 text-xs bg-background"
                                            />
                                            {colorSearch && (
                                                <button
                                                    type="button"
                                                    onClick={() => setColorSearch("")}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground p-1"
                                                >
                                                    ✕
                                                </button>
                                            )}
                                        </div>

                                        {/* Tone category pills */}
                                        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide text-xs">
                                            {availableToneFamilies.map((family: string) => (
                                                <button
                                                    key={family}
                                                    type="button"
                                                    onClick={() => setSelectedToneFilter(family)}
                                                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                                                        selectedToneFilter === family
                                                            ? "bg-primary text-primary-foreground shadow-xs"
                                                            : "bg-background border hover:bg-muted text-muted-foreground"
                                                    }`}
                                                >
                                                    {family}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Swatches Grid */}
                                    <div
                                        ref={swatchesContainerRef}
                                        className="flex flex-wrap gap-2 max-h-64 overflow-y-auto overflow-x-hidden p-1.5 items-center relative"
                                    >
                                        {filteredColorVariants.map((variant: any) => (
                                            <ColorSwatchItem
                                                key={variant.id}
                                                variant={variant}
                                                isSelected={selectedColorVariant?.id === variant.id}
                                                onSelect={handleSelectVariant}
                                                containerRef={swatchesContainerRef}
                                            />
                                        ))}
                                        {filteredColorVariants.length === 0 && (
                                            <p className="text-xs text-muted-foreground py-3 text-center w-full">
                                                No se encontraron colores disponibles con ese filtro.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {!isSublimadoProduct() && productInfoBlock}

                            <div className="space-y-6">
                                {/* Precio por volumen (lista PRECIOS WEB, editable en Sanity) */}
                                {!isUnit && !isRollMode && !isSublimadoProduct() && (
                                    <VolumePriceTable
                                        productId={selectedColorVariant?.id || product.id}
                                        name={selectedColorVariant ? `${product.name} (${selectedColorVariant.name})` : product.name}
                                        slug={selectedColorVariant?.slug || product.slug}
                                        isSublimated={isSublimadoProduct()}
                                        meters={quantity}
                                        yieldFallback={yieldValueFromSanity}
                                    />
                                )}
                                {roll && rollProduct && (
                                    <SaleModeToggle
                                        mode={isRollMode ? "roll" : "meters"}
                                        onChange={(m) => { setSaleMode(m); setSelectedImageIndex(0) }}
                                        roll={roll}
                                        disabled={isDemoProduct}
                                    />
                                )}
                                {rollQ && roll ? (
                                    <div>
                                        <RollPurchase
                                            roll={roll}
                                            quote={rollQ}
                                            rolls={rollQ.rolls}
                                            onRollsChange={setRolls}
                                            disabled={!isCurrentVariantInStock || isDemoProduct}
                                        />
                                        <div className="mt-4 mb-2">
                                            <p className="text-3xl font-bold text-black">Total: ${rollQ.total.toLocaleString("es-CO")}</p>
                                            {rollQ.before > 0 && (
                                                <p className="text-lg text-muted-foreground line-through">Antes: ${rollQ.before.toLocaleString("es-CO")}</p>
                                            )}
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {rollQ.rolls} {rollQ.rolls === 1 ? "rollo" : "rollos"} · ≈ {rollQ.meters.toLocaleString("es-CO")} m a ${rollQ.pricePerMeter.toLocaleString("es-CO")}/m ({rollQ.label}). Los metros son aproximados: dependen del peso real del rollo.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                <div>
                                    <Label htmlFor="quantity" className="text-base font-normal mb-2 block">
                                        {isUnit ? "Unidades:" : "Metros:"}
                                    </Label>
                                    <div className="flex items-center gap-4">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                            className="h-12 w-12"
                                            disabled={!isCurrentVariantInStock || isDemoProduct}
                                        >
                                            <Minus className="h-4 w-4" />
                                        </Button>
                                        <Input
                                            id="quantity"
                                            type="number"
                                            value={quantity}
                                            onChange={(e) => setQuantity(Math.max(1, Number.parseInt(e.target.value) || 1))}
                                            className="w-24 text-center h-12"
                                            disabled={!isCurrentVariantInStock || isDemoProduct}
                                            min="1"
                                        />
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => setQuantity(quantity + 1)}
                                            className="h-12 w-12"
                                            disabled={!isCurrentVariantInStock || isDemoProduct}
                                        >
                                            <Plus className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <div className="mt-4 mb-2">
                                        {hasActivePromo ? (
                                            <div className="flex flex-col">
                                                <p className="text-3xl font-bold text-red-600">
                                                    Total: ${(activeSalePrice * quantity).toLocaleString("es-CO")}
                                                </p>
                                                <p className="text-lg text-muted-foreground line-through">
                                                    Antes: ${(activeRegularPrice * quantity).toLocaleString("es-CO")}
                                                </p>
                                            </div>
                                        ) : (
                                            <p className="text-3xl font-bold text-black">
                                                Total: ${((activePrice || 0) * quantity).toLocaleString("es-CO")}
                                            </p>
                                        )}
                                    </div>
                                    {!isUnit && (pricePerKilo > 0 || yieldValueFromSanity) && (
                                        <InlineCalculator 
                                            pricePerKilo={pricePerKilo || ((activeSalePrice || activePrice) * (yieldValueFromSanity || 1))}
                                            pricePerMeter={activeSalePrice || activePrice}
                                            yieldValue={yieldValueFromSanity}
                                        />
                                    )}
                                </div>
                                )}


                                {isSublimadoProduct() && (
                                    <DesignSelector
                                        onDesignSelect={handleDesignSelect}
                                        category={product.designCategory}
                                        initialDesignId={initialDesignId}
                                    />
                                )}

                                {/* Sublimados: información y aviso de precio debajo de los diseños */}
                                {isSublimadoProduct() && (
                                    <div>
                                        {productInfoBlock}
                                        {!isUnit && !isRollMode && (
                                            <VolumePriceTable
                                                productId={selectedColorVariant?.id || product.id}
                                                name={selectedColorVariant ? `${product.name} (${selectedColorVariant.name})` : product.name}
                                                slug={selectedColorVariant?.slug || product.slug}
                                                isSublimated
                                                meters={quantity}
                                                yieldFallback={yieldValueFromSanity}
                                            />
                                        )}
                                    </div>
                                )}

                                <div className="space-y-3">
                                    {process.env.NEXT_PUBLIC_ENABLE_PURCHASES === 'false' ? (
                                        <Button
                                            size="lg"
                                            className="w-full h-14 text-base gap-2"
                                            disabled={true}
                                        >
                                            <ShoppingCart className="h-5 w-5" />
                                            Compras Deshabilitadas
                                        </Button>
                                    ) : isDemoProduct ? (
                                        <Button
                                            size="lg"
                                            className="w-full h-14 text-base gap-2 bg-gray-100 text-gray-500 border border-gray-200 cursor-not-allowed font-medium hover:bg-gray-100"
                                            disabled={true}
                                        >
                                            <ShoppingCart className="h-5 w-5 text-gray-400" />
                                            No Apto para Compra (Solo Demostración)
                                        </Button>
                                    ) : (
                                        <div className="flex flex-col sm:flex-row gap-3 w-full">
                                            <Button
                                                size="lg"
                                                className="w-full sm:w-1/2 h-14 text-base gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
                                                disabled={!isCurrentVariantInStock}
                                                onClick={() => handleAddToCart(false)}
                                            >
                                                <ShoppingCart className="h-5 w-5" />
                                                {isCurrentVariantInStock ? "Añadir al Carrito" : (isSublimadoProduct() ? "Agotado" : "Color Agotado")}
                                            </Button>
                                            <Button
                                                size="lg"
                                                className="w-full sm:w-1/2 h-14 text-base gap-2 bg-[#10b981] hover:bg-[#059669] text-white"
                                                disabled={!isCurrentVariantInStock}
                                                onClick={() => handleAddToCart(true)}
                                            >
                                                <CreditCard className="h-5 w-5" />
                                                {isCurrentVariantInStock ? "Comprar Ahora" : "No Disponible"}
                                            </Button>
                                        </div>
                                    )}

                                    <Link
                                        href={getWhatsAppUrl(whatsappNumber, decodeURIComponent(getWhatsappMessage()))}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block"
                                        onClick={(e) => {
                                            // Producto, enlace y código de origen en el mensaje (queda registrado en Sanity)
                                            e.preventDefault()
                                            openWhatsAppTracked({
                                                phone: whatsappNumber,
                                                message: `${decodeURIComponent(getWhatsappMessage())}\n${window.location.href}`,
                                                source: "product",
                                                productName: product?.name,
                                            })
                                        }}
                                    >
                                        <Button
                                            size="lg"
                                            variant="outline"
                                            className="w-full h-14 text-base bg-transparent"
                                        >
                                            Solicitar Cotización por WhatsApp
                                        </Button>
                                    </Link>

                                    
                                </div>

                                {/* Shipping and Dispatch Schedule Notice */}
                                <ShippingDispatchNotice variant="product" className="mt-6 mb-2" />

                                {/* Product Attributes (Detailed) */}
                                {product.attributes && product.attributes.length > 0 && (
                                    <details className="group border-t border-border pt-6">
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                                            <h3 className="text-lg font-normal">Detalles del Producto</h3>
                                            <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                                        </summary>
                                        <div className="mt-4">
                                        <div className="space-y-3 text-sm font-light">
                                            {product.attributes.map((attr: any, idx: number) => (
                                                attr.visible && (
                                                    <div key={idx} className="flex justify-between border-b border-border pb-2">
                                                        <span className="text-muted-foreground">{attr.name}:</span>
                                                        <span className="font-normal">
                                                            {attr.value}
                                                        </span>
                                                    </div>
                                                )
                                            ))}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setActiveDetailTab("spec-sheet");
                                                document.getElementById("detalles-producto-tabs")?.scrollIntoView({ behavior: "smooth" });
                                            }}
                                            className="mt-3 text-xs text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
                                        >
                                            <FileText className="w-3.5 h-3.5" />
                                            <span>Ver Ficha Técnica Completa ⌄</span>
                                        </button>
                                        </div>
                                    </details>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Tabs de Producto: Ficha Técnica Oficial y Descripción */}
                    <div className="mt-16">
                        <ProductDetailTabs
                            product={product}
                            description={product.description}
                            attributes={product.attributes}
                            weight={product.weight || product.shipping?.weightKg}
                            dimensions={product.dimensions}
                            activeTab={activeDetailTab}
                            onTabChange={setActiveDetailTab}
                        />
                    </div>

                    {/* Sección Dedicada y Permanente de Reseñas de Clientes */}
                    <section id="resenas-producto" className="mt-16 pt-12 border-t border-border">
                        <div className="mb-8">
                            <span className="text-xs font-medium uppercase tracking-wider text-primary">Opiniones Reales</span>
                            <h2 className="text-2xl sm:text-3xl font-light text-foreground mt-1">
                                Calificaciones y Reseñas de Clientes
                            </h2>
                            <p className="text-sm text-muted-foreground font-light mt-1">
                                Experiencias auténticas compartidas por confeccionistas, diseñadores y clientes de Telas Real.
                            </p>
                        </div>
                        <ProductReviews
                            productId={selectedColorVariant?.id || product?.id || product?._id}
                            productSlug={product?.slug || ""}
                            productTitle={product?.name || product?.title || "Tela"}
                            productFamilySlug={product?.unifiedSlug || product?.slug}
                            selectedColorName={selectedColorVariant?.name}
                            initialReviews={initialReviews}
                        />
                    </section>

                    {/* Featured Products */}
                    <div className="mt-20 border-t border-border pt-12">
                        <div className="text-center mb-10">
                            <h2 className="text-3xl md:text-4xl font-light mb-4">Productos Destacados</h2>
                            <p className="text-lg font-light text-muted-foreground max-w-2xl mx-auto">
                                Descubre otros productos populares de nuestra colección
                            </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 lg:gap-6">
                            {featuredProducts
                                .filter(p => p.id !== product.id)
                                .slice(0, 6)
                                .map((featuredProduct, index) => (
                                    <ProductCard
                                        key={featuredProduct.id}
                                        id={featuredProduct.id}
                                        name={featuredProduct.name}
                                        price={featuredProduct.price}
                                        regularPrice={featuredProduct.regularPrice}
                                        salePrice={featuredProduct.salePrice}
                                        image={featuredProduct.image}
                                        images={featuredProduct.images}
                                        imageAlt={featuredProduct.imageAlt}
                                        slug={featuredProduct.slug}
                                        priority={index < 3}
                                        sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 16vw"
                                        is_in_stock={featuredProduct.is_in_stock}
                                        pricePerKilo={featuredProduct.pricePerKilo}
                                        categorySlugs={featuredProduct.categories?.map((c: any) => c.slug?.current || c.slug) || []}
                                        badge={featuredProduct.badge} badgeStyle={(featuredProduct as any).badgeStyle} offerBadgeText={(featuredProduct as any).offerBadgeText}
                                    />
                                ))}
                        </div>

                        <div className="text-center mt-10">
                            <Link href="/tienda">
                                <Button size="lg" variant="outline" className="font-light bg-transparent">
                                    Ver Todos los Productos
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}

/**
 * Texto del recuadro de la promoción a partir de las mecánicas (tiers) del evento en Sanity:
 * si todas comparten la misma descripción se muestra esa; si no, se arma con sus valores reales
 * (porcentajes, kilos mínimos y combo) sin inventar cifras.
 */
function EventTiersText({ tiers }: { tiers: any[] }) {
    const list = (tiers || []).filter((t) => Number(t?.discountValue) > 0)
    const descriptions = Array.from(new Set(list.map((t) => String(t?.description || "").trim()).filter(Boolean)))
    if (descriptions.length === 1) return <>{descriptions[0]}</>

    const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 })
    const pct = list.filter((t) => t.discountType !== "fixed").map((t) => Number(t.discountValue))
    const fixed = list.filter((t) => t.discountType === "fixed").map((t) => Number(t.discountValue))
    const minKg = Math.min(...list.map((t) => Number(t?.minKg) || 0).filter((k) => k > 0), Infinity)
    const combo = list.some((t) => t?.requiresCombo)

    let value: React.ReactNode = null
    if (pct.length) {
        const lo = Math.min(...pct), hi = Math.max(...pct)
        value = lo === hi ? <strong>{fmt(hi)}% de descuento</strong> : <>desde un <strong>{fmt(lo)}% hasta un {fmt(hi)}% de descuento</strong></>
    } else if (fixed.length) {
        value = <>hasta <strong>${fmt(Math.max(...fixed))} de descuento</strong></>
    }
    if (!value) return null
    return (
        <>
            Lleva {pct.length && Math.min(...pct) === Math.max(...pct) ? "un " : ""}{value}
            {Number.isFinite(minKg) ? ` por compras desde ${fmt(minKg)} kg` : ""} en telas seleccionadas{combo ? " (+ combo)" : ""}.
        </>
    )
}
