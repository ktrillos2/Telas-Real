/**
 * Consultas de las columnas del Mega Menú que se llenan solas. Las usan la web (app/layout.tsx) y el admin
 * (sanity/components/MenuColumnPreview.tsx), para que el admin muestre lo mismo que se ve en la página.
 */
const IN_STOCK = `stockStatus != "outOfStock" && stock_status != "outofstock"`

export const MENU_CATALOGS = {
  usage: `*[_type == "usage" && !(title match "*sudadera*" || slug.current match "*sudadera*")] | order(title asc)`,
  tone: `*[_type == "tone"] | order(title asc)`,
  // Categorías activas con alguna tela disponible (luego se filtran con isMenuCategory)
  category: `*[_type == "category" && isActive != false && !(_id in path("drafts.**"))
      && count(*[_type == "product" && references(^._id) && ${IN_STOCK} && !(_id in path("drafts.**"))]) > 0
    ] | order(name asc)`,
  offer: `*[_type == "product" && (salePrice > 0 || sale_price > 0) && ${IN_STOCK} && !(
      references(*[_type == "category" && (slug.current in ["tijeras", "hilos", "insumos"])]._id) ||
      title match "*tijera*" || title match "*hilo*" || slug.current match "*tijera*" || slug.current match "*hilo*"
    )] | order(_createdAt desc)[0...4]`,
} as const
export type MenuCatalog = keyof typeof MENU_CATALOGS
