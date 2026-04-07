# Módulo de Documentos de Partners - Frontend (React/TypeScript)

## 📋 Descripción General

El módulo frontend de documentos de partners proporciona una interfaz de usuario intuitiva e interactiva para gestionar documentos de identidad de socios. Implementa patrones modernos de React con hooks, incluye manejo robusto de formularios, integración con API y feedback visual completo.

## 🏗️ Arquitectura

### Estructura de Componentes

```
components/partners/
├── partner-documents-modal.tsx         (🎯 Componente principal)
├── document-upload-form.tsx            (📤 Formulario de carga)
├── document-gallery.tsx                (🖼️ Galería de visualización)
├── replace-document-form.tsx           (🔄 Formulario de reemplazo)
├── partners-page-client.tsx            (📄 Página de partners modificada)

lib/
├── services/
│   └── partner-documents.service.ts    (💼 Lógica de API)
├── types/
│   └── partner-documents.ts            (📝 Tipos TypeScript)
```

### Capas de Arquitectura

```
Presentation (UI Components)
        ↓
┌───────────────────────────┐
│ PartnerDocumentsModal     │ (Orquestador principal)
├───────────────────────────┤
│ ├─ DocumentGallery        │ (Visualización)
│ ├─ DocumentUploadForm     │ (Entrada)
│ ├─ ReplaceDocumentForm    │ (Actualización)
│ └─ [Dialog, Tabs, Cards]  │ (UI Framework)
└───────────────────────────┘
        ↓
State Management (React Hooks)
        ↓
Service Layer
        ↓
┌────────────────────────────┐
│ PartnerDocumentsService    │
└────────────────────────────┘
        ↓
HTTP & API Integration
        ↓
│ API Backend (ASP.NET Core) │
```

## 📦 Tipos e Interfaces

### archivo: `lib/types/partner-documents.ts`

**DTOs del Servidor:**
```typescript
// Documento individual del servidor
interface PartnerDocumentDto {
  id: string;
  usuarioId: string;
  documentUrl: string;        // URL segura en Cloudinary
  documentType: string;       // DUI | Pasaporte | Cédula | Licencia
  fileName: string;
  fileSizeBytes: number;
  displayOrder: number;       // 1 o 2
  activo: boolean;
  fechaCreacion: string;      // ISO 8601
  fechaActualizacion: string | null;
}

// Lista de documentos
interface PartnerDocumentsListDto {
  usuarioId: string;
  documents: PartnerDocumentDto[];
  totalCount: number;
  activeCount: number;
}
```

**Respuestas:**
```typescript
interface PartnerDocumentUploadResponseDto {
  document: PartnerDocumentDto;
  message: string;              // "Documento cargado exitosamente."
}

interface PartnerDocumentDeleteResponseDto {
  documentId: string;
  message: string;              // "Documento eliminado exitosamente."
}
```

**Tipos de Negocio:**
```typescript
type DocumentType = "DUI" | "Pasaporte" | "Cédula" | "Licencia";
type DocumentDisplayOrder = 1 | 2;

const DOCUMENT_CONFIG = {
  MAX_FILE_SIZE: 10 * 1024 * 1024,                    // 10MB
  MAX_DOCUMENTS: 2,
  ALLOWED_TYPES: ["DUI", "Pasaporte", "Cédula", "Licencia"],
  ALLOWED_EXTENSIONS: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
};
```

## 🔄 Flujos de Datos

### 1. Cargar Documentos de Usuario

```
Cliente abre modal (Partner)
        ↓
PartnerDocumentsModal.useEffect()
        ↓
loadDocuments()
        ↓
PartnerDocumentsService.getDocumentsByPartnerId(partnerId)
        ↓
fetch GET /api/partners/{id}/documents
        ↓
Backend retorna PartnerDocumentsListDto
        ↓
setDocumentsList(data)
        ↓
DocumentGallery recibe documents[]
        ↓
Renderizar tarjetas de documentos
```

**Manejo de Errores:**
```typescript
try {
  const data = await partnerDocumentsService.getDocumentsByPartnerId(partnerId);
  setDocumentsList(data);
} catch (error) {
  const msg = error instanceof Error ? error.message : "Error al cargar";
  showToast("error", "Error", msg);
}
```

### 2. Cargar Nuevo Documento

