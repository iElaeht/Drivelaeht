# 📦 Drivelaeht

Plataforma web full-stack de **código open source** y espacio de trabajo personal para gestión de archivos, carpetas, enlaces compartidos, portapapeles inteligente y directorio de contactos, construida con **Next.js**, **TypeScript**, **Tailwind CSS**, **Prisma ORM** y **PostgreSQL**.

---

## 🌐 Open Source y enfoque del proyecto

**Drivelaeht** es un proyecto de **código open source** pensado para personas o equipos que tienen un **servidor propio** (o infraestructura propia) y buscan un **Drive personal** con funciones extra sin depender de servicios cerrados de terceros.

- **Estado actual:** el proyecto **no está terminado al 100 %** y aún tiene puntos por mejorar, pero ya es **funcional y ha sido probado** en uso real.
- **Enfoque principal:** ideal si quieres administrar tus propios archivos, guardar imágenes de forma local en `STORAGE_ROOT` y acceder desde tu **móvil** en red local o en remoto para intercambiar archivos más rápido sin andar conectando el teléfono por cable a la PC, o cuando estás lejos y no tienes un USB a la mano.

---

## ✨ Características principales

- **🔐 Autenticación y seguridad de cuenta:**
  - Registro e inicio de sesión con validación de credenciales y control de intentos fallidos (`failedLoginAttempts`, `lockedUntil`).
  - Verificación por correo electrónico (`isEmailVerified`) y autenticación en dos pasos (`twoFactorCode`, `twoFactorExpires`, `twoFactorAttempts`, `twoFactorLockedUntil`).
  - Recuperación de contraseña mediante código temporal con bloqueo por intentos (`resetCode`, `resetExpires`, `resetAttempts`, `resetLockedUntil`).
  - Gestión de sesiones persistentes en base de datos (`Session`) con registro de agente de dispositivo, IP y expiración, más auditoría de acciones en `ActivityLog`.
- **📁 Explorador de archivos, carpetas y enlaces compartidos:**
  - Jerarquía de carpetas (`Folder` con subcarpetas recursivas y borrado lógico vía `deletedAt`).
  - Gestión de archivos e imágenes locales (`File`) con seguimiento de cuota y espacio utilizado (`storageUsed` / `storageQuota`), favoritos (`isStarred`), visibilidad (`isPublic`), borrado lógico y restauración.
  - Generación de enlaces compartidos (`ShareLink`) con token único, fecha de expiración y contador de vistas (`viewsCount`).
- **📋 Portapapeles inteligente (`/clipboard`):**
  - Creación, edición, fijado (`isPinned`), etiquetado (`tag`) y tipado (`TEXT`, `URL`, `CODE`, `NOTE`).
  - Placeholders dinámicos según el tipo y la etiqueta activa, etiquetas rápidas (`Trabajo`, `Código`, `Enlaces`, `Comandos`), pegado desde el portapapeles del sistema, formateo de JSON y limpieza de líneas.
  - Filtrado por texto, tipo, etiqueta y fijados, vistas de cuadrícula y lista, copiado en un clic y limpieza masiva con confirmación.
- **👥 Directorio de contactos (`/contacts`):**
  - Gestión completa (`GET`, `POST`, `PATCH`, `DELETE`) de contactos personales y datos opcionales de empresa (`company`, `companyPhone`, `companyEmail`), notas e indicativo de favorito (`isFavorite`).
  - Filtrado por búsqueda, favoritos y empresa, ordenamiento (`name_asc`, `name_desc`, `recent`, `company`), vistas de cuadrícula y lista, edición modal, borrado inline en dos pasos y copiado rápido de datos.

---

## 🛠️ Stack tecnológico

