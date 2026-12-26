import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useClient } from 'sanity';
import { AddToCollectionPanel } from './AddToCollectionPanel';
import { DesignBadgePanel } from './DesignBadgePanel';
import { Edit, Search, AlertTriangle, CheckCircle, Image as ImageIcon, Trash2, Plus, Folder, RefreshCw, X, Tag, Pencil, Layers, Check } from 'lucide-react';

const Card = ({ children, style = {} }: any) => (
  <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', ...style }}>
    {children}
  </div>
);

const BASE_DEFAULT_CATEGORIES = [
  'BRUSH SUBLIMADO',
  'PIEL DE CONEJO SUBLIMADO',
  'SATIN SUBLIMADO',
  'SUAVETINA SUBLIMADA',
  'SCUBA SUBLIMADA',
  'CHIFON SUBLIMADO',
  'ANTIFLUIDO SUBLIMADO',
  'SEDA SUBLIMADA',
  'TERCIOPELO SUBLIMADO',
  'LAFAYETTE SUBLIMADO',
  'LINO SUBLIMADO',
  'CREPE SUBLIMADO',
  'DAKOTA SUBLIMADA',
  'MICROFIBRA SUBLIMADA',
  'RIB 2*2 SUBLIMADO',
  'RIB PITILLO SUBLIMADO',
];

// Nombre de categoría comparable: sin espacios sobrantes y en mayúsculas. Hay diseños importados
// con la categoría guardada como "SUAVETINA SUBLIMADA " (espacio al final): el conteo los veía
// pero el filtro de la lista no.
export const normCat = (text: unknown) => String(text ?? '').trim().replace(/\s+/g, ' ').toUpperCase();

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

// Para buscar sin importar tildes ni mayúsculas
const plain = (text: unknown) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Lo que usa la tienda para mostrar y encontrar un diseño (las palabras se escriben separadas por coma)
const EMPTY_SEARCH_DATA = { title: '', code: '', theme: '', keywords: '' };

