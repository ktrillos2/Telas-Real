"use client"

import { ACTIVE_BADGE_PROJECTION } from "@/lib/badge"
import { DesignBadge } from "@/components/design-badge"
import { DESIGN_SEARCH_FIELDS, SEARCH_POOL_MS, designOrderName, designTitle, searchDesigns } from "@/lib/design-search"

import { useState, useEffect, useRef } from "react"
import { client } from "@/sanity/lib/client"
import { groq } from "next-sanity"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Upload, X, Check, Loader2, ChevronLeft, ChevronRight, FileText, Info, AlertCircle } from "lucide-react"
import Image from "next/image"
import { useDropzone } from "react-dropzone"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { uploadPdfDesign, formatFileSize, type UploadProgress } from "@/lib/upload-utils"
import { useStoreSettings } from "@/components/store-settings-provider"

interface DesignSelectorProps {
  onDesignSelect: (category: string, design: string, isCustom: boolean, fileName?: string) => void
  category?: string
  /** Diseño que llega preseleccionado (ej. desde una colección comercial: ?diseno=<id>) */
  initialDesignId?: string
}

export function DesignSelector({ onDesignSelect, category, initialDesignId }: DesignSelectorProps) {
  // Admin → Ajustes de la tienda → «Telas sublimadas: permitir subir diseño propio (PDF)»
  const allowUpload = useStoreSettings().allowCustomDesignUpload
  const [designs, setDesigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  // Paginación por pantallas: cada página es lo que se ve (2 filas de 4 = 8 en computador, de 3 = 6 en celular).
  // Las flechas y «Anterior / Siguiente» pasan de página y el contador dice «Página X de Y».
  // firstIndex = posición del primer diseño a la vista; se piden al servidor bloques de 48 (múltiplo de 8 y de 6).
  const [firstIndex, setFirstIndex] = useState(0)
  const [perView, setPerView] = useState(8)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)")
    const update = () => setPerView(mq.matches ? 8 : 6)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  const [totalDesigns, setTotalDesigns] = useState(0)
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null)
  // Se guarda completo: al buscar o pasar de página el elegido puede no estar en la lista
  const [selectedDesign, setSelectedDesign] = useState<any | null>(null)
  // Diseño preseleccionado: se muestra primero aunque esté en otra página de resultados
  const [pinnedDesign, setPinnedDesign] = useState<any | null>(null)

  const [customFile, setCustomFile] = useState<File | null>(null)
  const [customFileName, setCustomFileName] = useState<string | null>(null)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const ITEMS_PER_PAGE = 48
  const currentView = Math.floor(firstIndex / perView)
  const page = Math.floor((currentView * perView) / ITEMS_PER_PAGE)
  // Bloque que ya llegó del servidor: mientras llega otro se muestran los recuadros de carga
  const [loadedKey, setLoadedKey] = useState("")
  const lastSearchRef = useRef(searchTerm)
  const searchPool = useRef<{ category?: string; items: any[]; at: number } | null>(null)
  const [searchCount, setSearchCount] = useState({ matches: 0, similar: 0 })

  // Fetch Designs
  useEffect(() => {
    // Si cambia la búsqueda o la página antes de que llegue la respuesta, la vieja se descarta
    let stale = false
    const fetchDesigns = async () => {
      setLoading(true)
      try {
        const start = page * ITEMS_PER_PAGE
        const end = start + ITEMS_PER_PAGE
        // Al buscar se traen todos los de la tela una sola vez y se ordenan aquí (lib/design-search.ts)
        const searching = searchTerm.trim() !== ""
        const range = searching ? "" : `[${start}...${end}]`

        const query = groq`{
          "items": *[_type == "imagenSublimada" && isActive != false && (
            !defined($category) || $category == "TODOS" || $category == "todos" || lower(category) == lower($category)
          )] | order(_createdAt desc) ${range} {
            _id,
            name,
            ${DESIGN_SEARCH_FIELDS},
            // Vista grande, carrito y pedido en alta resolución; la galería usa una miniatura nítida
            "imageUrl": image.asset->url + "?auto=format&w=1200&q=82",
            "thumbUrl": image.asset->url + "?auto=format&w=420&h=420&fit=crop&q=78",
            category,
            subcategory,
            ${ACTIVE_BADGE_PROJECTION}
          },
          "total": count(*[_type == "imagenSublimada" && isActive != false && (
             !defined($category) || $category == "TODOS" || $category == "todos" || lower(category) == lower($category)
          )])
        }`

        // Cada tela muestra solo los diseños de SU categoría (comparación exacta, sin mayúsculas).
        // Antes había un respaldo por palabras y «BRUSH SUBLIMADO» traía también los de «BRUSH STANDARD SUBLIMADO».
        const pool = searchPool.current
        const cached = searching && pool && pool.category === category && Date.now() - pool.at < SEARCH_POOL_MS ? pool.items : null
        const data = cached ? { items: cached, total: 0 } : await client.fetch(query, { category: category || null })
        if (stale) return
        if (searching) {
          if (!cached) searchPool.current = { category, items: data.items, at: Date.now() }
          const { matches, similar } = searchDesigns<any>(data.items, searchTerm)
          setDesigns([...matches, ...similar].slice(start, end))
          setTotalDesigns(matches.length + similar.length)
          setSearchCount({ matches: matches.length, similar: similar.length })
        } else {
          setDesigns(data.items)
          setTotalDesigns(data.total)
        }
        setLoadedKey(`${page}|${searchTerm}|${category}`)
      } catch (error) {
        if (stale) return
        console.error("Error fetching designs:", error)
        setDesigns([])
        setLoadedKey(`${page}|${searchTerm}|${category}`)
      } finally {
        if (!stale) setLoading(false)
      }
    }

    // Espera solo al escribir en el buscador; al pasar de página se pide de una vez
    const searchChanged = lastSearchRef.current !== searchTerm
    lastSearchRef.current = searchTerm
    const timer = setTimeout(() => {
      fetchDesigns()
    }, searchChanged ? 350 : 0)

    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [searchTerm, page, category])

  // Custom File Drop
  const onDrop = (acceptedFiles: File[], fileRejections: any[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      setCustomFile(file)
      setCustomFileName(file.name)
      return
    }

    // Fallback: If react-dropzone rejected the file due to MIME detection issues on certain OS,
    // but the file extension is .pdf, accept it
    if (fileRejections.length > 0) {
      const rejectedFile = fileRejections[0]?.file
      if (rejectedFile && rejectedFile.name && rejectedFile.name.toLowerCase().endsWith('.pdf')) {
        setCustomFile(rejectedFile)
        setCustomFileName(rejectedFile.name)
        return
      }

      const isTooLarge = fileRejections[0]?.errors?.some((e: any) => e.code === 'file-too-large')
      if (isTooLarge) {
        toast.error("El archivo excede el tamaño máximo permitido de 50 MB.")
      } else {
        toast.error("Por favor, sube tu diseño en formato PDF (.pdf).")
      }
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf', '.PDF'],
      'application/x-pdf': ['.pdf', '.PDF'],
      'application/acrobat': ['.pdf', '.PDF'],
      'applications/vnd.pdf': ['.pdf', '.PDF'],
      'text/pdf': ['.pdf', '.PDF'],
      'text/x-pdf': ['.pdf', '.PDF']
    },
    maxSize: 50 * 1024 * 1024,
    maxFiles: 1
  })

  // Cancel active upload
  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsUploading(false)
    setUploadProgress(null)
    toast.info("Subida cancelada")
  }

  // Handle Custom Design Save
  const handleSaveCustomDesign = async () => {
    if (!customFile) {
      toast.error("Por favor selecciona un archivo PDF primero.")
      return
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsUploading(true)
    setUploadProgress({
      percent: 0,
      stage: 'uploading',
      loaded: 0,
      total: customFile.size,
    })

    try {
      const data = await uploadPdfDesign(customFile, {
        signal: controller.signal,
        onProgress: (progress) => {
          setUploadProgress(progress)
        }
      })

      if (data && data.url) {
        setSelectedDesignId("custom")
        const resolvedFileName = customFileName || data.filename || "Diseño Personalizado.pdf"
        onDesignSelect("Personalizado", data.url, true, resolvedFileName)
        setIsUploadModalOpen(false)
        setCustomFile(null)
        setCustomFileName(null)
        toast.success("Diseño PDF subido correctamente")
      }
    } catch (err: any) {
      if (controller.signal.aborted) {
        return
      }
      console.error("Error al subir diseño:", err)
      toast.error(err?.message || "Error al subir el archivo")
    } finally {
      setIsUploading(false)
      setUploadProgress(null)
      abortControllerRef.current = null
    }
  }

  // Handle Design Selection
  // Preselección desde el enlace (?diseno=<id>): busca ese diseño exacto y lo elige
  useEffect(() => {
    if (!initialDesignId) return
    let cancelled = false
    client
      .fetch(
        groq`*[_type == "imagenSublimada" && _id == $id && isActive != false && !(_id in path("drafts.**"))][0]{
          _id, name, ${DESIGN_SEARCH_FIELDS}, "imageUrl": image.asset->url + "?auto=format&w=1200&q=82",
          "thumbUrl": image.asset->url + "?auto=format&w=420&h=420&fit=crop&q=78", category, subcategory, ${ACTIVE_BADGE_PROJECTION}
        }`,
        { id: initialDesignId }
      )
      .then((design: any) => {
        if (cancelled || !design?.imageUrl) return
        setPinnedDesign(design)
        handleSelect(design)
      })
      .catch((error: any) => console.error("Error fetching preselected design:", error))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDesignId])

  const handleSelect = (design: any) => {
    setSelectedDesignId(design._id)
    setSelectedDesign(design)
    setCustomFile(null)
    setCustomFileName(null)
    onDesignSelect(design.category || "Sublimado", design.imageUrl, false, designOrderName(design))
  }

  const clearSelection = () => {
    setSelectedDesignId(null)
    setCustomFile(null)
    setCustomFileName(null)
    onDesignSelect("", "", false)
  }

  const totalPages = Math.max(1, Math.ceil(totalDesigns / perView))
  const goToPage = (dir: 1 | -1) =>
    setFirstIndex(() => Math.min(totalPages - 1, Math.max(0, currentView + dir)) * perView)
  const pageReady = !loading && loadedKey === `${page}|${searchTerm}|${category}`
  const viewStart = currentView * perView - page * ITEMS_PER_PAGE
  const pageDesigns = designs.slice(viewStart, viewStart + perView)
  // El preseleccionado se agrega de primero en la página 1 sin correr a los demás (así ninguno queda sin página)
  const visibleDesigns =
    pinnedDesign && currentView === 0 && !searchTerm
      ? [pinnedDesign, ...pageDesigns.filter((d) => d._id !== pinnedDesign._id)]
      : pageDesigns
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const { matches, similar } = searchCount
  const searchSummary = matches
    ? `${plural(matches, "diseño", "diseños")} de «${searchTerm.trim()}»${similar ? ` y ${plural(similar, "parecido", "parecidos")}` : ""}`
    : similar
      ? `No hay «${searchTerm.trim()}» exacto en esta tela; estos se parecen`
      : `No encontramos «${searchTerm.trim()}» en esta tela. Prueba con otra palabra o el código.`
  // Celular: deslizar el dedo también pasa de página
  const touchStartX = useRef<number | null>(null)

  // Clear file state when modal is closed without saving
  useEffect(() => {
    if (!isUploadModalOpen && selectedDesignId !== "custom") {
      setCustomFile(null)
      setCustomFileName(null)
    }
  }, [isUploadModalOpen, selectedDesignId])


  return (
    <div className="bg-white dark:bg-zinc-900 border border-border rounded-xl p-6 shadow-sm">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h3 className="text-xl font-medium">Selecciona tu Diseño</h3>
          <p className="text-sm text-muted-foreground">{allowUpload ? "Elige de nuestra galería o sube tu propia imagen" : "Elige un diseño de nuestra galería"}</p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Busca: gatos, corazones, CA-355…"
            aria-label="Buscar diseño por nombre, tema o código"
            className="pl-9"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setFirstIndex(0) // Vuelve a la primera página
            }}
          />
        </div>
      </div>

      {/* Selected Preview (if any) */}
      <AnimatePresence>
        {(selectedDesignId || (selectedDesignId === "custom" && customFileName)) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-4 bg-muted/30 rounded-lg border border-primary/20 flex items-center gap-4"
          >
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-white border border-border flex items-center justify-center shrink-0">
              {selectedDesignId === "custom" ? (
                <FileText className="h-8 w-8 text-primary" />
              ) : (
                <Image
                  src={selectedDesign?.thumbUrl || selectedDesign?.imageUrl || "/placeholder.svg"}
                  alt="Diseño elegido"
                  fill
                  className="object-cover"
                  sizes="112px"
                />
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">
                {selectedDesignId === "custom" ? "Diseño Personalizado" : designTitle(selectedDesign)}
              </p>
              <p className="text-xs text-muted-foreground">
                {selectedDesignId === "custom" ? customFileName : selectedDesign?.code ? `Código ${selectedDesign.code}` : "Seleccionado de la galería"}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={clearSelection}>
              <X className="h-4 w-4" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

        {/* Upload Button Card (Triggers Modal) */}
        {allowUpload && (
        <Dialog 
          open={isUploadModalOpen} 
          onOpenChange={(open) => {
            if (!open && isUploading) {
              handleCancelUpload()
            }
            setIsUploadModalOpen(open)
          }}
        >
          <DialogTrigger asChild>
            <button
              type="button"
              className={`w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer
                ${selectedDesignId === 'custom'
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border text-muted-foreground hover:border-primary/50 hover:bg-muted/50 hover:text-foreground'}`}
            >
              <Upload className="h-4 w-4" />
              Subir mi propio diseño (PDF)
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Sube tu diseño personalizado</DialogTitle>
              <DialogDescription>
                Asegúrate de que tu archivo cumple con los requisitos para una sublimación perfecta.
              </DialogDescription>
            </DialogHeader>

            {/* Requirements & Important Info Box */}
            <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 rounded-xl p-4 my-2 space-y-3.5">
              <div>
                <h4 className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-medium text-sm mb-2.5">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" /> Requisitos del Archivo
                </h4>
                <ul className="space-y-2 text-amber-900/80 dark:text-amber-200/80 text-xs sm:text-sm ml-1">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Formato:</strong> Archivo PDF</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Medidas:</strong> 150 cm de ancho x máximo 1 m de largo</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Diseño:</strong> Replicable (que pueda repetirse sin cortes visibles)</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3 border-t border-amber-200/70 dark:border-amber-800/40">
                <h4 className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-medium text-sm mb-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" /> Información importante:
                </h4>
                <ul className="space-y-2 text-amber-900/80 dark:text-amber-200/80 text-xs sm:text-sm ml-1">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Pedido mínimo para sublimación:</strong> 10 metros en adelante.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span>Se realiza una muestra de <strong>20 x 20 cm</strong> para aprobación antes de producir el pedido completo.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Tiempo de entrega:</strong> 5 a 8 días hábiles después de aprobada la muestra.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Dropzone Area */}
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors duration-200 
                ${isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <input {...getInputProps()} />
              {customFile ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="p-4 bg-primary/10 text-primary rounded-full">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-foreground max-w-sm truncate">{customFileName}</p>
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                        {formatFileSize(customFile.size)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Haz clic o arrastra otro archivo para cambiarlo</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="p-4 bg-muted rounded-full">
                    <Upload className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">Arrastra tu archivo PDF aquí</p>
                    <p className="text-xs text-muted-foreground mt-1">Solo formato PDF (.pdf) hasta 50 MB</p>
                  </div>
                </div>
              )}
            </div>

            {/* Real-time Progress Bar */}
            {isUploading && (
              <div className="space-y-2 p-3.5 rounded-xl bg-primary/5 border border-primary/20">
                <div className="flex justify-between items-center text-xs font-medium">
                  <span className="text-foreground flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                    {uploadProgress?.stage === 'processing'
                      ? 'Procesando en el servidor...'
                      : `Subiendo archivo (${uploadProgress?.percent || 0}%)...`}
                  </span>
                  <span className="text-primary font-semibold">
                    {uploadProgress?.percent || 0}%
                  </span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 ease-out rounded-full"
                    style={{ width: `${Math.max(uploadProgress?.percent || 0, 5)}%` }}
                  />
                </div>
                {uploadProgress?.total ? (
                  <div className="flex justify-between items-center text-[11px] text-muted-foreground">
                    <span>
                      {uploadProgress.stage === 'processing'
                        ? 'Guardando archivo...'
                        : 'Transfiriendo datos...'}
                    </span>
                    <span>
                      {formatFileSize(uploadProgress.loaded)} / {formatFileSize(uploadProgress.total)}
                    </span>
                  </div>
                ) : null}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 mt-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  if (isUploading) {
                    handleCancelUpload()
                  } else {
                    setIsUploadModalOpen(false)
                  }
                }}
                className="hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                {isUploading ? 'Cancelar subida' : 'Cancelar'}
              </Button>
              <Button 
                onClick={handleSaveCustomDesign}
                disabled={!customFile || isUploading}
                className="gap-2 min-w-[140px]"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {uploadProgress?.stage === 'processing' ? 'Procesando...' : `Subiendo ${uploadProgress?.percent || 0}%`}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Guardar Diseño
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        )}

      {/* 2 filas de 3 en celular y de 4 en pantallas más anchas. Cada página es lo que se ve; las flechas,
          «Anterior / Siguiente» y deslizar el dedo pasan de página, y el contador lo refleja. */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {pageReady && searchTerm.trim() ? <span className="block font-medium text-foreground">{searchSummary}</span> : null}
          {totalPages > 1 ? `Página ${currentView + 1} de ${totalPages} · usa las flechas para ver más` : searchTerm.trim() ? "" : "Diseños disponibles"}
        </p>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Diseños anteriores" onClick={() => goToPage(-1)} disabled={currentView === 0} className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground hover:border-primary/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Más diseños" onClick={() => goToPage(1)} disabled={currentView >= totalPages - 1} className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground hover:border-primary/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        className="grid grid-cols-3 sm:grid-cols-4 gap-2 touch-pan-y"
        onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          const start = touchStartX.current
          touchStartX.current = null
          if (start === null) return
          const dx = e.changedTouches[0].clientX - start
          if (Math.abs(dx) > 50) goToPage(dx < 0 ? 1 : -1)
        }}
      >
        {/* Loading State */}
        {!pageReady ? (
          Array.from({ length: perView }).map((_, i) => (
            <div key={i} className="aspect-square bg-muted animate-pulse rounded-xl" />
          ))
        ) : (
          /* Designs Grid */
          visibleDesigns.map((design) => (
            <div
              key={design._id}
              onClick={() => handleSelect(design)}
              className={`relative group cursor-pointer rounded-xl overflow-hidden border-2 aspect-square transition-all bg-muted
                    ${selectedDesignId === design._id ? 'border-primary ring-2 ring-primary/20 scale-95' : 'border-transparent hover:border-border'}`}
            >
              <Image
                src={design.thumbUrl || design.imageUrl}
                alt={`Diseño sublimado ${designTitle(design)}`}
                fill
                className="object-cover transition-transform group-hover:scale-105"
                sizes="(max-width: 768px) 33vw, 160px"
              />
              <DesignBadge badge={design.badge} badgeStyle={design.badgeStyle} size="xs" />

              {/* Overlay Info */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-5 text-white">
                <p className="text-[10px] sm:text-[11px] font-medium line-clamp-2 leading-tight">{designTitle(design)}</p>
              </div>

              {/* Selected Check */}
              {selectedDesignId === design._id && (
                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                  <div className="bg-primary text-white p-1 rounded-full shadow-md">
                    <Check className="h-4 w-4" />
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pageReady && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(-1)}
            disabled={currentView === 0}
          >
            <ChevronLeft className="h-4 w-4 mr-2" /> Anterior
          </Button>
          <span className="text-xs text-muted-foreground">
            Página {currentView + 1} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(1)}
            disabled={currentView >= totalPages - 1}
          >
            Siguiente <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      )}
    </div>
  )
}
