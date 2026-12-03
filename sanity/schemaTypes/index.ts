import { type SchemaTypeDefinition } from 'sanity'
import { header } from './header'
import { textSegment, tickerMessage } from './styleFields'
import { footer } from './footer'
import { maxGlobalSettings } from './globalSettings'
import { store } from './store'
import { homeBanners } from './homeBanners'
import { homeConocenos } from './homeConocenos'
import { homeServices } from './homeServices'
import { personalizadoHero } from './personalizadoHero'
import { personalizadoFeatures } from './personalizadoFeatures'
import { personalizadoInfo } from './personalizadoInfo'
import { personalizadoRequirements } from './personalizadoRequirements'
import { personalizadoCTA } from './personalizadoCTA'
import { product } from './product'
import { category } from './category'
import { post } from './post'
import { blockContent } from './blockContent'
import { user } from './user'
import { order } from './order'
import { usage } from './usage'
import { tone } from './tone'
import { calculadoraSettings } from './calculadoraSettings'

import { imagenSublimada } from './imagenSublimada'
import { categoriaSublimada } from './categoriaSublimada'
import { homeStore } from './homeStore'
import { conocenosPage } from './conocenosPage'

import { dailyMetrics } from './dailyMetrics'
import { shortVideo } from './shortVideo'
import { eventSettings } from './eventSettings'
import { review } from './review'
import { pqr } from './pqr'
import eventConfig from './eventConfig'
import { benefitEvent } from './benefitEvent'
import { smsLog } from './smsLog'
import { empresasPage } from './empresasPage'
import { whatsappSettings } from './whatsappSettings'
import { storeAvatar } from './storeAvatar'
import { popupConfig } from './popupConfig'
import { wholesaleDriveSettings } from './wholesaleDriveSettings'
import { fabricSettings } from './fabricSettings'
import { clienteMayorista } from './clienteMayorista'
import { syncHistory } from './syncHistory'
import { jobVacancy } from './jobVacancy'
import { productReview } from './productReview'
import { coupon } from './coupon'
import { eventTerms } from './eventTerms'
import { whatsappMessages } from './whatsappMessages'
import { commercialCollection } from './commercialCollection'
import { b2bLead } from './b2bLead'
import { whatsappLead } from './whatsappLead'
import { abandonedCartSettings } from './abandonedCartSettings'
import { priceListItem, volumePricingSettings } from './priceListItem'
import { storeSettings } from './storeSettings'
import { aiAdvisorSettings } from './aiAdvisorSettings'
import { aiSearchLog } from './aiSearchLog'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    storeSettings,
    aiAdvisorSettings,
    aiSearchLog,
    priceListItem,
    volumePricingSettings,
    abandonedCartSettings,
    whatsappLead,
    b2bLead,
    commercialCollection,
    header,
    textSegment,
    tickerMessage,
    footer,
    maxGlobalSettings,
    store,
    homeBanners,
    homeConocenos,
    homeServices,
    personalizadoHero,
    personalizadoFeatures,
    personalizadoInfo,
    personalizadoRequirements,
    personalizadoCTA,
    product,
    category,
    post,
    blockContent,
    user,
    order,
    usage,
    tone,
    imagenSublimada,
    categoriaSublimada,
    homeStore,
    calculadoraSettings,
    conocenosPage,
    popupConfig,
    wholesaleDriveSettings,
    fabricSettings,
    clienteMayorista,
    syncHistory,
    dailyMetrics,
    shortVideo,
    eventSettings,
    review,
    eventConfig,
    pqr,
    benefitEvent,
    smsLog,
    empresasPage,
    whatsappSettings,
    storeAvatar,
    jobVacancy,
    productReview,
    coupon,
    eventTerms,
    whatsappMessages,
  ],
}