const fieldStyle: React.CSSProperties = { width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' };
const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' };
const hintStyle: React.CSSProperties = { display: 'block', fontSize: '0.75rem', color: '#6b7280', marginTop: '4px' };

interface CategoryItem {
  _id?: string;
  name: string;
  slug?: string;
  count: number;
  isRegisteredDoc: boolean;
}

export function BulkEditSublimados() {
  const client = useClient({ apiVersion: '2024-01-01' });
  const [designs, setDesigns] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subcategoryFilter, setSubcategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'active' | 'inactive' | 'hidden' | 'untitled'>('');
  const [selectedDesigns, setSelectedDesigns] = useState<string[]>([]);
  
  // New category creation in management card
  const [newCategoryNameInput, setNewCategoryNameInput] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  
  // Category edit (rename) modal state
  const [categoryToEdit, setCategoryToEdit] = useState<CategoryItem | null>(null);
  const [editCategoryNewName, setEditCategoryNewName] = useState('');
  const [editCategorySlug, setEditCategorySlug] = useState('');
  const [isCustomCategorySlug, setIsCustomCategorySlug] = useState(false);
  const [isRenamingCategory, setIsRenamingCategory] = useState(false);

  // Category delete confirmation modal state
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // Bulk update states
  const [newIsActive, setNewIsActive] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('');
  const [customCategoryInput, setCustomCategoryInput] = useState<string>('');
  const [newSubcategory, setNewSubcategory] = useState<string>('');
  const [customSubcategoryInput, setCustomSubcategoryInput] = useState<string>('');
  
  // Bulk upload states
  const [uploadCategory, setUploadCategory] = useState<string>('SUAVETINA SUBLIMADA');
  const [customUploadCategory, setCustomUploadCategory] = useState<string>('');
  const [uploadSubcategory, setUploadSubcategory] = useState<string>('');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  
  const [isUpdating, setIsUpdating] = useState(false);

  // Single design edit modal state
  const [designToEdit, setDesignToEdit] = useState<any | null>(null);
  const [editDesignName, setEditDesignName] = useState('');
  const [editSearchData, setEditSearchData] = useState(EMPTY_SEARCH_DATA);
  const [editDesignCategory, setEditDesignCategory] = useState('');
  const [editDesignCustomCategory, setEditDesignCustomCategory] = useState('');
  const [editDesignSubcategory, setEditDesignSubcategory] = useState('');
  const [editDesignCustomSubcategory, setEditDesignCustomSubcategory] = useState('');
  const [editDesignIsActive, setEditDesignIsActive] = useState<boolean>(true);
  const [isSavingDesign, setIsSavingDesign] = useState(false);

  // Extract all unique subcategories from designs
  const uniqueSubcategories = useMemo(() => {
    const set = new Set<string>();
    designs.forEach((d: any) => {
      if (d.subcategory && typeof d.subcategory === 'string' && d.subcategory.trim()) {
        set.add(d.subcategory.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [designs]);

  // Temas ya usados, para escribirlos siempre igual
  const uniqueThemes = useMemo(
    () => Array.from(new Set(designs.map((d: any) => String(d.theme || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [designs]
  );
  const untitledCount = useMemo(() => designs.filter((d: any) => d.isActive !== false && !d.title?.trim()).length, [designs]);

  // Ids de los diseños de una categoría (comparando sin espacios sobrantes ni mayúsculas)
  const findDesignIdsByCategory = async (name: string): Promise<string[]> => {
    const docs = await client.fetch<Array<{ _id: string; category?: string }>>(
      `*[_type == "imagenSublimada" && defined(category)]{ _id, category }`
    );
    return docs.filter((d) => normCat(d.category) === normCat(name)).map((d) => d._id);
  };

  // Diseños con la categoría o subcategoría mal escrita (espacios sobrantes)
  const untidyDesigns = useMemo(
    () =>
      designs.filter(
        (d: any) =>
          (typeof d.category === 'string' && d.category !== d.category.trim().replace(/\s+/g, ' ')) ||
          (typeof d.subcategory === 'string' && d.subcategory !== d.subcategory.trim().replace(/\s+/g, ' '))
      ),
    [designs]
  );
  const [fixingNames, setFixingNames] = useState(false);

  // Activos en el admin pero que la web no muestra (borrador sin publicar o cambios sin publicar)
  const hiddenOnWeb = useMemo(
    () => designs.filter((d: any) => d.isActive !== false && !d.webVisible && d.hasPendingDraft),
    [designs]
  );
  const [publishingDrafts, setPublishingDrafts] = useState(false);

  // Publica los borradores: copia el borrador al documento publicado y borra el borrador
  const publishPendingDrafts = async () => {
    if (!window.confirm(`Se publicarán ${hiddenOnWeb.length} diseño(s) para que aparezcan en la tienda. ¿Continuar?`)) return;
    setPublishingDrafts(true);
    try {
      const draftIds = hiddenOnWeb.map((d: any) => d._id).filter((id: string) => id.startsWith('drafts.'));
      for (let i = 0; i < draftIds.length; i += 100) {
        const chunk = draftIds.slice(i, i + 100);
        const drafts = await client.fetch<any[]>(`*[_id in $ids]`, { ids: chunk });
        const tx = client.transaction();
        drafts.forEach((draft) => {
          const { _rev, _updatedAt, _createdAt, ...rest } = draft;
          tx.createOrReplace({ ...rest, _id: draft._id.replace('drafts.', '') });
          tx.delete(draft._id);
        });
        await tx.commit();
      }
      await fetchData();
    } catch (err: any) {
      alert(`No se pudieron publicar los diseños: ${err?.message || err}`);
    } finally {
      setPublishingDrafts(false);
    }
  };

  const fixUntidyNames = async () => {
    setFixingNames(true);
    try {
      const tx = client.transaction();
      untidyDesigns.forEach((d: any) => {
        const set: Record<string, string> = {};
        if (typeof d.category === 'string') set.category = d.category.trim().replace(/\s+/g, ' ');
        if (typeof d.subcategory === 'string') set.subcategory = d.subcategory.trim().replace(/\s+/g, ' ');
        tx.patch(d._id, (p) => p.set(set));
      });
      await tx.commit();
      await fetchData();
    } catch (err: any) {
      alert(`No se pudieron corregir los nombres: ${err?.message || err}`);
    } finally {
      setFixingNames(false);
    }
  };

  // Fetch designs and categories
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      
      // 1. Query designs
      const designsQuery = `*[_type == "imagenSublimada"] | order(name asc) {
        _id,
        name,
        title,
        code,
        theme,
        keywords,
        category,
        subcategory,
        isActive,
        "imageUrl": image.asset->url
      }`;
      const designsData = await client.fetch(designsQuery);
      
      const designMap = new Map();
      designsData.forEach((doc: any) => {
        const id = doc._id.replace('drafts.', '');
        if (doc._id.startsWith('drafts.')) {
          designMap.set(id, doc);
        } else {
          if (!designMap.has(id)) {
            designMap.set(id, doc);
          }
        }
      });
      // Lo que ve la web: solo documentos publicados (sin "drafts.") y con isActive != false.
      // El listado muestra el borrador si existe, así que se marca aparte si la web lo ve o no.
      const publishedById = new Map<string, any>();
      designsData.forEach((doc: any) => {
        if (!doc._id.startsWith('drafts.')) publishedById.set(doc._id, doc);
      });
      const uniqueDesigns = Array.from(designMap.values()).map((doc: any) => {
        const id = doc._id.replace('drafts.', '');
        const published = publishedById.get(id);
        return {
          ...doc,
          // Un borrador antiguo puede no tener estos datos: se toman del publicado para no borrarlos al guardar
          title: doc.title ?? published?.title,
          code: doc.code ?? published?.code,
          theme: doc.theme ?? published?.theme,
          keywords: doc.keywords ?? published?.keywords,
          webVisible: Boolean(published && published.isActive !== false && published.imageUrl),
          hasPendingDraft: doc._id.startsWith('drafts.'),
          neverPublished: !published,
        };
      });
      setDesigns(uniqueDesigns);

      // 2. Query registered categoriaSublimada docs
      const registeredCatDocs = await client.fetch<Array<{ _id: string; name: string; slug?: { current: string } }>>(
        `*[_type == "categoriaSublimada" && defined(name)] | order(order asc, name asc) { _id, name, slug }`
      );

      // Calculate count per category
      const countMap = new Map<string, number>();
      uniqueDesigns.forEach((d: any) => {
        if (d.category) {
          const upperCat = normCat(d.category);
          countMap.set(upperCat, (countMap.get(upperCat) || 0) + 1);
        }
      });

      // Build registered map
      const registeredMap = new Map<string, { id: string; slug?: string }>(); // name -> { id, slug }
      registeredCatDocs.forEach((c) => {
        if (c.name) {
          registeredMap.set(normCat(c.name), { id: c._id, slug: c.slug?.current });
        }
      });

      // Prefer registered docs from Sanity, falling back to BASE_DEFAULT_CATEGORIES only if none exist
      const initialCatNames = registeredCatDocs.length > 0
        ? Array.from(registeredMap.keys())
        : BASE_DEFAULT_CATEGORIES;

      // Combine with any categories currently in use by designs
      const allCategoryNames = Array.from(
        new Set([
          ...initialCatNames,
          ...Array.from(countMap.keys()),
        ])
      ).sort((a, b) => a.localeCompare(b));

      const combinedCategories: CategoryItem[] = allCategoryNames.map((name) => {
        const reg = registeredMap.get(name);
        return {
          name,
          _id: reg?.id,
          slug: reg?.slug || slugify(name),
          count: countMap.get(name) || 0,
          isRegisteredDoc: !!reg,
        };
      });

      setCategories(combinedCategories);

      // Ensure uploadCategory is valid
      if (combinedCategories.length > 0 && !allCategoryNames.includes(uploadCategory) && uploadCategory !== 'OTRA') {
        setUploadCategory(combinedCategories[0].name);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, [client, uploadCategory]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Helper to ensure category document exists in Sanity
  const ensureCategoryDocExists = async (categoryName: string, customSlug?: string) => {
    const trimmed = categoryName.trim().toUpperCase();
    if (!trimmed) return null;

    try {
      const existing = await client.fetch<Array<{ _id: string; slug?: { current: string } }>>(
        `*[_type == "categoriaSublimada" && upper(name) == $name] { _id, slug }`,
        { name: trimmed }
      );

      const slugStr = customSlug ? slugify(customSlug) : slugify(trimmed);

      if (existing.length > 0) {
        // If existing doc doesn't have slug or has different customSlug, update it
        if (!existing[0].slug?.current || (customSlug && existing[0].slug.current !== slugStr)) {
          await client.patch(existing[0]._id).set({ slug: { _type: 'slug', current: slugStr } }).commit();
        }
        return existing[0]._id;
      }

      const newDoc = await client.create({
        _type: 'categoriaSublimada',
        name: trimmed,
        slug: { _type: 'slug', current: slugStr },
        isActive: true,
      });

      return newDoc._id;
    } catch (err: any) {
      console.error('Error ensuring category doc:', err);
      throw err;
    }
  };

  // Create new category from management section
  const handleCreateCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCategoryNameInput.trim().toUpperCase();
    if (!trimmed) {
      alert("Por favor ingresa un nombre para la categoría.");
      return;
    }

    setIsCreatingCategory(true);
    try {
      const docId = await ensureCategoryDocExists(trimmed);
      if (!docId) {
        throw new Error("No se pudo obtener el identificador de la categoría.");
      }
      setNewCategoryNameInput('');
      await fetchData();
      setUploadCategory(trimmed);
      alert(`Categoría "${trimmed}" registrada exitosamente con slug único.`);
    } catch (error: any) {
      console.error("Error creating category:", error);
      alert("Error al crear categoría: " + (error?.message || String(error)));
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // Open edit modal for category
  const handleOpenEditCategory = (cat: CategoryItem) => {
    setCategoryToEdit(cat);
    setEditCategoryNewName(cat.name);
    setEditCategorySlug(cat.slug || slugify(cat.name));
    setIsCustomCategorySlug(false);
  };

  // Confirm rename category
  const handleConfirmRenameCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!categoryToEdit) return;

    const oldName = normCat(categoryToEdit.name);
    const newName = editCategoryNewName.trim().toUpperCase();
    const finalSlug = slugify(editCategorySlug.trim() || newName);

    if (!newName) {
      alert("Por favor ingresa un nombre válido para la categoría.");
      return;
    }

    if (!finalSlug) {
      alert("Por favor ingresa un slug válido.");
      return;
    }

    setIsRenamingCategory(true);
    try {
      // 1. Find existing categoriaSublimada docs for oldName
      const existingDocs = await client.fetch<string[]>(
        `*[_type == "categoriaSublimada" && upper(name) == $name]._id`,
        { name: oldName }
      );

      const tx = client.transaction();

      if (existingDocs.length > 0) {
        existingDocs.forEach((id) => {
          tx.patch(id, (p) => p.set({ name: newName, slug: { _type: 'slug', current: finalSlug } }));
        });
      } else {
        // If not existing as a registered doc, create it
        await client.create({
          _type: 'categoriaSublimada',
          name: newName,
          slug: { _type: 'slug', current: finalSlug },
          isActive: true,
        });
      }

      // 2. Find all imagenSublimada docs that had oldName and patch them
      const affectedDesigns = await findDesignIdsByCategory(categoryToEdit.name);

      if (affectedDesigns.length > 0) {
        affectedDesigns.forEach((id) => {
          tx.patch(id, (p) => p.set({ category: newName }));
        });
      }

      // 3. Find all products that had oldName as designCategory and patch them
      const affectedProducts = await client.fetch<string[]>(
        `*[_type == "product" && (upper(designCategory) == $name || designCategory == $oldRaw)]._id`,
        { name: oldName, oldRaw: categoryToEdit.name }
      );

      if (affectedProducts.length > 0) {
        affectedProducts.forEach((id) => {
          tx.patch(id, (p) => p.set({ designCategory: newName }));
        });
      }

      await tx.commit();

      if (normCat(uploadCategory) === oldName) {
        setUploadCategory(newName);
      }
      if (normCat(categoryFilter) === oldName) {
        setCategoryFilter(newName);
      }

      setCategoryToEdit(null);
      await fetchData();
      alert(`Categoría "${oldName}" renombrada a "${newName}" (slug: "${finalSlug}") exitosamente.\nSe actualizaron ${affectedDesigns.length} diseño(s) y ${affectedProducts.length} producto(s) asociados.`);
    } catch (error: any) {
      console.error("Error renaming category:", error);
      alert("Error al renombrar categoría: " + (error?.message || String(error)));
    } finally {
      setIsRenamingCategory(false);
    }
  };

  // Delete category handler with confirmation
  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;

    setIsDeletingCategory(true);
    const catName = categoryToDelete.name;

    try {
      // 1. Delete all matching categoriaSublimada documents
      const docsToDelete = await client.fetch<string[]>(
        `*[_type == "categoriaSublimada" && (upper(name) == $name || name == $oldRaw)]._id`,
        { name: catName.trim().toUpperCase(), oldRaw: catName }
      );

      if (docsToDelete.length > 0) {
        const tx = client.transaction();
        docsToDelete.forEach((id) => tx.delete(id));
        await tx.commit();
      }

      // 2. If there are designs assigned, optionally update their category to empty
      if (categoryToDelete.count > 0) {
        const affectedDesigns = await findDesignIdsByCategory(catName);

        if (affectedDesigns.length > 0) {
          const txPatch = client.transaction();
          affectedDesigns.forEach((id) => {
            txPatch.patch(id, (p) => p.unset(['category']));
          });
          await txPatch.commit();
        }
      }

      setCategoryToDelete(null);
      await fetchData();
      alert(`Categoría "${catName}" eliminada correctamente.`);
    } catch (error: any) {
      console.error("Error deleting category:", error);
      alert("Error al eliminar categoría: " + (error?.message || String(error)));
    } finally {
      setIsDeletingCategory(false);
    }
  };

  // Handle Bulk Upload
  const handleBulkUploadFiles = async () => {
    if (uploadFiles.length === 0) {
      alert("Por favor selecciona al menos una imagen para subir.");
      return;
    }

    const finalCat = uploadCategory === 'OTRA' ? customUploadCategory.trim().toUpperCase() : uploadCategory;
    if (!finalCat) {
      alert("Por favor indica la categoría para los nuevos diseños.");
      return;
    }

    setIsUploadingFiles(true);
    setUploadProgress(`Iniciando carga de ${uploadFiles.length} imágenes...`);

    try {
      // Ensure category exists in Sanity
      await ensureCategoryDocExists(finalCat);
    } catch (catErr: any) {
      setIsUploadingFiles(false);
      alert("Error al verificar o crear la categoría de destino: " + (catErr?.message || String(catErr)));
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    try {
      for (let i = 0; i < uploadFiles.length; i++) {
        const file = uploadFiles[i];
        setUploadProgress(`Subiendo (${i + 1}/${uploadFiles.length}): ${file.name}...`);

        try {
          // 1. Upload image asset to Sanity
          const assetDoc = await client.assets.upload('image', file, {
            filename: file.name
          });

          // 2. Create imagenSublimada document
          await client.create({
            _type: 'imagenSublimada',
            name: file.name,
            category: finalCat,
            subcategory: uploadSubcategory.trim() || undefined,
            isActive: true,
            image: {
              _type: 'image',
              asset: {
                _type: 'reference',
                _ref: assetDoc._id
              }
            }
          });

          successCount++;
        } catch (fileErr) {
          console.error(`Error uploading ${file.name}:`, fileErr);
          errorCount++;
        }
      }

      alert(`Carga completada:\n• ${successCount} diseños creados exitosamente en ${finalCat}.\n${errorCount > 0 ? `• ${errorCount} fallaron.` : ''}`);
      setUploadFiles([]);
      setCustomUploadCategory('');
      setUploadSubcategory('');
      setUploadProgress('');
      await fetchData();
    } catch (err: any) {
      console.error("Error in bulk upload:", err);
      alert("Error durante la carga masiva: " + (err.message || String(err)));
    } finally {
      setIsUploadingFiles(false);
    }
  };

  // Handle Bulk Update
  const handleBulkUpdate = async () => {
    if (selectedDesigns.length === 0) return;
    
    const finalCategory = newCategory === 'OTRA' ? customCategoryInput.trim().toUpperCase() : newCategory;
    
    let finalSubcategory: string | null | undefined = undefined;
    if (newSubcategory === '__CLEAR__') {
      finalSubcategory = null; // Unset
    } else if (newSubcategory === 'OTRA') {
      finalSubcategory = customSubcategoryInput.trim();
    } else if (newSubcategory !== '') {
      finalSubcategory = newSubcategory.trim();
    }

    if (newIsActive === '' && !finalCategory && finalSubcategory === undefined) {
      alert("Por favor, selecciona al menos una acción (cambiar estado, cambiar categoría o cambiar subcategoría).");
      return;
    }

    const confirmMessage = `ATENCIÓN: Estás a punto de modificar masivamente ${selectedDesigns.length} diseño(s) sublimado(s).\n\n¿Estás seguro de que deseas continuar?`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    if (finalCategory) {
      await ensureCategoryDocExists(finalCategory);
    }

    setIsUpdating(true);
    try {
      const allIdsToCheck = selectedDesigns.flatMap(id => [id, `drafts.${id}`]);
      const existingDocs = await client.fetch(`*[_id in $ids]._id`, { ids: allIdsToCheck });
      
      const tx = client.transaction();
      
      selectedDesigns.forEach(id => {
        const patchObj: any = {};
        if (newIsActive !== '') patchObj.isActive = newIsActive === 'true';
        if (finalCategory) patchObj.category = finalCategory;
        if (finalSubcategory !== undefined && finalSubcategory !== null) {
          patchObj.subcategory = finalSubcategory;
        }

        const shouldUnsetSubcategory = finalSubcategory === null;

        const applyPatch = (targetId: string) => {
          tx.patch(targetId, p => {
            if (Object.keys(patchObj).length > 0) {
              p.set(patchObj);
            }
            if (shouldUnsetSubcategory) {
              p.unset(['subcategory']);
            }
            return p;
          });
        };

        if (existingDocs.includes(id)) {
          applyPatch(id);
        }
        if (existingDocs.includes(`drafts.${id}`)) {
          applyPatch(`drafts.${id}`);
        }
      });

      await tx.commit();
      
      setSelectedDesigns([]);
      setNewIsActive('');
      setNewCategory('');
      setCustomCategoryInput('');
      setNewSubcategory('');
      setCustomSubcategoryInput('');
      
      alert(`Se actualizaron ${selectedDesigns.length} diseño(s) exitosamente.`);
      
      await fetchData();
    } catch (error) {
      console.error('Error updating designs:', error);
      alert('Error al actualizar diseños: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsUpdating(false);
    }
  };

  // Eliminar definitivamente diseños (publicado y borrador). No se puede deshacer.
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteDesigns = async (ids: string[]) => {
    const allIds = ids.flatMap(id => [id, `drafts.${id}`]);
    const existing: string[] = await client.fetch(`*[_id in $ids]._id`, { ids: allIds });
    const failed: string[] = [];
    // Lotes de 100 documentos por transacción
    for (let i = 0; i < existing.length; i += 100) {
      const chunk = existing.slice(i, i + 100);
      try {
        const tx = client.transaction();
        chunk.forEach(id => tx.delete(id));
        await tx.commit();
      } catch {
        // Si el lote falla (p. ej. un documento referenciado), se intenta uno por uno para borrar el resto
        for (const id of chunk) {
          try { await client.delete(id); } catch { failed.push(id.replace('drafts.', '')); }
        }
      }
    }
    return { deleted: new Set(existing.map(id => id.replace('drafts.', ''))).size - new Set(failed).size, failed: Array.from(new Set(failed)) };
  };

  const confirmDeletion = (count: number) => {
    const typed = window.prompt(
      `Vas a ELIMINAR DEFINITIVAMENTE ${count} diseño(s) sublimado(s). Esta acción no se puede deshacer.\n\nSi solo quieres ocultarlos, usa "Desactivar".\n\nPara confirmar, escribe ELIMINAR:`
    );
    return (typed || '').trim().toUpperCase() === 'ELIMINAR';
  };

  const handleBulkDelete = async () => {
    if (selectedDesigns.length === 0) return;
    if (!confirmDeletion(selectedDesigns.length)) return;
    setIsDeleting(true);
    try {
      const { deleted, failed } = await deleteDesigns(selectedDesigns);
      setSelectedDesigns([]);
      alert(failed.length > 0
        ? `Se eliminaron ${deleted} diseño(s). No se pudieron eliminar ${failed.length} (pueden estar referenciados por otro documento): ${failed.map(id => designs.find(d => d._id.replace('drafts.', '') === id)?.name || id).join(', ')}`
        : `Se eliminaron ${deleted} diseño(s) definitivamente.`);
      await fetchData();
    } catch (error) {
      alert('Error al eliminar diseños: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteSingleDesign = async () => {
    if (!designToEdit) return;
    const id = String(designToEdit._id || '').replace('drafts.', '');
    if (!confirmDeletion(1)) return;
    setIsDeleting(true);
    try {
      const { failed } = await deleteDesigns([id]);
      if (failed.length > 0) {
        alert('No se pudo eliminar el diseño (puede estar referenciado por otro documento). Puedes desactivarlo en su lugar.');
      } else {
        setSelectedDesigns(prev => prev.filter(x => x !== id));
        setDesignToEdit(null);
        alert('Diseño eliminado definitivamente.');
        await fetchData();
      }
    } catch (error) {
      alert('Error al eliminar el diseño: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsDeleting(false);
    }
  };

  // Open edit modal for individual design
  const handleOpenEditDesign = (design: any) => {
    setDesignToEdit(design);
    setEditDesignName(design.name || '');
    setEditSearchData({
      title: design.title || '',
      code: design.code || '',
      theme: design.theme || '',
      keywords: (design.keywords || []).join(', '),
    });
    
    const cat = design.category || '';
    if (categories.some(c => c.name.toUpperCase() === cat.toUpperCase())) {
      setEditDesignCategory(cat.toUpperCase());
      setEditDesignCustomCategory('');
    } else if (cat) {
      setEditDesignCategory('OTRA');
      setEditDesignCustomCategory(cat);
    } else {
      setEditDesignCategory('');
      setEditDesignCustomCategory('');
    }

    const sub = design.subcategory || '';
    if (uniqueSubcategories.includes(sub)) {
      setEditDesignSubcategory(sub);
      setEditDesignCustomSubcategory('');
    } else if (sub) {
      setEditDesignSubcategory('OTRA');
      setEditDesignCustomSubcategory(sub);
    } else {
      setEditDesignSubcategory('');
      setEditDesignCustomSubcategory('');
    }

    setEditDesignIsActive(design.isActive !== false);
  };

  // Save changes to individual design
  const handleSaveIndividualDesign = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!designToEdit) return;

    const finalCategory = editDesignCategory === 'OTRA' ? editDesignCustomCategory.trim().toUpperCase() : editDesignCategory;
    
    let finalSubcategory: string | null | undefined = undefined;
    if (editDesignSubcategory === '__CLEAR__') {
      finalSubcategory = null;
    } else if (editDesignSubcategory === 'OTRA') {
      finalSubcategory = editDesignCustomSubcategory.trim() || null;
    } else if (editDesignSubcategory !== '') {
      finalSubcategory = editDesignSubcategory.trim();
    } else {
      finalSubcategory = null;
    }

    setIsSavingDesign(true);
    try {
      if (finalCategory) {
        await ensureCategoryDocExists(finalCategory);
      }

      const cleanId = designToEdit._id.replace('drafts.', '');
      const allIdsToCheck = [cleanId, `drafts.${cleanId}`];
      const existingDocs = await client.fetch(`*[_id in $ids]._id`, { ids: allIdsToCheck });

      const tx = client.transaction();
      const patchObj: any = {
        name: editDesignName.trim() || 'Sin nombre',
        isActive: editDesignIsActive,
      };

      if (finalCategory) {
        patchObj.category = finalCategory;
      }
      if (finalSubcategory) {
        patchObj.subcategory = finalSubcategory;
      }

      // Nombre, código, tema y palabras: lo que queda vacío se quita
      const emptyFields: string[] = [];
      (['title', 'code', 'theme'] as const).forEach((key) => {
        const value = editSearchData[key].trim();
        if (value) patchObj[key] = value;
        else emptyFields.push(key);
      });
      const keywords = Array.from(new Set(editSearchData.keywords.split(/[,;\n]/).map((w) => w.trim()).filter(Boolean)));
      if (keywords.length > 0) patchObj.keywords = keywords;
      else emptyFields.push('keywords');

      const shouldUnsetCategory = !finalCategory;
      const shouldUnsetSubcategory = !finalSubcategory;

      const applyPatch = (targetId: string) => {
        tx.patch(targetId, p => {
          p.set(patchObj);
          const unsetFields: string[] = [...emptyFields];
          if (shouldUnsetCategory) unsetFields.push('category');
          if (shouldUnsetSubcategory) unsetFields.push('subcategory');
          if (unsetFields.length > 0) {
            p.unset(unsetFields);
          }
          return p;
        });
      };

      if (existingDocs.includes(cleanId)) applyPatch(cleanId);
      if (existingDocs.includes(`drafts.${cleanId}`)) applyPatch(`drafts.${cleanId}`);

      await tx.commit();

      setDesignToEdit(null);
      await fetchData();
      alert('Diseño actualizado correctamente.');
    } catch (err: any) {
      console.error('Error saving design:', err);
      alert('Error al guardar el diseño: ' + (err.message || String(err)));
    } finally {
      setIsSavingDesign(false);
    }
  };

  const toggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>, filtered: any[]) => {
    if (e.target.checked) {
      setSelectedDesigns(filtered.map(p => p._id.replace('drafts.', '')));
    } else {
      setSelectedDesigns([]);
    }
  };

  const toggleSelectDesign = (id: string) => {
    const cleanId = id.replace('drafts.', '');
    setSelectedDesigns(prev => 
      prev.includes(cleanId) ? prev.filter(pId => pId !== cleanId) : [...prev, cleanId]
    );
  };

  // Filtered designs
  const filteredDesigns = useMemo(() => {
    return designs.filter(p => {
      const term = plain(search.trim());
      const matchesSearch = !term ||
        [p.name, p.title, p.code, p.theme, p.category, p.subcategory, ...(p.keywords || [])].some((v) => plain(v).includes(term));

      const matchesCategory = categoryFilter === '' || normCat(p.category) === normCat(categoryFilter);

      const matchesSubcategory = subcategoryFilter === '' ||
        (subcategoryFilter === '__NONE__' 
          ? (!p.subcategory || !p.subcategory.trim()) 
          : normCat(p.subcategory) === normCat(subcategoryFilter));

      // Los diseños sin campo isActive se consideran activos (igual que en la tienda)
      const isActive = p.isActive !== false;
      const matchesStatus =
        statusFilter === '' ||
        (statusFilter === 'untitled' && isActive && !p.title?.trim()) ||
        (statusFilter === 'hidden' ? isActive && !(p as any).webVisible && (p as any).hasPendingDraft : statusFilter === 'active' ? isActive : statusFilter === 'inactive' && !isActive);

      return matchesSearch && matchesCategory && matchesSubcategory && matchesStatus;
    });
  }, [designs, search, categoryFilter, subcategoryFilter, statusFilter]);

  const activeCount = useMemo(() => designs.filter(d => d.isActive !== false).length, [designs]);

  return (
    <div style={{ padding: '24px', backgroundColor: '#111827', minHeight: '100%', fontFamily: 'system-ui, sans-serif' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ImageIcon color="#3b82f6" size={28} />
          <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 600, margin: 0 }}>Edición Masiva y Diseños Sublimados</h1>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          style={{
            backgroundColor: '#374151',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.875rem'
          }}
        >
          <RefreshCw size={16} /> Recargar Datos
        </button>
      </div>

      {/* TOP CARDS GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        
        {/* CARD 1: Carga y Creación de Diseños */}
        <Card style={{ borderTop: '4px solid #10b981' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <ImageIcon color="#10b981" size={20} />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Crear / Subir Nuevos Diseños</h2>
          </div>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '16px' }}>
            Sube una o varias imágenes para agregarlas automáticamente como diseños sublimados a la categoría deseada.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                Categoría de Destino
              </label>
              <select 
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                {categories.map(cat => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name} ({cat.count} diseños)
                  </option>
                ))}
                <option value="OTRA">➕ Escribir otra categoría nueva...</option>
              </select>
            </div>

            {uploadCategory === 'OTRA' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Nombre de la Nueva Categoría
                </label>
                <input 
                  type="text" 
                  placeholder="Ej: FRANELA SUBLIMADA" 
                  value={customUploadCategory}
                  onChange={(e) => setCustomUploadCategory(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                Subcategoría (Opcional)
              </label>
              <input 
                type="text" 
                list="subcategories-upload-options"
                placeholder="Ej: Flores, Infantil, Geométrico..." 
                value={uploadSubcategory}
                onChange={(e) => setUploadSubcategory(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              />
              <datalist id="subcategories-upload-options">
                {uniqueSubcategories.map(sub => (
                  <option key={sub} value={sub} />
                ))}
              </datalist>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                Seleccionar Imágenes (Permite múltiples archivos)
              </label>
              <input 
                type="file" 
                multiple
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={(e) => {
                  if (e.target.files) {
                    setUploadFiles(Array.from(e.target.files));
                  }
                }}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px dashed #9ca3af', backgroundColor: '#f9fafb', fontSize: '0.875rem' }}
              />
              {uploadFiles.length > 0 && (
                <p style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '6px' }}>
                  ✓ {uploadFiles.length} archivo(s) seleccionado(s) listos para subir.
                </p>
              )}
            </div>
          </div>

          {isUploadingFiles && (
            <div style={{ backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '10px 14px', borderRadius: '6px', color: '#065f46', fontSize: '0.875rem', fontWeight: 600, marginBottom: '14px' }}>
              ⏳ {uploadProgress}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
            <button
              onClick={handleBulkUploadFiles}
              disabled={isUploadingFiles || uploadFiles.length === 0}
              style={{
                backgroundColor: '#10b981',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: (isUploadingFiles || uploadFiles.length === 0) ? 'not-allowed' : 'pointer',
                opacity: (isUploadingFiles || uploadFiles.length === 0) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'background-color 0.2s'
              }}
            >
              {isUploadingFiles ? 'Subiendo archivos...' : `Subir y Crear ${uploadFiles.length > 0 ? `(${uploadFiles.length})` : ''} Diseños`}
            </button>
          </div>
        </Card>

        {/* CARD 2: Acciones Masivas: Estado, Categorías y Subcategorías */}
        <Card style={{ borderTop: '4px solid #3b82f6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Edit color="#3b82f6" size={20} />
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Acciones Masivas</h2>
          </div>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '16px' }}>
            Aplica cambios masivos de visibilidad, categoría o subcategoría a los diseños seleccionados.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px', marginBottom: '16px' }}>
            {/* Estado */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                <CheckCircle size={14} /> Cambiar Estado
              </label>
              <select 
                value={newIsActive}
                onChange={(e) => setNewIsActive(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                <option value="">No modificar estado</option>
                <option value="true">Activar (Visibles en tienda)</option>
                <option value="false">Desactivar (Ocultos)</option>
              </select>
            </div>

            {/* Categoría */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                <Folder size={14} /> Asignar / Cambiar Categoría
              </label>
              <select 
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                <option value="">No modificar categoría</option>
                {categories.map(cat => (
                  <option key={cat.name} value={cat.name}>{cat.name}</option>
                ))}
                <option value="OTRA">➕ Escribir otra categoría personalizada...</option>
              </select>
            </div>

            {newCategory === 'OTRA' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Nombre de Nueva Categoría
                </label>
                <input 
                  type="text" 
                  placeholder="Ej: LINO SUBLIMADO" 
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
                />
              </div>
            )}

            {/* Subcategoría */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                <Layers size={14} /> Asignar / Cambiar Subcategoría
              </label>
              <select 
                value={newSubcategory}
                onChange={(e) => setNewSubcategory(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                <option value="">No modificar subcategoría</option>
                <option value="__CLEAR__">❌ Quitar / Dejar sin subcategoría</option>
                {uniqueSubcategories.length > 0 && (
                  <optgroup label="Subcategorías Existentes">
                    {uniqueSubcategories.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </optgroup>
                )}
                <option value="OTRA">➕ Escribir nueva subcategoría personalizada...</option>
              </select>
            </div>

            {newSubcategory === 'OTRA' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Nombre de Nueva Subcategoría
                </label>
                <input 
                  type="text" 
                  placeholder="Ej: Flores, Animales, Abstracto..." 
                  value={customSubcategoryInput}
                  onChange={(e) => setCustomSubcategoryInput(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box' }}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderTop: '1px solid #e5e7eb', paddingTop: '16px', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '0.875rem', color: selectedDesigns.length > 0 ? '#1e40af' : '#6b7280', fontWeight: 600, backgroundColor: selectedDesigns.length > 0 ? '#eff6ff' : '#f3f4f6', padding: '8px 14px', borderRadius: '6px' }}>
              {selectedDesigns.length} seleccionados
            </div>
            <button
              onClick={handleBulkUpdate}
              disabled={isUpdating || selectedDesigns.length === 0}
              style={{
                backgroundColor: '#3b82f6',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: (isUpdating || selectedDesigns.length === 0) ? 'not-allowed' : 'pointer',
                opacity: (isUpdating || selectedDesigns.length === 0) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'background-color 0.2s'
              }}
            >
              {isUpdating ? 'Actualizando...' : 'Actualizar Seleccionados'}
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={isDeleting || isUpdating || selectedDesigns.length === 0}
              title="Elimina definitivamente los diseños seleccionados (no solo los desactiva)"
              style={{
                backgroundColor: '#dc2626',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: (isDeleting || isUpdating || selectedDesigns.length === 0) ? 'not-allowed' : 'pointer',
                opacity: (isDeleting || isUpdating || selectedDesigns.length === 0) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Trash2 size={16} />
              {isDeleting ? 'Eliminando...' : 'Eliminar Seleccionados'}
            </button>
          </div>
        </Card>

        {/* Agregar los diseños seleccionados a una Colección Comercial (ej. Navidad) */}
        <AddToCollectionPanel selectedIds={selectedDesigns} designs={designs} />

        {/* Etiqueta (NUEVO, HALLOWEEN…) en los diseños seleccionados, sin importar la tela */}
        <DesignBadgePanel selectedIds={selectedDesigns} designs={designs} />

        {/* CARD 3: Gestión de Categorías de Sublimación */}
        <Card style={{ borderTop: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Folder color="#8b5cf6" size={20} />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Categorías ({categories.length})</h2>
            </div>
          </div>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '14px' }}>
            Crea, renombra o elimina categorías de tela sublimada fácilmente.
          </p>

          {/* Form to add category */}
          <form onSubmit={handleCreateCategory} style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
            <input 
              type="text" 
              placeholder="Nueva categoría (ej: CHIFON SUBLIMADO)" 
              value={newCategoryNameInput}
              onChange={(e) => setNewCategoryNameInput(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', fontSize: '0.875rem' }}
            />
            <button
              type="submit"
              disabled={isCreatingCategory || !newCategoryNameInput.trim()}
              style={{
                backgroundColor: '#8b5cf6',
                color: 'white',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '6px',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: (isCreatingCategory || !newCategoryNameInput.trim()) ? 'not-allowed' : 'pointer',
                opacity: (isCreatingCategory || !newCategoryNameInput.trim()) ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                whiteSpace: 'nowrap'
              }}
            >
              <Plus size={16} /> Crear
            </button>
          </form>

          {/* List of categories with edit and delete buttons */}
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '6px', backgroundColor: '#f9fafb' }}>
            {categories.map(cat => (
              <div 
                key={cat.name} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '8px 10px', 
                  borderBottom: '1px solid #f3f4f6', 
                  backgroundColor: 'white', 
                  borderRadius: '4px', 
                  marginBottom: '4px' 
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, marginRight: '8px' }}>
                  <Tag size={14} color="#8b5cf6" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0, overflow: 'hidden' }}>
                    <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                      {cat.name}
                    </span>
                    {cat.slug && (
                      <span style={{ fontSize: '0.7rem', color: '#6b7280', fontFamily: 'monospace', display: 'block' }}>
                        /{cat.slug}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.725rem', color: '#6b7280', backgroundColor: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', flexShrink: 0 }}>
                    {cat.count} diseños
                  </span>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {/* Edit category button */}
                  <button
                    type="button"
                    title={`Editar nombre y slug de "${cat.name}"`}
                    onClick={() => handleOpenEditCategory(cat)}
                    style={{
                      backgroundColor: '#f3e8ff',
                      color: '#7e22ce',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#e9d5ff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#f3e8ff';
                    }}
                  >
                    <Pencil size={14} />
                  </button>

                  {/* Delete category button */}
                  <button
                    type="button"
                    title={`Eliminar categoría "${cat.name}"`}
                    onClick={() => setCategoryToDelete(cat)}
                    style={{
                      backgroundColor: '#fee2e2',
                      color: '#b91c1c',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#fecaca';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#fee2e2';
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* DESIGNS TABLE CARD */}
      <Card>
        {hiddenOnWeb.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.875rem' }}>
            <span>
              <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {hiddenOnWeb.length} diseño(s) aparecen como activos aquí pero <strong>no se ven en la tienda</strong>: son borradores o tienen cambios sin publicar. Filtra por "No visibles en la tienda" para verlos.
            </span>
            <button
              onClick={publishPendingDrafts}
              disabled={publishingDrafts}
              style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', backgroundColor: '#dc2626', color: 'white', fontWeight: 600, cursor: 'pointer', opacity: publishingDrafts ? 0.6 : 1 }}
            >
              {publishingDrafts ? 'Publicando...' : 'Publicar todos'}
            </button>
          </div>
        )}
        {untidyDesigns.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '0.875rem' }}>
            <span>
              <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {untidyDesigns.length} diseño(s) tienen la categoría o subcategoría con espacios sobrantes (ej. "SUAVETINA SUBLIMADA "). Ya se muestran bien aquí; corrígelos para que todo quede uniforme.
            </span>
            <button
              onClick={fixUntidyNames}
              disabled={fixingNames}
              style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', backgroundColor: '#d97706', color: 'white', fontWeight: 600, cursor: 'pointer', opacity: fixingNames ? 0.6 : 1 }}
            >
              {fixingNames ? 'Corrigiendo...' : 'Corregir nombres'}
            </button>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1f2937', margin: 0 }}>Listado de Diseños Sublimados</h2>
            <span style={{ fontSize: '0.875rem', color: '#6b7280', backgroundColor: '#f3f4f6', padding: '2px 8px', borderRadius: '999px' }}>
              {filteredDesigns.length} de {designs.length}
            </span>
          </div>
          
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Category filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none', color: '#374151', backgroundColor: 'white', fontSize: '0.875rem' }}
            >
              <option value="">Todas las Categorías ({designs.length})</option>
              {categories.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>

            {/* Subcategory filter */}
            <select
              value={subcategoryFilter}
              onChange={(e) => setSubcategoryFilter(e.target.value)}
              style={{ padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none', color: '#374151', backgroundColor: 'white', fontSize: '0.875rem' }}
            >
              <option value="">Todas las Subcategorías</option>
              <option value="__NONE__">Sin Subcategoría</option>
              {uniqueSubcategories.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as '' | 'active' | 'inactive' | 'hidden' | 'untitled')}
              aria-label="Filtrar por estado"
              style={{ padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none', color: '#374151', backgroundColor: 'white', fontSize: '0.875rem' }}
            >
              <option value="">Todos los Estados ({designs.length})</option>
              <option value="active">Activos ({activeCount})</option>
              <option value="inactive">Inactivos ({designs.length - activeCount})</option>
              <option value="untitled">Activos sin nombre para el cliente ({untitledCount})</option>
              <option value="hidden">No visibles en la tienda ({hiddenOnWeb.length})</option>
            </select>

            {/* Search */}
            <div style={{ position: 'relative', width: '260px' }}>
              <input 
                type="text" 
                placeholder="Buscar por nombre, código, tema..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', paddingLeft: '36px', borderRadius: '6px', border: '1px solid #e5e7eb', outline: 'none', color: '#374151', boxSizing: 'border-box', fontSize: '0.875rem' }}
              />
              <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '10px', top: '10px' }} />
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Cargando diseños...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#6b7280', fontSize: '0.875rem' }}>
                  <th style={{ padding: '12px', width: '40px' }}>
                    <input 
                      type="checkbox" 
                      checked={filteredDesigns.length > 0 && selectedDesigns.length === filteredDesigns.length}
                      onChange={(e) => toggleSelectAll(e, filteredDesigns)}
                      style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                    />
                  </th>
                  <th style={{ padding: '12px', width: '140px' }}>Vista Previa</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Nombre</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Categoría</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Subcategoría</th>
                  <th style={{ padding: '12px', fontWeight: 600 }}>Estado</th>
                  <th style={{ padding: '12px', fontWeight: 600, textAlign: 'center', width: '80px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredDesigns.map(p => {
                  const cleanId = p._id.replace('drafts.', '');
                  const isSelected = selectedDesigns.includes(cleanId);
                  const isActive = p.isActive !== false;
                  
                  return (
                    <tr 
                      key={cleanId}
                      onClick={() => toggleSelectDesign(cleanId)}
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
                          onChange={() => toggleSelectDesign(cleanId)}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      </td>
                      <td style={{ padding: '12px' }}>
                        {p.imageUrl ? (
                          <div style={{ width: '120px', height: '120px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb', backgroundColor: '#f3f4f6' }}>
                            <img src={`${p.imageUrl}?w=240&h=240&fit=crop&auto=format&q=75`} loading="lazy" alt={p.name || 'Diseño'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ) : (
                          <div style={{ width: '120px', height: '120px', borderRadius: '4px', border: '1px solid #e5e7eb', backgroundColor: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ImageIcon size={20} color="#9ca3af" />
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontWeight: 500, color: '#111827' }}>
                        {p.title || <span style={{ color: '#b45309' }}>Sin nombre para el cliente</span>} {p._id.startsWith('drafts.') && <span style={{fontSize: '10px', color: '#ef4444', backgroundColor: '#fee2e2', padding: '2px 4px', borderRadius: '4px', marginLeft: '8px'}}>Borrador</span>}
                        <span style={{ display: 'block', marginTop: '4px', fontSize: '0.8rem', fontWeight: 400, color: '#6b7280' }}>
                          {[p.code && `Código ${p.code}`, p.theme && `Tema ${p.theme}`, `Archivo ${p.name || 'sin nombre'}`].filter(Boolean).join(' · ')}
                        </span>
                      </td>
                      <td style={{ padding: '12px', color: '#374151' }}>
                        {p.category ? (
                          <span style={{ backgroundColor: '#f3f4f6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 500 }}>
                            {p.category}
                          </span>
                        ) : (
                          <span style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: '0.8rem' }}>Sin categoría</span>
                        )}
                      </td>
                      <td style={{ padding: '12px', color: '#374151' }}>
                        {p.subcategory ? (
                          <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 500 }}>
                            {p.subcategory}
                          </span>
                        ) : (
                          <span style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: '0.8rem' }}>-</span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ 
                          padding: '4px 8px', 
                          borderRadius: '999px', 
                          fontSize: '0.75rem', 
                          fontWeight: 600,
                          backgroundColor: isActive ? '#dcfce7' : '#fee2e2',
                          color: isActive ? '#15803d' : '#b91c1c'
                        }}>
                          {isActive ? 'Activo' : 'Inactivo'}
                        </span>
                        {isActive && !(p as any).webVisible && (p as any).hasPendingDraft && (
                          <span title="Es un borrador o tiene cambios sin publicar: la tienda solo muestra diseños publicados" style={{ display: 'block', marginTop: '4px', fontSize: '0.7rem', fontWeight: 600, color: '#b91c1c' }}>
                            No visible en la tienda
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Editar este diseño"
                          onClick={() => handleOpenEditDesign(p)}
                          style={{
                            backgroundColor: '#f3f4f6',
                            color: '#4b5563',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            padding: '6px 10px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            transition: 'all 0.15s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#e5e7eb';
                            e.currentTarget.style.color = '#111827';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#f3f4f6';
                            e.currentTarget.style.color = '#4b5563';
                          }}
                        >
                          <Pencil size={12} /> Editar
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredDesigns.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#6b7280' }}>
                      No se encontraron diseños con los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* MODAL 1: EDIT / RENAME CATEGORY (Nombre y Slug) */}
      {categoryToEdit && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            maxWidth: '520px',
            width: '100%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            borderTop: '5px solid #8b5cf6',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Folder size={22} color="#8b5cf6" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Editar Categoría y Slug
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCategoryToEdit(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmRenameCategory}>
              <p style={{ color: '#4b5563', fontSize: '0.875rem', marginBottom: '14px', lineHeight: 1.5 }}>
                Renombrar la categoría actualizará su registro en Sanity y reasignará automáticamente todos sus diseños asociados.
              </p>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Nombre Actual
                </label>
                <input 
                  type="text" 
                  disabled 
                  value={categoryToEdit.name}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb', backgroundColor: '#f3f4f6', color: '#6b7280', boxSizing: 'border-box', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Nuevo Nombre de Categoría
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="Ej: BRUSH PREMIUM SUBLIMADO" 
                  value={editCategoryNewName}
                  onChange={(e) => {
                    setEditCategoryNewName(e.target.value);
                    if (!isCustomCategorySlug) {
                      setEditCategorySlug(slugify(e.target.value));
                    }
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #8b5cf6', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.95rem', fontWeight: 600 }}
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Slug Único de la Categoría (URL / Filtro Tienda)
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="ej: brush-premium-sublimado" 
                  value={editCategorySlug}
                  onChange={(e) => {
                    setIsCustomCategorySlug(true);
                    setEditCategorySlug(slugify(e.target.value));
                  }}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: '#f9fafb', boxSizing: 'border-box', fontSize: '0.9rem', fontFamily: 'monospace' }}
                />
                <p style={{ fontSize: '0.725rem', color: '#6b7280', marginTop: '4px', margin: '4px 0 0 0' }}>
                  ⚡ Se genera automáticamente según el nombre o puedes editarlo manualmente.
                </p>
              </div>

              {categoryToEdit.count > 0 && (
                <div style={{ backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', padding: '12px', borderRadius: '6px', color: '#6b21a8', fontSize: '0.85rem', marginBottom: '20px' }}>
                  ℹ️ Hay <strong>{categoryToEdit.count} diseño(s)</strong> asociados que se actualizarán automáticamente.
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setCategoryToEdit(null)}
                  disabled={isRenamingCategory}
                  style={{
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    padding: '10px 18px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: isRenamingCategory ? 'not-allowed' : 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isRenamingCategory || !editCategoryNewName.trim() || !editCategorySlug.trim()}
                  style={{
                    backgroundColor: '#8b5cf6',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: (isRenamingCategory || !editCategoryNewName.trim() || !editCategorySlug.trim()) ? 'not-allowed' : 'pointer',
                    opacity: (isRenamingCategory || !editCategoryNewName.trim() || !editCategorySlug.trim()) ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  {isRenamingCategory ? 'Guardando Cambios...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT INDIVIDUAL DESIGN (Categoría, Subcategoría, Nombre, Estado) */}
      {designToEdit && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            maxWidth: '560px',
            width: '100%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            borderTop: '5px solid #3b82f6',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Edit size={22} color="#3b82f6" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Editar Diseño Sublimado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDesignToEdit(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveIndividualDesign}>
              {/* Preview image */}
              {designToEdit.imageUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <img 
                    src={designToEdit.imageUrl} 
                    alt={designToEdit.name || 'Diseño'} 
                    style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #d1d5db' }} 
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {designToEdit.title || designToEdit.name || 'Sin nombre'}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '2px' }}>
                      ID: {designToEdit._id}
                    </div>
                  </div>
                </div>
              )}

              {/* Lo que ve y busca el cliente */}
              <div style={{ marginBottom: '14px' }}>
                <label htmlFor="diseno-title" style={labelStyle}>Nombre del diseño</label>
                <input id="diseno-title" type="text" placeholder="Ej: Abejas y girasoles" value={editSearchData.title} onChange={(e) => setEditSearchData({ ...editSearchData, title: e.target.value })} style={fieldStyle} />
                <span style={hintStyle}>El que ve el cliente en la galería y en el buscador.</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label htmlFor="diseno-code" style={labelStyle}>Código</label>
                  <input id="diseno-code" type="text" placeholder="Ej: CA-355" value={editSearchData.code} onChange={(e) => setEditSearchData({ ...editSearchData, code: e.target.value })} style={fieldStyle} />
                  <span style={hintStyle}>Llega en el pedido junto al archivo.</span>
                </div>
                <div>
                  <label htmlFor="diseno-theme" style={labelStyle}>Tema</label>
                  <input id="diseno-theme" type="text" list="diseno-temas" placeholder="Ej: Gatos" value={editSearchData.theme} onChange={(e) => setEditSearchData({ ...editSearchData, theme: e.target.value })} style={fieldStyle} />
                  <datalist id="diseno-temas">
                    {uniqueThemes.map((theme) => <option key={theme} value={theme} />)}
                  </datalist>
                  <span style={hintStyle}>Agrupa los parecidos. Elige uno de la lista si ya existe.</span>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label htmlFor="diseno-keywords" style={labelStyle}>Palabras de búsqueda</label>
                <textarea id="diseno-keywords" rows={2} placeholder="Ej: abejas, abejitas, miel, girasoles" value={editSearchData.keywords} onChange={(e) => setEditSearchData({ ...editSearchData, keywords: e.target.value })} style={{ ...fieldStyle, resize: 'vertical', fontFamily: 'inherit' }} />
                <span style={hintStyle}>Otras formas en que lo buscaría un cliente, separadas por coma.</span>
              </div>

              {/* Archivo */}
              <div style={{ marginBottom: '14px' }}>
                <label htmlFor="diseno-name" style={labelStyle}>Nombre del archivo</label>
                <input id="diseno-name" type="text" required value={editDesignName} onChange={(e) => setEditDesignName(e.target.value)} style={fieldStyle} />
                <span style={hintStyle}>Llega al pedido y con él se despacha. El cliente no lo ve si hay nombre del diseño.</span>
              </div>

              {/* Categoría */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Categoría
                </label>
                <select 
                  value={editDesignCategory}
                  onChange={(e) => setEditDesignCategory(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' }}
                >
                  <option value="">-- Sin Categoría --</option>
                  {categories.map(cat => (
                    <option key={cat.name} value={cat.name}>{cat.name}</option>
                  ))}
                  <option value="OTRA">➕ Escribir otra categoría...</option>
                </select>
              </div>

              {editDesignCategory === 'OTRA' && (
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Nombre de Categoría Personalizada
                  </label>
                  <input 
                    type="text" 
                    placeholder="Ej: LINO SUBLIMADO" 
                    value={editDesignCustomCategory}
                    onChange={(e) => setEditDesignCustomCategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' }}
                  />
                </div>
              )}

              {/* Subcategoría */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  <Layers size={14} /> Subcategoría a la que pertenece
                </label>
                <select 
                  value={editDesignSubcategory}
                  onChange={(e) => setEditDesignSubcategory(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' }}
                >
                  <option value="">-- Sin Subcategoría --</option>
                  {uniqueSubcategories.length > 0 && (
                    <optgroup label="Subcategorías Existentes">
                      {uniqueSubcategories.map(sub => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </optgroup>
                  )}
                  <option value="OTRA">➕ Escribir nueva subcategoría...</option>
                </select>
              </div>

              {editDesignSubcategory === 'OTRA' && (
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                    Nombre de Subcategoría Personalizada
                  </label>
                  <input 
                    type="text" 
                    placeholder="Ej: Flores, Infantil, Geométrico..." 
                    value={editDesignCustomSubcategory}
                    onChange={(e) => setEditDesignCustomSubcategory(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' }}
                  />
                </div>
              )}

              {/* Estado */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: '6px', textTransform: 'uppercase' }}>
                  Estado de Visibilidad
                </label>
                <select 
                  value={editDesignIsActive ? 'true' : 'false'}
                  onChange={(e) => setEditDesignIsActive(e.target.value === 'true')}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #d1d5db', outline: 'none', color: '#111827', backgroundColor: 'white', boxSizing: 'border-box', fontSize: '0.9rem' }}
                >
                  <option value="true">Activo (Visible en tienda)</option>
                  <option value="false">Inactivo (Oculto)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={handleDeleteSingleDesign}
                  disabled={isSavingDesign || isDeleting}
                  title="Eliminar definitivamente este diseño"
                  style={{
                    marginRight: 'auto',
                    backgroundColor: '#fee2e2',
                    color: '#b91c1c',
                    border: '1px solid #fecaca',
                    padding: '10px 16px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: (isSavingDesign || isDeleting) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Trash2 size={15} />
                  {isDeleting ? 'Eliminando...' : 'Eliminar'}
                </button>
                <button
                  type="button"
                  onClick={() => setDesignToEdit(null)}
                  disabled={isSavingDesign}
                  style={{
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    padding: '10px 18px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: isSavingDesign ? 'not-allowed' : 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingDesign}
                  style={{
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    cursor: isSavingDesign ? 'not-allowed' : 'pointer',
                    opacity: isSavingDesign ? 0.7 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  {isSavingDesign ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CONFIRMATION FOR DELETING CATEGORY */}
      {categoryToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            maxWidth: '480px',
            width: '100%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            borderTop: '5px solid #ef4444',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ backgroundColor: '#fee2e2', padding: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={24} color="#ef4444" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                ¿Eliminar Categoría?
              </h3>
            </div>

            <p style={{ color: '#374151', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '14px' }}>
              Estás a punto de eliminar la categoría <strong style={{ color: '#b91c1c' }}>"{categoryToDelete.name}"</strong>.
            </p>

            {categoryToDelete.count > 0 ? (
              <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fef3c7', padding: '12px', borderRadius: '6px', color: '#92400e', fontSize: '0.875rem', marginBottom: '20px', lineHeight: 1.4 }}>
                ⚠️ <strong>Aviso importante:</strong> Existen <strong>{categoryToDelete.count} diseño(s)</strong> asociados a esta categoría. Al eliminarla, los archivos de imagen <strong>NO se borrarán</strong>, pero los diseños quedarán marcados como "Sin Categoría" para que puedas reasignarlos fácilmente.
              </div>
            ) : (
              <div style={{ backgroundColor: '#f3f4f6', padding: '12px', borderRadius: '6px', color: '#4b5563', fontSize: '0.875rem', marginBottom: '20px' }}>
                Esta categoría no tiene diseños asociados actualmente.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                disabled={isDeletingCategory}
                style={{
                  backgroundColor: '#f3f4f6',
                  color: '#374151',
                  border: '1px solid #d1d5db',
                  padding: '10px 18px',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: isDeletingCategory ? 'not-allowed' : 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                disabled={isDeletingCategory}
                style={{
                  backgroundColor: '#ef4444',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: isDeletingCategory ? 'not-allowed' : 'pointer',
                  opacity: isDeletingCategory ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isDeletingCategory ? 'Eliminando...' : 'Sí, Eliminar Categoría'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
