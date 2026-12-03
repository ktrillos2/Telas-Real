"use client"

import React, { createContext, useContext, useState, useEffect } from 'react'
import { client } from '@/sanity/lib/client'
import { groq } from 'next-sanity'

// Interfaces matching the legacy structure to support existing components
interface BannersData {
    mobile: {
        imagen_1_mobile: string
        imagen_2_mobile: string
        imagen_3_mobile: string
        imagen_4_mobile: string
    }
    pc: {
        imagen_1: string
        imagen_2: string
        imagen_3: string
        imagen_4: string
    }
}

type TextosHeaderData = string[]

interface ConocenosData {
    imagen: string
    titulo: string
    descripcion: any // Allowed any for Portable Text
    boton: string
}

interface ServicioItem {
    titulo: string
    descripcion: string
    icon: string
    /** Enlace del servicio (página de la web o URL externa) */
    link?: string
}

interface ServiciosEspecialesData {
    servicios: ServicioItem[]
}

interface HomeDataResponse {
    acf: {
        banners: BannersData
        textos_header: TextosHeaderData
        conocenos: ConocenosData
        servicios_especiales: ServiciosEspecialesData
        imagen_footer: number // Legacy, mostly unused or handled by Footer queries
    }
    eventSettings?: {
        isActive?: boolean
        title?: string
        campaignName?: string
        discountType?: 'percentage' | 'fixed'
        discountPercentage?: number
        discountPromoPercentage?: number
        discountUnit?: 'meter' | 'kg'
        startDate?: string
        endDate?: string
        eventTag?: string
        discountNoPromo?: number
        discountPromo?: number
        termsAndConditions?: string
        applicableCategories?: string[]
        applicableProducts?: string[]
        tiers?: Array<{
            name?: string
            minKg?: number
            maxKg?: number
            discountType?: 'percentage' | 'fixed'
            discountValue?: number
            requiresCombo?: boolean
            comboCategorySlug?: string
            comboMinQuantity?: number
            description?: string
        }>
    }
    whatsappSettings?: {
        whatsappNumber?: string
        whatsappMessage?: string
        /** Número de e-commerce: recibe los mensajes con código que salen de la web */
        ecommerceWhatsappNumber?: string
    }
}

interface HomeDataContextType {
    data: HomeDataResponse | null
    loading: boolean
    error: Error | null
}

const HomeDataContext = createContext<HomeDataContextType | undefined>(undefined)

export function HomeDataProvider({ children }: { children: React.ReactNode }) {
    const [data, setData] = useState<HomeDataResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)

    useEffect(() => {
        let isMounted = true

        async function fetchHomeData() {
            try {
                // Fetch full objects with image expansion to get URLs.
                const richQuery = groq`{
                    "banners": *[_type == "homeBanners"][0] {
                        "pc1": desktop1.asset->url + "?auto=format&w=1920&q=80",
                        "pc2": desktop2.asset->url + "?auto=format&w=1920&q=80",
                        "pc3": desktop3.asset->url + "?auto=format&w=1920&q=80",
                        "pc4": desktop4.asset->url + "?auto=format&w=1920&q=80",
                        "mob1": mobile1.asset->url + "?auto=format&w=800&q=80",
                        "mob2": mobile2.asset->url + "?auto=format&w=800&q=80",
                        "mob3": mobile3.asset->url + "?auto=format&w=800&q=80",
                        "mob4": mobile4.asset->url + "?auto=format&w=800&q=80"
                    },
                    "conocenos": *[_type == "homeConocenos"][0] {
                        title,
                        "description": content, 
                        buttonText,
                        "image": image.asset->url + "?auto=format&w=800&q=80"
                    },
                    "services": *[_type == "homeServices"][0] {
                        services[] {
                            "titulo": title,
                            "descripcion": description,
                            icon,
                            link
                        }
                    },
                    "header": *[_type == "header"][0] {
                        ticker
                    },
                    "eventSettings": *[_type == "eventSettings" && isActive == true && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0] {
                        isActive,
                        title,
                        campaignName,
                        discountType,
                        discountPercentage,
                        discountPromoPercentage,
                        discountUnit,
                        startDate,
                        endDate,
                        eventTag,
                        discountNoPromo,
                        discountPromo,
                        termsAndConditions,
                        "applicableCategories": applicableCategories[]->slug.current,
                        "applicableProducts": applicableProducts[]->slug.current,
                        "tiers": tiers[] {
                            name,
                            minKg,
                            maxKg,
                            discountType,
                            discountValue,
                            requiresCombo,
                            "comboCategorySlug": comboCategory->slug.current,
                            comboMinQuantity,
                            description,
                            "applicableCategories": applicableCategories[]->slug.current,
                            "applicableProducts": applicableProducts[]->slug.current
                        }
                    },
                    "whatsappSettings": {
                        "whatsappNumber": coalesce(*[_type == "whatsappSettings"][0].whatsappNumber, *[_type == "globalSettings"][0].whatsappNumber, "573159021516"),
                        "ecommerceWhatsappNumber": coalesce(*[_type == "whatsappSettings"][0].ecommerceWhatsappNumber, "573159021516"),
                        "whatsappMessage": coalesce(*[_type == "whatsappSettings"][0].whatsappMessage, *[_type == "globalSettings"][0].whatsappMessage, "¡Hola! Vengo desde su página web y me gustaría recibir asesoría.")
                    }
                }`

                const richResult = await client.fetch(richQuery)

                if (isMounted) {
                    const mappedData: HomeDataResponse = {
                        acf: {
                            banners: {
                                pc: {
                                    imagen_1: richResult.banners?.pc1 || "",
                                    imagen_2: richResult.banners?.pc2 || "",
                                    imagen_3: richResult.banners?.pc3 || "",
                                    imagen_4: richResult.banners?.pc4 || ""
                                },
                                mobile: {
                                    imagen_1_mobile: richResult.banners?.mob1 || "",
                                    imagen_2_mobile: richResult.banners?.mob2 || "",
                                    imagen_3_mobile: richResult.banners?.mob3 || "",
                                    imagen_4_mobile: richResult.banners?.mob4 || ""
                                }
                            },
                            textos_header: richResult.header?.ticker || [],
                            conocenos: {
                                titulo: richResult.conocenos?.title || "",
                                descripcion: richResult.conocenos?.description || [],
                                imagen: richResult.conocenos?.image || "",
                                boton: richResult.conocenos?.buttonText || ""
                            },
                            servicios_especiales: {
                                servicios: richResult.services?.services || []
                            },
                            imagen_footer: 0
                        },
                        eventSettings: richResult.eventSettings,
                        whatsappSettings: richResult.whatsappSettings
                    }

                    setData(mappedData)
                    setError(null)
                    setLoading(false)
                }
            } catch (err) {
                if (isMounted) {
                    setError(err instanceof Error ? err : new Error('Error fetching home data'))
                    console.error('Error fetching home data:', err)
                    setLoading(false)
                }
            }
        }

        fetchHomeData()

        return () => {
            isMounted = false
        }
    }, [])

    return (
        <HomeDataContext.Provider value={{ data, loading, error }}>
            {children}
        </HomeDataContext.Provider>
    )
}

export function useHomeDataContext() {
    const context = useContext(HomeDataContext)
    if (context === undefined) {
        throw new Error('useHomeDataContext must be used within a HomeDataProvider')
    }
    return context
}

export type { HomeDataResponse, BannersData }