```
Usuario selecciona archivo en DocumentUploadForm
        ↓
onChange → handleFileSelect()
        ↓
├─ Validar tamaño (max 10MB)
├─ Validar extensión (.jpg, .png, etc)
└─ setSelectedFile(file)
        ↓
Usuario clica "Cargar Documento"
        ↓
handleUpload()
        ↓
setUploadState({ isLoading: true, ... })
        ↓
PartnerDocumentsService.uploadDocument(partnerId, file, tipo, orden)
        ↓
FormData: archivo + tipoDocumento + orden
        ↓
fetch POST /api/partners/{id}/documents (multipart/form-data)
        ↓
if response.ok:
  ├─ showToast("success", ...)
  ├─ Limpiar estado
  ├─ onSuccess() → recargar galería
  └─ setActiveTab("gallery")
else:
  ├─ setUploadState({ error: msg })
  └─ showToast("error", ...)
```

**Validaciones en Cliente:**

```typescript
const handleFileSelect = (event) => {
  const file = event.target.files?.[0];
  
  // Validación 1: Tamaño
  if (file.size > 10 * 1024 * 1024) {
    setError("El archivo no puede exceder 10MB");
    return;
  }
  
  // Validación 2: Extensión
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  const allowed = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
  if (!allowed.includes(ext)) {
    setError("Extensión no permitida");
    return;
  }
  
  setSelectedFile(file);
};
```

### 3. Reemplazar Documento

```
Usuario clica botón "Reemplazar" en DocumentCard
        ↓
onReplace(documentId)
        ↓
setDocumentToReplace(document)
setActiveTab("replace")
        ↓
ReplaceDocumentForm renderiza documento actual
        ↓
Usuario selecciona nuevo archivo
        ↓
handleReplace()
        ↓
PartnerDocumentsService.replaceDocument(docId, newFile)
        ↓
fetch PUT /api/partners/documents/{docId}/replace
        ↓
Backend:
  ├─ Elimina imagen anterior de Cloudinary
  ├─ Sube imagen nueva
  └─ Actualiza documento en BD
        ↓
if success:
  ├─ showToast("success", ...)
  ├─ setDocumentToReplace(null)
  ├─ loadDocuments() → refresca galería
  └─ setActiveTab("gallery")
```

### 4. Eliminar Documento

```
Usuario clica icono de eliminar en tarjeta
        ↓
onDelete()
        ↓
setDeleteDocumentId(id)
        ↓
AlertDialog se abre pidiendo confirmación
        ↓
Usuario confirma
        ↓
handleDelete()
        ↓
PartnerDocumentsService.deleteDocument(docId)
        ↓
fetch DELETE /api/partners/documents/{docId}
        ↓
Backend:
  ├─ Elimina imagen de Cloudinary
  └─ Soft delete en BD (eliminado = TRUE)
        ↓
if success:
  ├─ showToast("success", ...)
  ├─ onDelete(docId) → actualiza estado
  └─ Remover de galería localmente
```

## 🎨 Componentes Detallados

### 1. PartnerDocumentsModal (Componente Principal)

**Props:**
```typescript
interface PartnerDocumentsModalProps {
  isOpen: boolean;                          // Controlado por padre
  onOpenChange: (open: boolean) => void;    // Callback para cerrar
  partnerId: string;                        // ID del socio
  partnerName?: string;                     // Nombre para título
}
```

**Estados Internos:**
```typescript
const [documentsList, setDocumentsList] = useState<PartnerDocumentsListDto | null>();
const [isLoading, setIsLoading] = useState(false);
const [activeTab, setActiveTab] = useState<"gallery" | "upload" | "replace">("gallery");
const [documentToReplace, setDocumentToReplace] = useState<PartnerDocumentDto | null>();
const loadingRef = useRef(false);  // Prevenir race conditions
```

**Ciclo de Vida:**
```typescript
useEffect(() => {
  if (isOpen && !loadingRef.current) {
    loadDocuments();  // Cargar cuando se abre
  }
}, [isOpen]);
```

**Responsabilidades:**
- ✅ Orquestar tabs (Gallery, Upload, Replace)
- ✅ Cargar documentos al abrir
- ✅ Pasar callbacks a componentes hijos
- ✅ Manejar transiciones entre tabs
- ✅ Mostrar loading state global

