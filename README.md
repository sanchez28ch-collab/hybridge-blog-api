# Hybridge Blog API

Proyecto académico de backend correspondiente a las lecciones 3–8. API REST modular con Node.js 24, Express 5, Sequelize 6, PostgreSQL (Supabase), Passport Local/JWT, bcrypt y despliegue en Render.

## 1. Requisitos

- Node.js 24 LTS, npm, Git, cuenta GitHub, Supabase y Render.
- Nueva base de datos de práctica (NO ejecutar la migración inicial si ya hay tablas de otro proyecto; en ese caso comparar esquema y migraciones).
- Postman opcional; se incluye colección.
- No compartir contraseñas ni tokens ni incluirlos en GitHub.

## 2. Arranque local desde PowerShell

Extrae el ZIP, abre la carpeta hybridge-blog-api y ejecuta:

```powershell
node --version
npm --version
git --version
npm ci
npm run check
npm test
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
notepad .env
```

En Supabase crea un proyecto de práctica. En **Connect**, copia el URI PostgreSQL del **Session pooler** (IPv4, puerto 5432), sustituye el marcador de contraseña por tu contraseña codificada como componente URL. La lección usa Transaction pooler; session pooler es una alternativa apropiada para el servidor Express persistente. No uses la URL de API ni anon key. Si el URI contiene parámetros sslmode/sslrootcert/sslcert/sslkey, retíralos: la configuración aplica TLS con verificación de certificado. Para certificados no reconocidos descarga la CA de Supabase y configura DB_SSL_CA con el PEM en una sola línea, separada por `\n`. Nunca desactives verificación TLS para una conexión remota.

En .env configura:
```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=URI_REAL_DE_SUPABASE
DB_SSL=true
JWT_SECRET=VALOR_ALEATORIO_GENERADO
SIGNUP_ENABLED=true
TRUST_PROXY=false
```

Entonces:
```powershell
npm run db:migrate
npm run db:status
npm run dev
```

En otra terminal:
```powershell
npm run test:smoke -- http://localhost:3000
```

## 3. Contrato REST

Lecturas públicas; escrituras requieren Authorization: Bearer JWT (todos los usuarios autenticados tienen permiso de edición, según el alcance del curso; no es un sistema multi-tenant).

| Método | Ruta | Éxito |
|---|---|---|
| GET | / | 200 |
| GET | /health | 200 o 503 |
| POST | /api/signup | 201 |
| POST | /api/login | 200 |
| GET | /api/profile | 200 |
| GET | /api/authors, /api/posts | 200 |
| GET | /api/authors/:id, /api/posts/:id | 200 |
| POST | /api/authors, /api/posts | 201 |
| PATCH | /api/authors/:id, /api/posts/:id | 200 |
| DELETE | /api/authors/:id, /api/posts/:id | 204 |
| DELETE | /api/posts (JSON: {"id":1}) | 204 |

Otros códigos: 400 datos inválidos, 401 autenticación faltante/inválida, 403 registro cerrado, 404 recurso ausente, 409 correo duplicado o autor con posts activos, 413 cuerpo excesivo, 429 demasiados intentos, 500 error interno. Listados paginados (?page=1&limit=20, límite 100). Los modelos usan borrado lógico. Borra las publicaciones antes que su autor.

Ejemplo: importa la colección Postman y configura baseUrl, email y password de práctica. Ejecuta signup → login (guarda JWT automáticamente) → create author → create post → lecturas/actualizaciones → delete post → delete author. No compartas el entorno de Postman con secretos.

## 4. GitHub

Crea un repositorio vacío llamado hybridge-blog-api (privado si prefieres). No lo inicialices con README.

```powershell
git init
git add .
git status
git diff --cached --stat
git check-ignore .env
git commit -m "feat: API REST Hybridge Blog con autenticacion y migraciones"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/hybridge-blog-api.git
git push -u origin main
```

