import React, { useEffect, useState } from 'react';
import { useClient } from 'sanity';
import { Edit, Search, AlertTriangle, CheckCircle, Tag, DollarSign, Package } from 'lucide-react';
import { BulkSpecSheetPanel, SPEC_FIELDS, countSpecFields } from './BulkSpecSheetPanel';
import { ACTIVE_PROMOTION_QUERY, effectiveSalePrice } from '../../lib/promotions';
import { offerLabel } from '../../lib/offer-label';
import { BulkBadgeStylePanel, EMPTY_BADGE_STYLE, type BadgeStyleDraft, type BadgeStyleMode } from './BulkBadgeStylePanel';

const Card = ({ children, style = {} }: any) => (
  <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', ...style }}>
    {children}
  </div>
);

// Aísla los errores del panel de fichas técnicas: si falla, el resto de la herramienta sigue funcionando.
class PanelErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error('[Edición Masiva] Error en el panel de fichas técnicas:', error); }
  render() {
    if (this.state.error) {
      return (
        <Card style={{ borderTop: '4px solid #f59e0b' }}>
          <p style={{ margin: 0, color: '#92400e', fontSize: '0.875rem' }}>
            No se pudo mostrar el panel de fichas técnicas: {this.state.error.message}. El resto de la edición masiva sigue disponible.
          </p>
        </Card>
      );
    }
    return this.props.children;
  }
}