- **⚡ Framework y lenguaje:** Next.js (App Router), React, TypeScript.
- **🎨 Estilos e interfaz:** Tailwind CSS con vistas de cuadrícula y lista y estados de interacción en los componentes.
- **🗄️ Base de datos y ORM:** PostgreSQL con Prisma ORM (`prisma/schema.prisma`) y validación de payloads con Zod (`src/lib/validators.ts`).
- **💾 Almacenamiento y correo:** almacenamiento local configurable en `STORAGE_ROOT` y envío de correos transaccionales vía SMTP.

---

## 📂 Estructura de carpetas y archivos clave

```text
src
├── app
│   ├── (protected)
│   │   ├── clipboard
│   │   │   ├── components
│   │   │   │   ├── ClipboardComposer.tsx
│   │   │   │   ├── ClipboardDeleteConfirm.tsx
│   │   │   │   ├── ClipboardFormatModal.tsx
│   │   │   │   ├── ClipboardItemCard.tsx
│   │   │   │   ├── ClipboardItemRow.tsx
│   │   │   │   ├── ClipboardToolbar.tsx
│   │   │   │   └── ClipboardWorkspace.tsx
│   │   │   ├── hooks
│   │   │   │   └── useClipboardItems.ts
│   │   │   └── page.tsx
│   │   ├── contacts
│   │   │   ├── components
│   │   │   │   ├── ContactCard.tsx
│   │   │   │   ├── ContactComposer.tsx
│   │   │   │   ├── ContactEditModal.tsx
│   │   │   │   ├── ContactRow.tsx
│   │   │   │   ├── ContactsWorkspace.tsx
│   │   │   │   └── ContactToolbar.tsx
│   │   │   ├── hooks
│   │   │   │   └── useContacts.ts
│   │   │   └── page.tsx
│   │   ├── dashboard
│   │   │   └── page.tsx
│   │   ├── folders
│   │   │   ├── components
│   │   │   │   └── FoldersExplorer.tsx
│   │   │   ├── files
│   │   │   │   ├── FileEditModal.tsx
│   │   │   │   ├── FilesFiltersBar.tsx
│   │   │   │   ├── FilesSection.tsx
│   │   │   │   └── UploadConfirmModal.tsx
│   │   │   ├── folders
│   │   │   │   └── FoldersSection.tsx
│   │   │   ├── ExplorerPagination.tsx
│   │   │   └── page.tsx
│   │   ├── settings
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── (public)
│   │   ├── forgot-password
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── login
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── register
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   └── share
│   ├── api
│   │   ├── auth/...
│   │   ├── clipboard/route.ts
│   │   ├── contacts/route.ts
│   │   ├── files/...
│   │   ├── folders/...
│   │   ├── share/route.ts
│   │   └── storage/usage/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components
│   ├── auth
│   │   └── TokenModal.tsx
│   ├── layout
│   │   ├── Footer.tsx
│   │   ├── Navbar.tsx
│   │   ├── NavbarShell.tsx
│   │   ├── ProtectedShell.tsx
│   │   └── Sidebar.tsx
│   ├── profile
│   │   ├── MediaPickerModal.tsx
│   │   ├── ProfileCard.tsx
│   │   └── ProfileEditModal.tsx
│   ├── settings
│   │   ├── AccountTab.tsx
│   │   ├── DangerZoneTab.tsx
│   │   ├── SecurityTab.tsx
│   │   ├── SessionsTab.tsx
│   │   └── ThemeSelector.tsx
│   ├── shared
│   │   ├── BottomUp.tsx
│   │   ├── ScrollActivity.tsx
│   │   ├── ScrollReveal.tsx
│   │   ├── Skeletons.tsx
│   │   └── ThemeToggle.tsx
│   └── ui
│       └── ToastAlert.tsx
├── lib
│   ├── api-auth.ts
│   ├── email-domain.ts
│   ├── format.ts
│   ├── mailer.ts
│   ├── prisma.ts
│   ├── session.ts
│   ├── storage-quota.ts
│   ├── storage.ts
│   └── validators.ts
├── services
│   ├── auth.service.ts
│   ├── clipboard.service.ts
│   ├── contact.service.ts
│   ├── file.service.ts
│   └── folder.service.ts
├── types
│   └── drivelaeht.ts
├── instrumentation.ts
└── proxy.ts
```