### 2. DocumentUploadForm

**Props:**
```typescript
interface DocumentUploadFormProps {
  partnerId: string;
  onSuccess: () => void;           // Callback cuando se carga exitosamente
  isLoading?: boolean;             // Flag padre
}
```

**Estados:**
```typescript
const [selectedFile, setSelectedFile] = useState<File | null>();
const [documentType, setDocumentType] = useState<DocumentType>("DUI");
const [displayOrder, setDisplayOrder] = useState<DocumentDisplayOrder>(1);
const [uploadState, setUploadState] = useState<FileUploadState>({
  isLoading: false,
  progress: 0,
  error: null,
});
```

**Validaciones:**
- 📄 Extensión (whitelist)
- 📊 Tamaño máximo 10MB
- 📝 Tipo de documento (select)
- 🔢 Orden (1-2)

**UI Elements:**
```typescript
<Select>                    // Tipo de documento
<Select>                    // Orden (1-2)
<Input type="file">         // File picker
<Button>                    // Upload button
<Alert>                     // Error message
```

### 3. DocumentGallery

**Props:**
```typescript
interface DocumentGalleryProps {
  documents: PartnerDocumentDto[];
  onDelete: (docId: string) => void;      // Callback para eliminar
  onReplace: (docId: string) => void;     // Callback para reemplazar
  onRefresh: () => void;                  // Callback para refrescar
  isLoading?: boolean;
}
```

**Características:**
- 🖼️ Grid de cards responsivas (1 col móvil, 2 col desktop)
- 👁️ Modal de preview de imagen
- ⚠️ Dialog de confirmación de eliminación
- 🏷️ Badge de estado (Activo/Inactivo)
- 📥 Botones de acción por tarjeta

**DocumentCard (Sub-componente):**
```typescript
interface DocumentCardProps {
  document: PartnerDocumentDto;
  onPreview: () => void;
  onDownload: () => void;
  onReplace: () => void;
  onDelete: () => void;
}
```

**Acciones por tarjeta:**
- 👁️ Ver imagen a tamaño completo
- ⬇️ Descargar imagen
- 🔄 Reemplazar documento
- 🗑️ Eliminar documento

### 4. ReplaceDocumentForm

**Props:**
```typescript
interface ReplaceDocumentFormProps {
  document: PartnerDocumentDto;    // Documento actual
  onSuccess: () => void;           // Callback después de reemplazar
  isLoading?: boolean;
}
```

**Features:**
- 📸 Preview de documento actual
- 📤 File input para nuevo archivo
- ✅ Mismas validaciones que upload
- 🔄 Animation de progreso

## 🔌 Servicio de API

### archivo: `lib/services/partner-documents.service.ts`

```typescript
class PartnerDocumentsService {
  // GET /api/partners/{partnerId}/documents
  async getDocumentsByPartnerId(partnerId: string)
    : Promise<PartnerDocumentsListDto>
  
  // GET /api/partners/documents/{documentId}
  async getDocumentById(documentId: string)
    : Promise<PartnerDocumentDto>
  
  // POST /api/partners/{partnerId}/documents (multipart)
  async uploadDocument(
    partnerId: string,
    archivo: File,
    tipoDocumento: DocumentType,
    orden: DocumentDisplayOrder
  ): Promise<PartnerDocumentUploadResponseDto>
  
  // PUT /api/partners/documents/{documentId}/replace (multipart)
  async replaceDocument(
    documentId: string,
    archivoNuevo: File
  ): Promise<PartnerDocumentUploadResponseDto>
  
  // PATCH /api/partners/documents/{documentId}
  async updateDocument(
    documentId: string,
    dto: UpdatePartnerDocumentRequestDto
  ): Promise<PartnerDocumentDto>
  
  // DELETE /api/partners/documents/{documentId}
  async deleteDocument(documentId: string)
    : Promise<PartnerDocumentDeleteResponseDto>
}
```

**Manejo de Errores:**
```typescript
private async handleError(response: Response): Promise<never> {
  let errorMessage = `HTTP ${response.status}: Error`;
  
  try {
    const data = await response.json();
    errorMessage = data.detail || errorMessage;
  } catch (e) {
    errorMessage = response.statusText || errorMessage;
  }
  
  throw new ApiClientError(response.status, title, errorMessage);
}
```