Verifica que .env y node_modules no aparecen. Espera a que Actions muestre las pruebas aprobadas; el workflow ejecuta migración y pruebas contra PostgreSQL 16 desechable. Si tienes un repo con commits existentes, no vuelvas a inicializar: integra el código en una rama y conserva tu historial.

## 5. Desplegar en Render

1. Abre https://render.com/ y entra con GitHub.
2. New > Web Service. Selecciona el repo hybridge-blog-api.
3. Runtime Node, rama main, nombre único, root directory vacío (package.json en raíz).
4. Build Command: `npm ci`. Start Command: `npm run db:migrate && npm start`.
5. Selecciona Free para la actividad si está disponible. En una instancia única se aplican las migraciones versionadas antes de arrancar. Para servicios pagados con múltiples réplicas, separa migraciones en Pre-Deploy Command y usa npm start.
6. Variables: NODE_ENV=production, DATABASE_URL (URI de Supabase), JWT_SECRET (nuevo valor aleatorio), DB_SSL=true, TRUST_PROXY=true, SIGNUP_ENABLED=true. DB_SSL_CA si es necesario. PORT lo administra Render.
7. Configura Health Check Path: /health. Deploy.
8. Al quedar Live, copia la URL real *.onrender.com. Cambia Postman baseUrl y repite las pruebas. Desde terminal: npm run test:smoke -- https://TU-URL-REAL.onrender.com
9. Tras crear tu usuario de prueba, puedes cerrar el registro público con SIGNUP_ENABLED=false y permitir al profesor evaluar GET públicos. Si requiere registro, habilítalo temporalmente. No publiques JWT ni contraseña.
10. No envíes al foro hasta verificar la URL y GET /health desde una red externa. Puede haber arranque en frío en Free. Es un despliegue académico, no se promete disponibilidad comercial.

## 6. Calidad y límites

- Arquitectura por capas: routes -> controllers -> services -> repositories -> models.
- TLS con verificación; JWT HS256 de una hora con issuer/audience; bcrypt cost 12; validación; límite de intentos de autenticación, Helmet y logs sin cuerpo/secretos. RLS en las tablas de Supabase sin políticas públicas (el usuario PostgreSQL propietario accede por el backend).
- Índice de FK; migración transaccional y reversible. No se usa sequelize.sync.
- La autenticación es stateless pero todos los usuarios registrados pueden escribir; para un servicio comercial hacen falta roles, revocación/rotación de credenciales, rate limit distribuido, auditoría, respaldos y revisión de dependencias.
- Pruebas HTTP locales usan un doble de repositorio; no sustituyen pruebas PostgreSQL. En CI se habilita RUN_DB_TESTS=true con base de pruebas aislada; jamás habilitar esta variable sobre una BD real/producción.
- Auditoría del paquete realizada durante preparación: advisories moderados en Sequelize/CLI y transitivas; no se aplicó npm audit fix --force porque exige cambios incompatibles. Ejecutar npm audit antes de publicar; seguir avisos de mantenimiento.
- No hay credenciales ni URL real incluidas; requieren tus cuentas. Esta plantilla todavía no ha sido desplegada en Render.
- Documentación oficial: https://render.com/docs/deploy-node-express-app ; https://render.com/docs/deploys ; https://supabase.com/docs/guides/database/connecting-to-postgres .

## 7. Evidencia de entrega

URL pública REAL: https://[nombre-asignado].onrender.com
Evidencia recomendada: captura Render Live, GET /health (200), GET /api/posts (200), POST sin JWT (401), Actions exitoso.

Texto sugerido para el foro (tras verificar):
"Comparto mi API REST Hybridge Blog desplegada en Render: [URL real]. Implementa CRUD de autores y publicaciones con PostgreSQL/Supabase y Sequelize, autenticación Passport/JWT y arquitectura por capas. Ruta de verificación: [URL real]/health."