---

## ⚙️ Variables de entorno (`.env`)

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
DATABASE_URL=""
STORAGE_ROOT="./storage"

SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER=""
SMTP_PASS=""
MAIL_FROM=""
SUPPORT_EMAIL=""
```

### 📋 Referencia de variables

| Variable | Descripción | Ejemplo / Valor por defecto |
| :--- | :--- | :--- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL utilizada por Prisma. | `postgresql://usuario:password@localhost:5432/drivelaeht` |
| `STORAGE_ROOT` | Ruta del directorio local donde se almacenan los archivos e imágenes subidos. | `./storage` |
| `SMTP_HOST` | Servidor SMTP para envío de correos (verificación, 2FA, recuperación). | `smtp.gmail.com` |
| `SMTP_PORT` | Puerto del servidor SMTP. | `465` |
| `SMTP_SECURE` | Indica si la conexión SMTP utiliza TLS/SSL (`"true"` o `"false"`). | `true` |
| `SMTP_USER` | Usuario o cuenta de autenticación SMTP. | `tu-correo@gmail.com` |
| `SMTP_PASS` | Contraseña o contraseña de aplicación SMTP. | `tu-clave-de-aplicacion` |
| `MAIL_FROM` | Remitente predeterminado en los correos enviados por el sistema. | `Drivelaeht <no-reply@tudominio.com>` |
| `SUPPORT_EMAIL` | Correo de contacto o soporte utilizado por la aplicación. | `soporte@tudominio.com` |

---

## 🚀 Instalación, sincronización de base de datos y ejecución

1. **Instalar dependencias:**

   ```bash
   npm install
   npm install -D @tailwindcss/postcss tailwindcss
   ```

2. **Configurar variables de entorno y red local (`next.config.ts`):**

   Crea el archivo `.env` en la raíz del proyecto y completa `DATABASE_URL` y las credenciales `SMTP_*`, `MAIL_FROM` y `SUPPORT_EMAIL`. Si vas a probar desde el móvil en tu red local, agrega tu IP o rango (`192.168.*.*`, `10.*.*.*` o `ALLOWED_DEV_ORIGINS`) en `allowedDevOrigins` dentro de `next.config.ts`.

3. **Sincronizar el esquema y generar el cliente de Prisma:**

   ```bash
   npx prisma db push
   npx prisma generate
   ```

4. **Iniciar el servidor de desarrollo (local o red móvil):**

   ```bash
   npx next dev -H 0.0.0.0 -p 3000
   ```

   En el equipo queda en `http://localhost:3000` y en el móvil (en la misma Wi-Fi) en `http://<IP-DE-TU-PC>:3000`.

5. **Compilación para producción:**

   ```bash
   npm run build
   npm run start
   ```

---

## 🛠️ Solución rápida de problemas comunes

- **Páginas sin estilos CSS o errores con `@custom-variant` / `@theme` en `src/app/globals.css`:** verifica que exista `postcss.config.mjs` exportando `@tailwindcss/postcss` y que `@tailwindcss/postcss` esté instalado. Si faltaba, detén el servidor (`Ctrl + C`), borra `.next` (`rm -rf .next`) y vuelve a arrancar.
- **Error `Cannot find module '@tailwindcss/postcss'` tras borrar `.next`:** instala `@tailwindcss/postcss` con `npm install -D @tailwindcss/postcss`, limpia `.next` con el servidor apagado y ejecuta de nuevo `npx next dev -H 0.0.0.0 -p 3000`.
- **El móvil no carga la app o bloquea peticiones de desarrollo:** revisa que el móvil y la PC estén en la misma red, que el puerto `3000` no esté bloqueado por el firewall y que la IP de la PC esté contemplada en `allowedDevOrigins`.