## 🔐 Seguridad

### Cliente

1. **Validación de Cliente**
   - Extensiones permitidas antes de enviar
   - Tamaño máximo en cliente (feedback rápido)
   - Tipos de documento whitelistados

2. **No Exposición de API Secrets**
   - Se usa rutas relativas (/api/...)
   - API key de Cloudinary nunca en cliente
   - URLs públicas de Cloudinary marcadas como HTTPS

3. **CORS & Cookies**
   ```typescript
   fetch("/api/...", {
     credentials: "include"  // Enviar cookies/JWT
   })
   ```

4. **Sanitización**
   - No usar innerHTML
   - Nombres de archivos como texto
   - Input fields sanitizados por React

## 🎯 UX Patterns

### Estados de Carga

```typescript
{isLoading ? (
  <Loader2 className="animate-spin" />
) : documents.length === 0 ? (
  <EmptyState />
) : (
  <DocumentGallery />
)}
```

### Feedback Visual

```typescript
// Éxito
showToast("success", "Título", "Mensaje")

// Error
showToast("error", "Error", "Detalle del error")

// Info
showToast("info", "Información", "Mensaje informativo")
```

### Confirmaciones

```typescript
<AlertDialog open={deleteDocumentId !== null}>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>¿Eliminar documento?</AlertDialogTitle>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogAction onClick={handleDelete}>
        Confirmar
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

## 📱 Responsividad

```typescript
// Grid adaptativo
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  {documents.map(doc => <DocumentCard />)}
</div>

// Botones de acciones
<div className="flex justify-end gap-2">
  {/* En móvil: stack vertical, en desktop: row */}
  <Button>Ver</Button>
  <Button>Descargar</Button>
  <Button>Reemplazar</Button>
  <Button>Eliminar</Button>
</div>
```

## 🧪 Testing Considerations

### Unit Tests

```typescript
// DocumentUploadForm
describe("DocumentUploadForm", () => {
  it("should validate file size", () => { });
  it("should validate file extension", () => { });
  it("should call uploadDocument with correct params", () => { });
});

// PartnerDocumentsService
describe("PartnerDocumentsService", () => {
  it("should call correct endpoint on upload", () => { });
  it("should handle Cloudinary errors gracefully", () => { });
  it("should include JWT in headers", () => { });
});
```

### Integration Tests

```typescript
// Modal flow
describe("PartnerDocumentsModal", () => {
  it("should load documents when opened", async () => { });
  it("should allow upload and refresh gallery", async () => { });
  it("should handle delete with confirmation", async () => { });
});
```

## 📊 Performance Optimizations

1. **Lazy Loading**
   - Images en galería: only load when visible
   - Modal dialogs: rendering condicional

2. **Memoization**
   ```typescript
   const DocumentCard = memo(({ document, ... }) => {
     // Re-render solo si props cambian
   });
   ```

3. **useCallback**
   ```typescript
   const handleUpload = useCallback(async () => {
     // Prevenir re-creación de función
   }, [partnerId, documentType]);
   ```

4. **useRef**
   - `loadingRef`: prevenir race conditions en loadDocuments
   - `fileInputRef`: acceso directo al input

## 🔄 Estado Global (si fuera necesario)

Para futuro: migrar a Context API o Zustand

```typescript
// Estructura de contexto propuesta
interface DocumentsContextType {
  documents: PartnerDocumentDto[];
  isLoading: boolean;
  loadDocuments: (partnerId: string) => Promise<void>;
  uploadDocument: (...) => Promise<void>;
  deleteDocument: (...) => Promise<void>;
}
```

## 📚 Próximas Mejoras

1. **Paginación** - Si > 2 documentos es permitido
2. **Drag & Drop** - Para actualizar orden
3. **Bulk Operations** - Delete múltiples
4. **Image Compression** - Pre-upload en cliente
5. **Progress Bar** - Upload progress visual
6. **WebP Conversion** - Mejor compresión
7. **Offline Support** - Service workers
8. **Accessibility** - ARIA labels, keyboard nav

---

**Versión:** 1.0  
**Fecha:** 2026-04-06  
**Stack:** React 18 + TypeScript + TailwindCSS + ShadCN/UI  
**Estado:** Production Ready