export function BulkEditProducts() {
  const client = useClient({ apiVersion: '2024-01-01' });
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  
  // Bulk update states
  const [newPrice, setNewPrice] = useState<string>('');
  const [newSalePrice, setNewSalePrice] = useState<string>('');
  const [newBadge, setNewBadge] = useState<string>('');
  // Vigencia de la etiqueta (fecha/hora local del navegador → ISO)
  const [newBadgeStart, setNewBadgeStart] = useState<string>('');
  const [newBadgeEnd, setNewBadgeEnd] = useState<string>('');
  const [clearBadgeDates, setClearBadgeDates] = useState(false);
  // Estilo de la etiqueta (colores, tipografía, efecto, forma)
  const [badgeStyleMode, setBadgeStyleMode] = useState<BadgeStyleMode>('keep');
  // Texto de la etiqueta automática de oferta ('' = no cambiar, CLEAR = volver a "OFERTA", '-' = ocultar)
  const [newOfferText, setNewOfferText] = useState<string>('');
  const [onlyOffer, setOnlyOffer] = useState(false);
  const [promo, setPromo] = useState<any>(null);
  const [badgeStyleDraft, setBadgeStyleDraft] = useState<BadgeStyleDraft>(EMPTY_BADGE_STYLE);
  const [newStockStatus, setNewStockStatus] = useState<string>('');
  const [newPricePerKilo, setNewPricePerKilo] = useState<string>('');
  const [newRendimiento, setNewRendimiento] = useState<string>('');
  const [newVariantLine, setNewVariantLine] = useState<string>('');
  
  const [isUpdating, setIsUpdating] = useState(false);
  // Colección comercial: selecciona sus telas y (opcional) pone la etiqueta también en sus diseños
  const [collections, setCollections] = useState<Array<{ _id: string; title?: string; isActive?: boolean; productIds: string[]; designIds: string[] }>>([]);
  const [collectionId, setCollectionId] = useState('');
  const [tagCollectionDesigns, setTagCollectionDesigns] = useState(true);
  const activeCollection = collections.find((c) => c._id === collectionId) || null;

  useEffect(() => {
    client
      .fetch(`*[_type == "commercialCollection" && !(_id in path("drafts.**"))] | order(title asc){
        _id, title, isActive,
        "productIds": array::unique(items[defined(product._ref)].product._ref),
        "designIds": array::unique(items[kind == "design" && defined(design._ref)].design._ref
          + *[_type == "imagenSublimada" && isActive != false && count(tags[@ in coalesce(^.designTags, [])]) > 0]._id)
      }`)
      .then((list: any[]) => setCollections((list || []).map((c) => ({ ...c, productIds: (c.productIds || []).filter(Boolean), designIds: (c.designIds || []).filter(Boolean).map((id: string) => id.replace('drafts.', '')) }))))
      .catch((e: any) => console.error('No se pudieron cargar las colecciones', e));
  }, [client]);

  const chooseCollection = (id: string) => {
    setCollectionId(id);
    const c = collections.find((x) => x._id === id);
    setSelectedProducts(c ? Array.from(new Set(c.productIds.map((pid) => pid.replace('drafts.', '')))) : []);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      // Fetches all products (deduplicating drafts if any, by taking the published one or the draft if no published)
      const query = `*[_type == "product"] | order(title asc) {
        _id,
        title,
        "slug": slug.current,
        attributes[]{ _key, name, value, visible, global },
        "specSheetImageUrl": specSheetImage.asset->url,
        "specPhotoUrl": images[string::startsWith(alt, "Ficha técnica")][0].asset->url,
        price,
        salePrice,
        pricePerKilo,
        rendimiento,
        variantLine,
        badge,
        badgeStartDate,
        badgeEndDate,
        badgeStyle,
        offerBadgeText,
        "categorySlugs": categories[]->slug.current,
        "imageUrl": images[0].asset->url,
        stockStatus
      }`;
      const data = await client.fetch(query);
      setPromo(await client.fetch(ACTIVE_PROMOTION_QUERY).catch(() => null));
      
      const productMap = new Map();
      data.forEach((doc: any) => {
        const id = doc._id.replace('drafts.', '');
        if (doc._id.startsWith('drafts.')) {
          productMap.set(id, doc);
        } else {
          if (!productMap.has(id)) {
            productMap.set(id, doc);
          }
        }
      });
      
      const uniqueProducts = Array.from(productMap.values());
      setProducts(uniqueProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [client]);

  const handleBulkUpdate = async () => {
    const designIds = activeCollection && tagCollectionDesigns ? activeCollection.designIds : [];
    const badgeChange = newBadge !== '' || !!newBadgeStart || !!newBadgeEnd || clearBadgeDates || badgeStyleMode !== 'keep';
    if (selectedProducts.length === 0 && !(designIds.length && badgeChange)) return;
    
    // Validate if any field is going to be updated
    if (!newPrice && !newSalePrice && newBadge === '' && !newBadgeStart && !newBadgeEnd && !clearBadgeDates && badgeStyleMode === 'keep' && newOfferText.trim() === '' && !newStockStatus && !newPricePerKilo && newRendimiento === '' && newVariantLine.trim() === '') {
      alert("Por favor, ingresa al menos un valor para actualizar.");
      return;
    }

    const confirmMessage = `ATENCIÓN: Estás a punto de modificar masivamente ${selectedProducts.length} producto(s)${designIds.length && badgeChange ? ` y la etiqueta de ${designIds.length} diseño(s) de la colección` : ''}.\n\nEsta acción NO es reversible. ¿Estás absolutamente seguro de que deseas continuar?`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    setIsUpdating(true);
    try {
      // Find out which documents actually exist before patching to avoid "document not found" errors
      const allIdsToCheck = [...selectedProducts, ...(badgeChange ? designIds : [])].flatMap(id => [id, `drafts.${id}`]);
      const existingDocs = await client.fetch(`*[_id in $ids]._id`, { ids: allIdsToCheck });
      
      const tx = client.transaction();
      
      selectedProducts.forEach(id => {
        const patchObj: any = {};
        if (newPrice) patchObj.price = Number(newPrice);
        if (newSalePrice) patchObj.salePrice = Number(newSalePrice);
        if (newPricePerKilo) patchObj.pricePerKilo = Number(newPricePerKilo);
        if (newRendimiento !== undefined && newRendimiento !== '') {
          patchObj.rendimiento = newRendimiento === 'CLEAR' ? null : newRendimiento;
        }
        if (newBadge !== undefined && newBadge !== '') {
          // If the user types 'clear', we clear the badge
          patchObj.badge = newBadge === 'CLEAR' ? null : newBadge;
        }
        if (clearBadgeDates) {
          patchObj.badgeStartDate = null;
          patchObj.badgeEndDate = null;
        } else {
          if (newBadgeStart) patchObj.badgeStartDate = new Date(newBadgeStart).toISOString();
          if (newBadgeEnd) patchObj.badgeEndDate = new Date(newBadgeEnd).toISOString();
        }
        if (newStockStatus) patchObj.stockStatus = newStockStatus;
        if (newVariantLine.trim() !== '') {
          // "CLEAR" quita la línea; se guarda con mayúscula inicial para que se agrupe igual ("crispo" = "Crispo")
          const line = newVariantLine.trim();
          patchObj.variantLine = line.toUpperCase() === 'CLEAR' ? null : line.charAt(0).toUpperCase() + line.slice(1);
        }

        if (newOfferText.trim() !== '') {
          // CLEAR = vuelve a "OFERTA"; "-" = no mostrar la etiqueta
          patchObj.offerBadgeText = newOfferText.trim().toUpperCase() === 'CLEAR' ? null : newOfferText.trim();
        }
        if (badgeStyleMode === 'set') {
          const st = badgeStyleDraft;
          patchObj.badgeStyle = {
            bgColor: st.bgColor,
            textColor: st.textColor,
            font: st.font,
            effect: st.effect,
            ...(st.effect === 'neon' || st.effect === 'highlight' ? { effectColor: st.effectColor } : {}),
            shape: st.shape,
          };
        }

        // Apply changes ONLY to the versions (draft/published) that actually exist
        const apply = (docId: string) =>
          tx.patch(docId, p => {
            const withSet = Object.keys(patchObj).length ? p.set(patchObj) : p;
            return badgeStyleMode === 'reset' ? withSet.unset(['badgeStyle']) : withSet;
          });
        if (existingDocs.includes(id)) apply(id);
        if (existingDocs.includes(`drafts.${id}`)) apply(`drafts.${id}`);
      });

      // Diseños de la colección: misma etiqueta, fechas y estilo (sale sobre el diseño en cualquier tela)
      if (badgeChange) {
        designIds.forEach((id) => {
          const d: any = {};
          if (newBadge !== '') d.badge = newBadge === 'CLEAR' ? null : newBadge;
          if (clearBadgeDates) { d.badgeStartDate = null; d.badgeEndDate = null; }
          else {
            if (newBadgeStart) d.badgeStartDate = new Date(newBadgeStart).toISOString();
            if (newBadgeEnd) d.badgeEndDate = new Date(newBadgeEnd).toISOString();
          }
          if (badgeStyleMode === 'set') {
            const st = badgeStyleDraft;
            d.badgeStyle = { bgColor: st.bgColor, textColor: st.textColor, font: st.font, effect: st.effect, ...(st.effect === 'neon' || st.effect === 'highlight' ? { effectColor: st.effectColor } : {}), shape: st.shape };
          }
          const applyD = (docId: string) =>
            tx.patch(docId, (p) => {
              const sets = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null));
              const unsets = Object.keys(d).filter((k) => d[k] === null);
              let q = Object.keys(sets).length ? p.set(sets) : p;
              if (unsets.length) q = q.unset(unsets);
              return badgeStyleMode === 'reset' ? q.unset(['badgeStyle']) : q;
            });
          if (existingDocs.includes(id)) applyD(id);
          if (existingDocs.includes(`drafts.${id}`)) applyD(`drafts.${id}`);
        });
      }

      await tx.commit();
      
      // Clear selections and inputs
      setSelectedProducts([]);
      setNewPrice('');
      setNewSalePrice('');
      setNewPricePerKilo('');
      setNewRendimiento('');
      setNewBadge('');
      setNewBadgeStart('');
      setNewBadgeEnd('');
      setClearBadgeDates(false);
      setBadgeStyleMode('keep');
      setNewOfferText('');
      setNewStockStatus('');
      setNewVariantLine('');
      
      alert(`Se actualizaron ${selectedProducts.length} producto(s)${designIds.length && badgeChange ? ` y ${designIds.length} diseño(s) de la colección` : ''} exitosamente.`);
      setCollectionId('');
      
      // Refresh list
      fetchProducts();
    } catch (error) {
      console.error('Error updating products:', error);
      alert('Error al actualizar productos: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>, filteredProducts: any[]) => {
    if (e.target.checked) {
      // Para evitar que seleccione los "drafts." accidentalmente si están renderizados directo,
      // usaremos el _id base
      setSelectedProducts(filteredProducts.map(p => p._id.replace('drafts.', '')));
    } else {
      setSelectedProducts([]);
    }
  };

  const toggleSelectProduct = (id: string) => {
    const cleanId = id.replace('drafts.', '');
    setSelectedProducts(prev => 
      prev.includes(cleanId) ? prev.filter(pId => pId !== cleanId) : [...prev, cleanId]
    );
  };

  // ¿Tiene etiqueta de oferta? (precio rebajado manual o por la promoción activa)
  const offerPrice = (p: any) => effectiveSalePrice(Number(p.price) || 0, p.salePrice, { slug: p.slug, categorySlugs: p.categorySlugs || [] }, promo);
  const filteredProducts = products.filter(p =>
    (search === '' || String(p.title ?? '').toLowerCase().includes(search.toLowerCase())) &&
    (!onlyOffer || offerPrice(p) > 0)
  );

  const formatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  });

  return (
    <div style={{ padding: '24px', backgroundColor: '#111827', minHeight: '100%', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <Edit color="#3b82f6" size={28} />
        <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 600, margin: 0 }}>Edición Masiva de Productos</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Acciones Masivas Panel */}
        <Card style={{ borderTop: '4px solid #ef4444' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <AlertTriangle color="#ef4444" size={20} />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Nuevos Valores a Aplicar</h2>
          </div>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '20px' }}>
            Los valores que ingreses aquí reemplazarán los valores actuales en los productos seleccionados. Deja en blanco lo que NO quieras modificar. (Para borrar insignias escribe "CLEAR").
          </p>

          {/* Elegir una colección (Navidad, Halloween…): selecciona sus telas y pone la etiqueta también en sus diseños */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '12px 14px', margin: '0 0 20px', borderRadius: '8px', background: '#f0f9ff', border: '1px solid #bae6fd' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0c4a6e', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Tag size={14} /> Aplicar a una colección
            </label>
            <select
              value={collectionId}
              onChange={(e) => chooseCollection(e.target.value)}
              style={{ minWidth: '260px', padding: '8px 10px', borderRadius: '6px', border: '1px solid #d1d5db', color: '#111827', background: 'white' }}
            >
              <option value="">Elegir colección…</option>
              {collections.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title || 'Sin nombre'} ({c.productIds.length} telas · {c.designIds.length} diseños){c.isActive === false ? ' · inactiva' : ''}
                </option>
              ))}
            </select>
            {activeCollection && (
              <>
                <span style={{ fontSize: '0.8rem', color: '#0c4a6e' }}>Se seleccionaron sus {activeCollection.productIds.length} telas en el listado.</span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#0c4a6e', cursor: 'pointer' }}>
                  <input type="checkbox" checked={tagCollectionDesigns} onChange={(e) => setTagCollectionDesigns(e.target.checked)} />
                  Poner la etiqueta también en sus {activeCollection.designIds.length} diseños (sin importar la tela)
                </label>
              </>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <DollarSign size={14} /> Precio Normal
              </label>
              <input 
                type="number" 
                placeholder="Ej. 15000"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <DollarSign size={14} /> Precio Oferta
              </label>
              <input 
                type="number" 
                placeholder="Ej. 12000 (0 para quitar)"
                value={newSalePrice}
                onChange={(e) => setNewSalePrice(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <DollarSign size={14} /> Precio por Kilo
              </label>
              <input 
                type="number" 
                placeholder="Ej. 25000"
                value={newPricePerKilo}
                onChange={(e) => setNewPricePerKilo(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Package size={14} /> Rendimiento (m/kg)
              </label>
              <input 
                type="text" 
                placeholder="Ej. 3.2 o 3.5"
                value={newRendimiento}
                onChange={(e) => setNewRendimiento(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Tag size={14} /> Etiquetas (Badges)
              </label>
              <input 
                type="text" 
                placeholder="Ej. CYBER DAY, NUEVO"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Tag size={14} /> Texto de la etiqueta OFERTA
              </label>
              <input
                type="text"
                placeholder='Ej. BLACK DAYS -50% ("-" oculta, CLEAR = OFERTA)'
                value={newOfferText}
                onChange={(e) => setNewOfferText(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Tag size={14} /> Etiqueta visible desde / hasta
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="datetime-local"
                  title="Visible desde (vacío = no cambiar)"
                  value={newBadgeStart}
                  disabled={clearBadgeDates}
                  onChange={(e) => setNewBadgeStart(e.target.value)}
                  style={{ flex: 1, minWidth: 0, padding: '9px 8px', borderRadius: '6px', border: '1px solid #d1d5db', color: '#111827', boxSizing: 'border-box', fontSize: '0.8rem' }}
                />
                <input
                  type="datetime-local"
                  title="Visible hasta (vacío = no cambiar)"
                  value={newBadgeEnd}
                  disabled={clearBadgeDates}
                  onChange={(e) => setNewBadgeEnd(e.target.value)}
                  style={{ flex: 1, minWidth: 0, padding: '9px 8px', borderRadius: '6px', border: '1px solid #d1d5db', color: '#111827', boxSizing: 'border-box', fontSize: '0.8rem' }}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '0.75rem', color: '#6b7280' }}>
                <input type="checkbox" checked={clearBadgeDates} onChange={(e) => setClearBadgeDates(e.target.checked)} />
                Quitar fechas (etiqueta siempre visible)
              </label>
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Package size={14} /> Estado de Stock
              </label>
              <select 
                value={newStockStatus}
                onChange={(e) => setNewStockStatus(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                <option value="">Sin Cambios</option>
                <option value="inStock">En Stock</option>
                <option value="outOfStock">Agotado</option>
                <option value="onBackorder">Bajo Pedido</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px', textTransform: 'uppercase' }}>
                <Tag size={14} /> Línea de color (ej. Crispo)
              </label>
              <input 
                type="text" 
                placeholder="Ej. Unicolor, Crispo (CLEAR para quitar)"
                value={newVariantLine}
                onChange={(e) => setNewVariantLine(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <BulkBadgeStylePanel
            mode={badgeStyleMode}
            onModeChange={setBadgeStyleMode}
            value={badgeStyleDraft}
            onChange={setBadgeStyleDraft}
            previewText={newBadge && newBadge !== 'CLEAR' ? newBadge : (products.find((p) => p._id.replace('drafts.', '') === selectedProducts[0])?.badge || '')}
            previewProduct={products.find((p) => p._id.replace('drafts.', '') === selectedProducts[0]) || null}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '16px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
            <div style={{ fontSize: '0.875rem', color: selectedProducts.length > 0 ? '#1e40af' : '#6b7280', fontWeight: 600, backgroundColor: selectedProducts.length > 0 ? '#eff6ff' : '#f3f4f6', padding: '8px 16px', borderRadius: '6px' }}>
              {selectedProducts.length} productos seleccionados
            </div>
            <button
              onClick={handleBulkUpdate}
              disabled={isUpdating || selectedProducts.length === 0}
              style={{
                backgroundColor: '#ef4444',
                color: 'white',
                padding: '10px 24px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: (isUpdating || selectedProducts.length === 0) ? 'not-allowed' : 'pointer',
                opacity: (isUpdating || selectedProducts.length === 0) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'background-color 0.2s'
              }}
            >
              {isUpdating ? 'Aplicando cambios...' : 'Actualizar Seleccionados'}
            </button>
          </div>
        </Card>

        {/* Fichas técnicas: formulario para seleccionados o importación CSV */}
        <PanelErrorBoundary>
          <BulkSpecSheetPanel
            client={client}
            products={products}
            selectedIds={selectedProducts}
            onDone={() => { setSelectedProducts([]); fetchProducts(); }}
          />
        </PanelErrorBoundary>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Listado de Productos</h2>
          
          <div style={{ position: 'relative', width: '300px' }}>
            <input 
              type="text" 
              placeholder="Buscar producto por nombre..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', paddingLeft: '36px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none', color: '#374151', boxSizing: 'border-box' }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginLeft: '12px', fontSize: '0.8rem', color: '#374151', whiteSpace: 'nowrap', cursor: 'pointer' }}>
              <input type="checkbox" checked={onlyOffer} onChange={(e) => { setOnlyOffer(e.target.checked); setSelectedProducts([]); }} />
              Solo con etiqueta OFERTA
            </label>
            <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '10px', top: '10px' }} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Cargando productos...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#6b7280', fontSize: '0.875rem' }}>
                  <th style={{ padding: '12px', width: '40px' }}>
                    <input 
                      type="checkbox" 
                      checked={filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length}
                      onChange={(e) => toggleSelectAll(e, filteredProducts)}
                      style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                    />
                  </th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Producto</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Precio</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Oferta</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Precio x Kilo</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Rendimiento</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Etiquetas</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Estado Stock</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Ficha Técnica</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => {
                  const cleanId = p._id.replace('drafts.', '');
                  const isSelected = selectedProducts.includes(cleanId);
                  
                  return (
                    <tr 
                      key={cleanId}
                      onClick={() => toggleSelectProduct(cleanId)}
                      style={{ 
                        borderBottom: '1px solid #e5e7eb', 
                        cursor: 'pointer', 
                        backgroundColor: isSelected ? '#eff6ff' : 'white', 
                        transition: 'background 0.2s' 
                      }}
                    >
                      <td style={{ padding: '12px' }} onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={isSelected}
                          onChange={() => toggleSelectProduct(cleanId)}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      </td>
                      <td style={{ padding: '12px', fontWeight: 500, color: '#111827' }}>
                        {p.title} {p.variantLine && <span style={{fontSize: '10px', color: '#5b21b6', backgroundColor: '#ede9fe', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px'}}>{p.variantLine}</span>} {p._id.startsWith('drafts.') && <span style={{fontSize: '10px', color: '#ef4444', backgroundColor: '#fee2e2', padding: '2px 4px', borderRadius: '4px', marginLeft: '8px'}}>Borrador</span>}
                      </td>
                      <td style={{ padding: '12px', color: '#374151' }}>
                        {p.price ? formatter.format(p.price) : 'N/A'}
                      </td>
                      <td style={{ padding: '12px', color: offerPrice(p) ? '#ef4444' : '#9ca3af' }}>
                        {offerPrice(p) ? formatter.format(offerPrice(p)) : 'Sin oferta'}
                        {offerPrice(p) > 0 && (
                          <div style={{ marginTop: 4 }}>
                            {offerLabel(p.offerBadgeText) ? (
                              <span style={{ background: '#E50914', color: 'white', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{offerLabel(p.offerBadgeText)}</span>
                            ) : (
                              <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>Etiqueta oculta</span>
                            )}
                            {!(Number(p.salePrice) > 0 && Number(p.salePrice) < Number(p.price)) && <div style={{ fontSize: '0.65rem', color: '#6b7280', marginTop: 2 }}>por la promoción</div>}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px', color: '#374151' }}>
                        {p.pricePerKilo ? formatter.format(p.pricePerKilo) : 'N/A'}
                      </td>
                      <td style={{ padding: '12px', color: '#374151' }}>
                        {p.rendimiento ? `${p.rendimiento} m/kg` : <span style={{ color: '#9ca3af' }}>Por categoría</span>}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {p.badge ? (
                          <span style={{ backgroundColor: '#fef08a', color: '#854d0e', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>
                            {p.badge}
                          </span>
                        ) : null}
                        {p.badge ? ((p.badgeStartDate || p.badgeEndDate) ? (
                          <div style={{ fontSize: '0.7rem', color: p.badgeEndDate && new Date(p.badgeEndDate) < new Date() ? '#dc2626' : '#6b7280', marginTop: '4px', whiteSpace: 'nowrap' }}>
                            {p.badgeStartDate ? `desde ${new Date(p.badgeStartDate).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}` : ''}
                            {p.badgeStartDate && p.badgeEndDate ? ' · ' : ''}
                            {p.badgeEndDate ? `hasta ${new Date(p.badgeEndDate).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}` : ''}
                          </div>
                        ) : null
                        ) : (
                          <span style={{ color: '#9ca3af', fontSize: '0.875rem' }}>-</span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ 
                          padding: '4px 8px', 
                          borderRadius: '999px', 
                          fontSize: '0.75rem', 
                          fontWeight: 600,
                          backgroundColor: p.stockStatus === 'inStock' ? '#dcfce7' : p.stockStatus === 'outOfStock' ? '#fee2e2' : '#fef3c7',
                          color: p.stockStatus === 'inStock' ? '#15803d' : p.stockStatus === 'outOfStock' ? '#b91c1c' : '#b45309'
                        }}>
                          {p.stockStatus === 'inStock' ? 'En Stock' : p.stockStatus === 'outOfStock' ? 'Agotado' : p.stockStatus === 'onBackorder' ? 'Bajo Pedido' : p.stockStatus || 'Desconocido'}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.75rem' }}>
                        {(() => {
                          const filled = countSpecFields(p.attributes);
                          const complete = filled === SPEC_FIELDS.length;
                          return (
                            <>
                            <span title="Campos de ficha técnica completos" style={{ padding: '4px 8px', borderRadius: '999px', fontWeight: 600, backgroundColor: complete ? '#dcfce7' : filled > 0 ? '#fef3c7' : '#f3f4f6', color: complete ? '#15803d' : filled > 0 ? '#b45309' : '#6b7280' }}>
                              {filled}/{SPEC_FIELDS.length}
                            </span>
                            {(p.specPhotoUrl || p.specSheetImageUrl) && (
                              <a href={p.specPhotoUrl || p.specSheetImageUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} title="Ver imagen de la ficha técnica" style={{ marginLeft: '6px' }}>
                                <img src={`${p.specPhotoUrl || p.specSheetImageUrl}?w=64&h=64&fit=crop`} alt="Ficha" style={{ width: '28px', height: '28px', objectFit: 'cover', borderRadius: '4px', verticalAlign: 'middle', border: '1px solid #e5e7eb' }} />
                              </a>
                            )}
                            </>
                          );
                        })()}
                      </td>
                    </tr>
                  )
                })}
                {filteredProducts.length === 0 && !loading && (
                  <tr>
                    <td colSpan={9} style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
                      No se encontraron productos.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
