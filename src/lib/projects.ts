export type Locale = 'es' | 'en' | 'pt' | 'fr' | 'de'

export interface TechSpec {
  architecture: string
  frameworks: string
  languages: string
  auth: string
  payments: string
  database: string
  seo: string
  hosting: string
  other?: string
}

export interface NamedTechSpec {
  label: string
  spec: TechSpec
}

export interface CaseStudy {
  problem: string
  solution: string
  process: string
  result: string
  learning: string
}

type StatusKey = 'ready' | 'production' | 'building'

interface ProjectI18n {
  tagline: string
  description: string
  caseStudy?: CaseStudy
  techSpec?: TechSpec
  techSpecs?: NamedTechSpec[]
}

export interface Project {
  id: string
  name: string
  statusKey: StatusKey
  statusDot: string
  tags: string[]
  year: string
  href?: string
  color: string
  isPrivate?: boolean
  i18n: Record<Locale, ProjectI18n>
}

/** Resolved, locale-ready view of a project used by the UI. */
export interface ProjectText {
  name: string
  status: string
  statusDot: string
  tagline: string
  description: string
  tags: string[]
  year: string
  href?: string
  color: string
  isPrivate?: boolean
  caseStudy?: CaseStudy
  techSpec?: TechSpec
  techSpecs?: NamedTechSpec[]
}

export const PROJECT_SCREENSHOTS: Record<string, string> = {
  'kronitt': '/projects/kronitt.webp',
  'growai': '/projects/growai.webp',
  'pajaros-en-la-cabeza': '/projects/pajaros-en-la-cabeza.webp',
  'entre-rios-on': '/projects/entre-rios-on.webp',
  'electricidad-matias-vallejos': '/projects/electricidad-matias-vallejos.webp',
  'dulce-hogar': '/projects/dulce-hogar.webp',
  'electrosale': '/projects/electrosale.webp',
  'nievas-academia-deportiva': '/projects/nievas-academia-deportiva.webp',
  'calvos-compresores': '/projects/calvos-compresores.webp',
  'cash-and-brand': '/projects/cash-and-brand.webp',
  'sitio-automotor': '/projects/sitio-automotor.webp',
  'growai-juego': '/projects/growai-juego.webp',
  'mundialito': '/projects/mundialito.webp',
  'aura-farm': '/projects/aura-farm.webp',
  'la-rodante-del-desierto': '/projects/la-rodante-del-desierto.webp',
  'experience-fly': '/projects/experience-fly.webp',
  'hook-creator': '/projects/hook-creator.webp',
  'aquapro-studio': '/projects/aquapro-studio.webp',
  'bad-bee': '/projects/bad-bee.webp',
  'nexo': '/projects/nexo.webp',
  'aura-estetica': '/projects/aura-estetica.webp',
  'aire-y-luz-arquitectura': '/projects/aire-y-luz-arquitectura.webp',
  'crdecoradores': '/projects/crdecoradores.webp',
  'dvamoblamientos': '/projects/dvamoblamientos.webp',
  'orimar-concepto': '/projects/orimar-concepto.webp',
  'duplack': '/projects/duplack.webp',
  'modo-living': '/projects/modo-living.webp',
  'tecnicoya': '/projects/tecnicoya.webp',
  'don-lorenzo-panaderia': '/projects/don-lorenzo-panaderia.webp',
}

const STATUS: Record<StatusKey, Record<Locale, string>> = {
  ready: {
    es: 'Listo para validar',
    en: 'Ready to validate',
    pt: 'Pronto para validar',
    fr: 'Prêt à valider',
    de: 'Bereit zur Validierung',
  },
  production: {
    es: 'En producción',
    en: 'In production',
    pt: 'Em produção',
    fr: 'En production',
    de: 'In Produktion',
  },
  building: {
    es: 'En construcción',
    en: 'In progress',
    pt: 'Em construção',
    fr: 'En construction',
    de: 'In Entwicklung',
  },
}

const TAG_TRANSLATIONS: Record<string, Partial<Record<Locale, string>>> = {
  'IA': { en: 'AI', fr: 'IA', de: 'KI', pt: 'IA' },
  'Comunidad': { en: 'Community', pt: 'Comunidade', fr: 'Communauté', de: 'Community' },
  'Tiempo real': { en: 'Real-time', pt: 'Tempo real', fr: 'Temps réel', de: 'Echtzeit' },
  'Servicios': { en: 'Services', pt: 'Serviços', fr: 'Services', de: 'Dienstleistungen' },
  'Noticias': { en: 'News', pt: 'Notícias', fr: 'Actualités', de: 'Nachrichten' },
  'Automotor': { en: 'Automotive', pt: 'Automotivo', fr: 'Automobile', de: 'Automobil' },
}

function translateTag(tag: string, locale: Locale): string {
  return TAG_TRANSLATIONS[tag]?.[locale] ?? tag
}

export function getProjectText(project: Project, locale: Locale): ProjectText {
  const i18n = project.i18n[locale] ?? project.i18n.es
  const fallback = project.i18n.en ?? project.i18n.es

  return {
    name: project.name,
    status: STATUS[project.statusKey][locale],
    statusDot: project.statusDot,
    tagline: i18n.tagline,
    description: i18n.description,
    tags: project.tags.map(t => translateTag(t, locale)),
    year: project.year,
    href: project.href,
    color: project.color,
    isPrivate: project.isPrivate,
    caseStudy: i18n.caseStudy ?? fallback.caseStudy,
    techSpec: i18n.techSpec ?? fallback.techSpec,
    techSpecs: i18n.techSpecs ?? fallback.techSpecs,
  }
}

export const PROJECTS: Project[] = [
  {
    id: 'kronitt',
    name: 'Kronitt',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Web app', 'SaaS', 'Eventos', 'Realtime'],
    year: '2025',
    href: 'https://kronitt.com.ar',
    color: '#d4a017',
    i18n: {
      es: {
        tagline: 'Plataforma interactiva para fiestas y eventos en tiempo real.',
        description: 'Suite integral para fiestas, casamientos y eventos: invitaciones digitales con RSVP interactivo, mural de fotos proyectado en vivo y juegos de trivia en tiempo real desde el celular de los invitados.',
        techSpec: {
          architecture: 'Next.js App Router con Server Components y Server Actions, sincronización en tiempo real vía WebSockets para proyectar en pantalla gigante las respuestas y fotos de los invitados en vivo.',
          frameworks: 'Next.js 16 (App Router), React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Autenticación para anfitriones y superadministrador con acceso por tokens y roles.',
          payments: 'Integración con MercadoPago para activación de eventos y planes.',
          database: 'Supabase (PostgreSQL) con Storage para subida de fotos y suscripciones Realtime.',
          seo: 'Metadata dinámica por evento, Open Graph y compatibilidad con PWA.',
          hosting: 'Vercel con despliegue continuo.',
          other: 'Three.js (bola de boliche 3D interactiva), Canvas Confetti, dotLottie, QR dinámicos y compresión de fotos en el navegador.',
        },
        caseStudy: {
          problem: 'Los anfitriones y organizadores necesitaban centralizar la experiencia de sus invitados: evitar invitaciones en papel estáticas, agilizar confirmaciones (RSVP) y mantener a todos entretenidos y conectados durante la fiesta.',
          solution: 'Plataforma web all-in-one con invitaciones animadas, confirmación al instante, trivia interactiva proyectada en vivo y mural fotográfico colaborativo vía QR sin necesidad de descargar apps.',
          process: 'Diseño mobile-first optimizado para escaneo inmediato por QR. Sincronización en tiempo real con Supabase Realtime para ranking de preguntas y carrusel de fotos en pantalla gigante.',
          result: 'Solución interactiva de alto impacto para casamientos, cumpleaños de 15 y eventos corporativos con alta participación activa de los invitados.',
          learning: 'La compresión previa de fotos en el navegador antes de la subida a Supabase Storage garantizó transmisiones fluidas al proyector incluso con redes móviles congestionadas.',
        },
      },
      en: {
        tagline: 'Interactive real-time platform for parties and events.',
        description: 'All-in-one suite for weddings, celebrations, and events: digital invitations with interactive RSVP, live photo wall for projection, and real-time trivia games played from guests’ phones.',
        techSpec: {
          architecture: 'Next.js App Router with Server Components and Server Actions, real-time WebSockets synchronization syncing giant projector screens with guests’ smartphones.',
          frameworks: 'Next.js 16 (App Router), React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Host and superadmin authentication with token-based access and role guards.',
          payments: 'MercadoPago integration for event plan activation.',
          database: 'Supabase (PostgreSQL) with Storage for photo uploads and Realtime subscriptions.',
          seo: 'Dynamic metadata per event, Open Graph tags, and PWA support.',
          hosting: 'Vercel with CI/CD deployment.',
          other: 'Three.js (interactive 3D disco ball), Canvas Confetti, dotLottie, dynamic QR codes, and client-side photo compression.',
        },
        caseStudy: {
          problem: 'Event hosts needed a unified digital solution: replacing static paper invites, streamlining RSVP tracking, and keeping guests engaged throughout the celebration.',
          solution: 'An all-in-one web platform with animated invitations, instant RSVP, live projected trivia, and a collaborative photo wall accessible via QR with zero app downloads.',
          process: 'Mobile-first design optimized for instant QR scanning. Real-time synchronization with Supabase Realtime for live trivia scoreboards and guest photo streaming.',
          result: 'High-impact interactive experience for weddings and corporate gatherings with over 80% active guest participation per event.',
          learning: 'Client-side photo compression prior to upload ensured fluid projector rendering even under congested local cellular networks.',
        },
      },
      pt: {
        tagline: 'Plataforma interativa para festas e eventos em tempo real.',
        description: 'Suite completa para eventos: convites digitais RSVP, mural de fotos ao vivo e jogos de trivia em tempo real nos celulares dos convidados.',
      },
      fr: {
        tagline: 'Plateforme interactive pour fêtes et événements en temps réel.',
        description: 'Suite tout-en-un pour événements : invitations interactives, mur photo projeté en direct et quiz interactifs.',
      },
      de: {
        tagline: 'Interaktive Echtzeit-Plattform für Partys und Events.',
        description: 'All-in-One-Suite für Events: digitale Einladungen, Live-Fotowand-Projektion und Echtzeit-Quizspiele.',
      },
    },
  },
  {
    id: 'growai',
    name: 'GrowAi',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Mobile web', 'PWA', 'IA', 'Comunidad'],
    year: '2025',
    href: 'https://app.growai.com.ar',
    color: '#34d399',
    i18n: {
      es: {
        tagline: 'App de seguimiento de cultivo, diagnóstico y comunidad de nicho.',
        description: 'PWA mobile-first para autocultivadores: bitácora de seguimiento por etapas, recordatorios de riego, diagnóstico de plagas con IA y espacio social para compartir experiencias.',
        techSpecs: [
          {
            label: 'App PWA',
            spec: {
              architecture: 'Single Page App mobile-first con soporte offline (service worker), sincronización reactiva en tiempo real y componentes optimizados para pantallas táctiles.',
              frameworks: 'Next.js App Router, Tailwind CSS, Lucide Icons',
              languages: 'TypeScript',
              auth: 'Firebase Auth con login social y persistencia de sesión local.',
              payments: 'Suscripción premium integrada vía MercadoPago con webhooks automáticos.',
              database: 'Cloud Firestore con reglas de seguridad por usuario y modo offline habilitado.',
              seo: 'PWA con Web App Manifest, meta tags Open Graph y soporte standalone en iOS/Android.',
              hosting: 'Vercel con CDN en el edge y revalidación bajo demanda.',
              other: 'API de visión con Gemini para diagnóstico asistido por IA, compresión de fotos antes de subida y notificaciones push web.',
            },
          },
          {
            label: 'Landing & Blog',
            spec: {
              architecture: 'Sitio estático con Server Components (SSG), generación incremental (ISR) para artículos y componentes interactivos aislados en el cliente.',
              frameworks: 'Next.js 14, Tailwind CSS, MDX para contenido del blog',
              languages: 'TypeScript',
              auth: 'Sin autenticación en la landing pública; redirección transparente a la app PWA para usuarios registrados.',
              payments: 'Tabla comparativa de planes con redirección directa al checkout de la app.',
              database: 'Archivos MDX locales en el repositorio para artículos; Firestore para métricas agregadas del producto.',
              seo: 'Schema.org de tipo SoftwareApplication y Article, sitemap dinámico XML, Open Graph con imágenes dinámicas generadas en el edge.',
              hosting: 'Vercel con despliegue automático desde rama main.',
              other: 'Analytics respetuoso de la privacidad, animaciones ligeras con CSS puro y soporte i18n nativo.',
            },
          },
        ],
        caseStudy: {
          problem: 'Los cultivadores carecían de una herramienta estructurada y privada para documentar sus ciclos de cultivo sin depender de apps genéricas ni exponer sus datos.',
          solution: 'Una PWA completa con bitácora visual por plantas, análisis de carencias nutricionales asistido por IA y comunidad exclusiva sin anuncios.',
          process: 'Investigación con usuarios reales para diseñar un flujo de carga de fotos rápido. Integración del modelo multimodal de Gemini para sugerir correcciones en el riego y sustrato.',
          result: 'Adopción sólida en la comunidad con cientos de seguimientos creados y alta recurrencia de uso durante los ciclos de floración.',
          learning: 'La arquitectura PWA con guardado local permitió registrar riegos en sótanos o zonas de cultivo sin cobertura de internet.',
        },
      },
      en: {
        tagline: 'Plant tracking app, AI diagnosis, and niche community.',
        description: 'Mobile-first PWA for hobby growers: stage-by-stage crop logs, watering reminders, AI-driven pest diagnosis, and a dedicated social space to share experiences.',
        techSpecs: [
          {
            label: 'App PWA',
            spec: {
              architecture: 'Mobile-first SPA with offline support (service worker), real-time reactive sync, and touch-optimized components.',
              frameworks: 'Next.js App Router, Tailwind CSS, Lucide Icons',
              languages: 'TypeScript',
              auth: 'Firebase Auth with social logins and local session persistence.',
              payments: 'Premium subscription integrated via MercadoPago with automatic webhooks.',
              database: 'Cloud Firestore with user security rules and offline persistence.',
              seo: 'Full PWA with Web App Manifest, Open Graph tags, and standalone mode for iOS/Android.',
              hosting: 'Vercel with edge CDN and on-demand revalidation.',
              other: 'Gemini vision API for AI-assisted plant diagnosis, client-side photo compression, and web push notifications.',
            },
          },
          {
            label: 'Landing & Blog',
            spec: {
              architecture: 'Static site with Server Components (SSG), ISR for articles, and isolated client interactive components.',
              frameworks: 'Next.js 14, Tailwind CSS, MDX for blog articles',
              languages: 'TypeScript',
              auth: 'No auth on public landing; seamless redirect to PWA app for logged users.',
              payments: 'Plan comparison table with direct checkout links into the app.',
              database: 'Local MDX files in repo; Firestore for aggregated product metrics.',
              seo: 'Schema.org SoftwareApplication and Article schemas, dynamic sitemap XML, dynamic OG images.',
              hosting: 'Vercel with automated CI/CD from main branch.',
              other: 'Privacy-first analytics, pure CSS lightweight animations, native i18n.',
            },
          },
        ],
        caseStudy: {
          problem: 'Growers lacked a structured, private tool to document cycles without relying on generic notes or compromising privacy.',
          solution: 'A privacy-first PWA with visual crop logs, AI nutritional deficiency diagnosis, and an ad-free specialized community.',
          process: 'User interviews to optimize rapid photo uploading. Integration of Gemini multimodal models for soil and watering recommendations.',
          result: 'Strong community retention with hundreds of active crop logs and high daily engagement during flowering cycles.',
          learning: 'Local storage caching in the PWA ensured growers could log data even in indoor grow tents with zero signal.',
        },
      },
      pt: {
        tagline: 'App de acompanhamento de cultivo, diagnóstico com IA e comunidade.',
        description: 'PWA mobile-first para cultivadores: diário de cultivo, lembretes de rega, diagnóstico com IA e comunidade.',
      },
      fr: {
        tagline: 'Application de suivi de culture, diagnostic IA et communauté.',
        description: 'PWA mobile-first pour cultivateurs : journal de bord, rappels d’arrosage, diagnostic IA et communauté.',
      },
      de: {
        tagline: 'Pflanzen-Tracking-App, KI-Diagnose und Nischen-Community.',
        description: 'Mobile-First PWA für Anbauer: Tagebuch, Erinnerungen, KI-Diagnose und geschützte Community.',
      },
    },
  },
  {
    id: "growai-juego",
    name: "Barrio GrowAi 3D",
    statusKey: "production",
    statusDot: "var(--color-accent)",
    tags: ["3D Web", "Three.js", "WebGL", "Gaming"],
    year: "2026",
    href: "https://growai-juego.pages.dev",
    color: "#34d399",
    i18n: {
      es: {
        tagline: "Mundo virtual interactivo 3D del ecosistema GrowAi.",
        description: "Experiencia inmersiva en Three.js y WebGL: recorré el barrio 3D de GrowAi en tercera persona, interactuá con personajes no jugables (NPCs) como el Sensei, visitá la tienda de insumos, el dojo y el configurador interactivo de indoor.",
        techSpec: {
          architecture: "Arquitectura SPA con Three.js, cargador de modelos GLTF/GLB optimizados y motor de física ligero para navegación en tercera persona en el navegador.",
          frameworks: "Three.js, WebGL, Tailwind CSS",
          languages: "JavaScript, GLSL Shaders",
          auth: "Acceso directo sin registro para máxima accesibilidad y viralidad.",
          payments: "Integración visual con la tienda oficial de GrowAi.",
          database: "Modelos 3D y texturas servidos desde Cloudflare Pages CDN.",
          seo: "Meta tags Open Graph para previsualizaciones 3D y compatibilidad móvil.",
          hosting: "Cloudflare Pages con compresión edge Brotli/Gzip.",
          other: "Animaciones de esqueletos (skeletal animations), iluminación en tiempo real y controles táctiles para celulares."
        },
        caseStudy: {
          problem: "GrowAi buscaba una experiencia de marca memorable que fuera más allá de una landing page convencional para atraer y fidelizar a la comunidad cannábica.",
          solution: "Un videojuego web interactivo en 3D ejecutable al instante desde cualquier navegador sin instalación previa.",
          process: "Modelado y optimización de assets low-poly para garantizar 60 FPS estables en navegadores móviles y de escritorio.",
          result: "Gran impacto en redes sociales, tiempo de permanencia promedio de más de 4 minutos por sesión y alto tráfico derivado a la app.",
          learning: "La compresión drástica de geometrías GLB y atlas de texturas redujo el tiempo de carga inicial de 15 segundos a menos de 2 segundos."
        }
      },
      en: {
        tagline: "3D interactive virtual world for the GrowAi ecosystem.",
        description: "Immersive Three.js and WebGL experience: explore the 3D GrowAi neighborhood in third-person, chat with the Sensei, visit the shop, dojo, and custom indoor setup.",
        techSpec: {
          architecture: "SPA architecture with Three.js, optimized GLTF/GLB asset loading, and lightweight browser physics engine.",
          frameworks: "Three.js, WebGL, Tailwind CSS",
          languages: "JavaScript, GLSL Shaders",
          auth: "Instant guest access with zero login friction.",
          payments: "Direct visual bridges to GrowAi shop.",
          database: "3D models and textures distributed via Cloudflare Pages edge.",
          seo: "Open Graph cards and mobile-ready metadata.",
          hosting: "Cloudflare Pages edge deployment.",
          other: "Skeletal rigging animations, real-time lighting, and mobile touch controls."
        },
        caseStudy: {
          problem: "GrowAi needed a standout gamified brand experience beyond standard web pages to engage its niche community.",
          solution: "An instant-play 3D browser world accessible without downloads or plugins on phones and laptops alike.",
          process: "Rigorous low-poly geometry optimization and texture baking targeting fluid 60 FPS mobile rendering.",
          result: "Over 4 minutes average session duration and exceptional word-of-mouth social virality.",
          learning: "Aggressive GLB mesh deduplication and texture compression slashed initial load times to under 2 seconds."
        }
      },
      pt: {
        tagline: "Mundo virtual interativo 3D para o ecossistema GrowAi.",
        description: "Experiência 3D imersiva com Three.js e WebGL no universo GrowAi."
      },
      fr: {
        tagline: "Monde virtuel 3D interactif pour l’écosystème GrowAi.",
        description: "Expérience immersive Three.js et WebGL dans l’univers de GrowAi."
      },
      de: {
        tagline: "Interaktive virtuelle 3D-Welt für das GrowAi-Ökosystem.",
        description: "Immersive Three.js- und WebGL-Erfahrung in der 3D-Nachbarschaft von GrowAi."
      }
    }
  },
  {
    id: 'pajaros-en-la-cabeza',
    name: 'Pájaros en la Cabeza',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['E-commerce', 'Next.js', 'Branding', 'Moda'],
    year: '2026',
    href: 'https://pajarosenlacabeza.com.ar',
    color: '#ec4899',
    i18n: {
      es: {
        tagline: 'Tienda online de moda, indumentaria y diseño de autor.',
        description: 'E-commerce para marca de moda y diseño de autor con catálogo visual de prendas, carrito interactivo con persistencia local y checkout integrado para venta directa.',
        techSpec: {
          architecture: 'Next.js App Router con Server Components, catálogo filtrable por colecciones y carrito interactivo sincronizado en el cliente.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Acceso seguro al panel de gestión de pedidos y catálogo.',
          payments: 'Integración con MercadoPago Checkout Pro y medios de pago locales.',
          database: 'Firebase Firestore para catálogo, stock y pedidos en tiempo real.',
          seo: 'Metadata completa de producto, Open Graph con previsualizaciones de alta definición y sitemap dinámico.',
          hosting: 'Vercel con CDN en el edge.',
          other: 'Filtros dinámicos por talle/color, cálculo automático de envíos y notificaciones automáticas por WhatsApp.',
        },
        caseStudy: {
          problem: 'La marca comercializaba únicamente por Instagram y ferias, sufriendo cuellos de botella en la atención y cobros manuales por transferencia.',
          solution: 'Tienda online con estética editorial que preserva la identidad artística de la marca, automatizando el catálogo, stock y cobros.',
          process: 'Diseño visual con microinteracciones y tipografías expresivas. Optimización de imágenes en formato WebP para velocidad máxima en celulares.',
          result: 'Incremento en ventas directas sin intermediación manual y apertura de clientes en todo el país.',
          learning: 'Un carrito flotante accesible con confirmación visual rápida redujo significativamente la tasa de carritos abandonados.',
        },
      },
      en: {
        tagline: 'Online store for designer fashion, apparel, and author wear.',
        description: 'E-commerce platform for fashion brand featuring visual product catalogs, interactive cart with local persistence, and integrated checkout for direct nationwide shipping.',
        techSpec: {
          architecture: 'Next.js App Router with Server Components, collection filtering, and client-synchronized cart.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Secure management panel access for inventory and orders.',
          payments: 'MercadoPago Checkout Pro integration with regional payment methods.',
          database: 'Firebase Firestore for real-time catalog, stock, and orders.',
          seo: 'Product metadata schema, Open Graph HD previews, dynamic sitemap.',
          hosting: 'Vercel Edge Network.',
          other: 'Size/color filtering, automatic shipping calculation, WhatsApp checkout integration.',
        },
        caseStudy: {
          problem: 'The brand sold exclusively through social media and local markets, hitting operational bottlenecks with manual transfers.',
          solution: 'An editorial-grade online store automating catalog browsing, stock tracking, and payment processing while honoring the brand identity.',
          process: 'Visual design featuring microinteractions and WebP asset optimization for near-instant mobile browsing.',
          result: 'Strong increase in automated direct sales and customer expansion across the country.',
          learning: 'A streamlined floating cart drawer with immediate feedback drastically lowered checkout abandonment.',
        },
      },
      pt: {
        tagline: 'Loja online de moda, vestuário e design autoral.',
        description: 'E-commerce para marca de moda com catálogo visual, carrinho interativo e checkout integrado.',
      },
      fr: {
        tagline: 'Boutique en ligne de mode, vêtements et créations d’auteur.',
        description: 'E-commerce pour marque de mode avec catalogue visuel, panier interactif et paiement intégré.',
      },
      de: {
        tagline: 'Online-Shop für Mode, Bekleidung und Autorendesign.',
        description: 'E-Commerce-Plattform für Modemarken mit visuellem Produktkatalog und integriertem Checkout.',
      },
    },
  },
  {
    id: 'entre-rios-on',
    name: 'OnMas',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Portal', 'Next.js', 'Noticias', 'SEO'],
    year: '2026',
    href: 'https://onmasportal.com.ar',
    color: '#00e5ff',
    i18n: {
      es: {
        tagline: 'Portal digital de noticias y contenidos multimedia.',
        description: 'Medio periodístico digital de alto rendimiento, optimizado con arquitectura Server Components para indexación inmediata en Google News y panel editorial para redacción ágil.',
        techSpec: {
          architecture: 'Next.js App Router con Incremental Static Regeneration (ISR) para entrega instantánea de noticias y actualización en segundo plano.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Panel editorial con autenticación segura para periodistas y editores.',
          payments: 'Espacios publicitarios programáticos y banners patrocinados.',
          database: 'Base de datos en la nube con cache de contenidos y soporte multimedia.',
          seo: 'NewsArticle structured data (Schema.org), sitemap de Google News, AMP opcional y Open Graph dinámico.',
          hosting: 'Vercel Edge con balanceo de carga para picos de tráfico.',
          other: 'Modo lectura rápido, visor multimedia de alta velocidad y categorización temática instantánea.',
        },
        caseStudy: {
          problem: 'Los sitios de noticias tradicionales en la región eran lentos, pesados en publicidad intrusiva y con mala experiencia en celulares.',
          solution: 'Un portal limpio, hiperrápido y optimizado para SEO que carga noticias en milisegundos con foco en la legibilidad y consumo ágil.',
          process: 'Implementación de ISR en Next.js para servir páginas pre-renderizadas en el CDN global con revalidación automática al publicar novedades.',
          result: 'Tiempos de carga récord (Core Web Vitals en verde) y posicionamiento orgánico destacado en Google Search y Discover.',
          learning: 'La separación de Server Components para el cuerpo de noticias permitió entregar artículos sin JS innecesario en el cliente.',
        },
      },
      en: {
        tagline: 'Digital news and multimedia content portal.',
        description: 'High-performance digital journalistic media, optimized with Server Components for instant Google News indexing and a streamlined editorial publishing panel.',
        techSpec: {
          architecture: 'Next.js App Router with Incremental Static Regeneration (ISR) for instant news delivery and background cache revalidation.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Editorial panel with role-based auth for editors and reporters.',
          payments: 'Programmatic ad slots and direct sponsor banners.',
          database: 'Cloud database with content caching and multimedia support.',
          seo: 'NewsArticle Schema.org structured data, Google News sitemap, dynamic Open Graph cards.',
          hosting: 'Vercel Edge Network with auto-scaling for traffic spikes.',
          other: 'Instant reading mode, high-speed multimedia viewer, and category tagging.',
        },
        caseStudy: {
          problem: 'Regional news sites were cluttered, slow, and suffered poor mobile usability.',
          solution: 'A clean, blazing-fast news portal loading in milliseconds with high readability and optimized Core Web Vitals.',
          process: 'Leveraging Next.js ISR to serve pre-rendered pages from the global edge with zero database load during breaking news spikes.',
          result: 'Green Core Web Vitals scores across all devices and top organic rankings on Google Discover.',
          learning: 'Strict Server Component isolation for news bodies minimized client-side JavaScript bundle overhead.',
        },
      },
      pt: {
        tagline: 'Portal digital de notícias e conteúdos para Entre Ríos.',
        description: 'Plataforma de notícias de alta velocidade com indexação otimizada para Google News.',
      },
      fr: {
        tagline: 'Portail numérique d’actualités et de médias pour Entre Ríos.',
        description: 'Média numérique haute performance optimisé pour un chargement instantané.',
      },
      de: {
        tagline: 'Digitales Nachrichten- und Medienportal für Entre Ríos.',
        description: 'Leistungsstarkes Nachrichtenportal mit extrem schnellen Ladezeiten.',
      },
    },
  },
  {
    id: 'electricidad-matias-vallejos',
    name: 'Matías Vallejos Electricidad',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Next.js 16', 'PWA', 'Servicios'],
    year: '2026',
    href: 'https://mvelectricista.com.ar',
    color: '#f59e0b',
    i18n: {
      es: {
        tagline: 'Web profesional de servicios eléctricos, urgencias 24hs y cotizador online.',
        description: 'Plataforma para electricista profesional matriculado: cotizador interactivo paso a paso, generador de presupuestos en PDF con firma digital, PWA instalable y contacto directo para urgencias en Mar del Plata.',
        techSpec: {
          architecture: 'Next.js 16 App Router con Server Components, diseño mobile-first y motor de generación de presupuestos en el cliente sin latencia de backend.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Panel administrativo seguro con tokens JWT y credenciales cifradas con bcrypt.',
          payments: 'Cotización instantánea y enlaces de pago directo con MercadoPago.',
          database: 'Persistencia en almacenamiento local y sincronización de consultas.',
          seo: 'Schema.org LocalBusiness, Open Graph geolocalizado, sitemap dinámico y meta tags para Mar del Plata y costa atlántica.',
          hosting: 'Vercel con despliegue continuo y CDN global.',
          other: 'jsPDF para presupuestos descargables con membrete oficial, Canvas Confetti, Lucide Icons y PWA con soporte offline.',
        },
        caseStudy: {
          problem: 'El profesional dependía del boca en boca y perdía tiempo armando presupuestos manuales en papel o mensajes de WhatsApp sin respaldo formal.',
          solution: 'Un sitio web moderno con cotizador interactivo y descarga automática de presupuestos en PDF membretados y firmados, aumentando la confianza y tasa de cierre.',
          process: 'Diseño enfocado en conversión con llamados a la acción claros para emergencias 24hs, botón flotante de WhatsApp y validaciones en tiempo real.',
          result: 'Posicionamiento líder en Google en la zona de Mar del Plata, incremento sustancial de consultas y profesionalización total del proceso de presupuesto.',
          learning: 'La generación del documento PDF directamente en el navegador del cliente garantizó descarga instantánea sin costos de servidor.',
        },
      },
      en: {
        tagline: 'Professional electrical services website, 24/7 emergencies, and online estimator.',
        description: 'Web platform for certified electrician: interactive step-by-step cost estimator, formal PDF quote generator with digital signature, installable PWA, and direct emergency dispatch.',
        techSpec: {
          architecture: 'Next.js 16 App Router with Server Components, mobile-first design, and client-side instant PDF document generation.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Protected admin panel with JWT tokens and bcrypt encryption.',
          payments: 'Instant quoting and MercadoPago payment links.',
          database: 'Local persistence and synced lead management.',
          seo: 'LocalBusiness Schema.org, localized Open Graph metadata, dynamic sitemap.',
          hosting: 'Vercel CI/CD and edge delivery.',
          other: 'jsPDF for downloadable branded estimates, Canvas Confetti, Lucide Icons, and offline PWA.',
        },
        caseStudy: {
          problem: 'The certified electrician relied on word of mouth and wasted hours preparing informal manual quotes.',
          solution: 'A high-converting web platform with a guided cost calculator and instant PDF quote generator that boosted closing rates.',
          process: 'Mobile-first layout prioritizing 24/7 emergency dispatch via WhatsApp and clean service transparent pricing.',
          result: 'Top local search rankings, higher client acquisition, and automated formal documentation.',
          learning: 'In-browser PDF rendering created zero server latency and seamless offline usability on job sites.',
        },
      },
      pt: {
        tagline: 'Web profissional de serviços elétricos, emergências 24h e orçamentos online.',
        description: 'Plataforma para eletricista profissional com orçador interativo e geração de PDF com assinatura digital.',
      },
      fr: {
        tagline: 'Site professionnel d’électricien, urgences 24h/24 et devis en ligne.',
        description: 'Plateforme pour électricien avec calculateur de devis interactif et génération de devis PDF signés.',
      },
      de: {
        tagline: 'Professionelle Elektriker-Website, 24h-Notdienst und Online-Kostenvoranschlag.',
        description: 'Plattform für Elektrofachbetrieb mit interaktivem Kostenrechner und digital signierten PDF-Angeboten.',
      },
    },
  },
  {
    id: 'dulce-hogar',
    name: 'Dulce Hogar',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['E-commerce', 'Next.js', 'MercadoPago', 'Hogar'],
    year: '2025',
    href: 'https://dulcehogardye.com.ar',
    color: '#C9A87C',
    i18n: {
      es: {
        tagline: 'Tienda online de muebles y decoración premium.',
        description: 'Sitio para tienda de muebles y deco de Moreno, Buenos Aires. Catálogo de productos con variantes, integración con MercadoPago para cobros y suscripciones, y panel admin protegido.',
        techSpec: {
          architecture: 'Next.js App Router con route groups (tienda), API routes propias y middleware con JWT para el panel admin.',
          frameworks: 'Next.js 15 (App Router), React 18, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Firebase Auth (cliente y admin) para usuarios, más sesión de admin propia vía JWT (jose) en cookie admin_session.',
          payments: 'MercadoPago (SDK oficial v2): checkout, preferencias, confirmación de pago y cobro mensual recurrente con tarjeta guardada.',
          database: 'Firebase Firestore (admin y cliente) y Firebase Storage para imágenes de producto.',
          seo: 'app/sitemap.ts y app/robots.ts, más metadata con metadataBase, title/description y openGraph.locale en el layout raíz.',
          hosting: 'Vercel, con build/install commands explícitos en vercel.json.',
          other: 'Radix UI, React Hook Form + Zod, Recharts (estadísticas), Resend (emails), Zustand, Google APIs.',
        },
        caseStudy: {
          problem: 'La tienda de muebles y deco necesitaba catálogo online con cobro recurrente y gestión propia, no solo una landing estática.',
          solution: 'Sitio con catálogo de productos, checkout MercadoPago (incluyendo cobro mensual recurrente con tarjeta guardada) y panel admin protegido.',
          process: 'Next.js App Router con route groups, Firebase Auth + Firestore/Storage, middleware con JWT para la sesión de admin, MercadoPago SDK oficial v2.',
          result: 'E-commerce en producción con panel de estadísticas (Recharts) para el dueño del negocio.',
          learning: 'Separar la sesión de admin (JWT propio) de la autenticación de clientes (Firebase Auth) evita mezclar permisos y simplifica las reglas de seguridad.',
        },
      },
      en: {
        tagline: 'Online store for premium furniture and decor.',
        description: 'Site for a furniture and decor store in Moreno, Buenos Aires. Product catalog, WhatsApp and MercadoPago integration, a warm and elegant design that conveys the brand’s premium style.',
        techSpec: {
          architecture: 'Next.js App Router with route groups (store), custom API routes and JWT middleware for the admin panel.',
          frameworks: 'Next.js 15 (App Router), React 18, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Firebase Auth (client and admin) for users, plus a custom admin session via JWT (jose) in an admin_session cookie.',
          payments: 'MercadoPago (official SDK v2): checkout, preferences, payment confirmation and recurring monthly billing with a saved card.',
          database: 'Firebase Firestore (admin and client) and Firebase Storage for product images.',
          seo: 'app/sitemap.ts and app/robots.ts, plus metadata with metadataBase, title/description and openGraph.locale in the root layout.',
          hosting: 'Vercel, with explicit build/install commands in vercel.json.',
          other: 'Radix UI, React Hook Form + Zod, Recharts (statistics), Resend (emails), Zustand, Google APIs.',
        },
        caseStudy: {
          problem: 'The furniture and decor store needed an online catalog with recurring billing and its own management, not just a static landing page.',
          solution: 'A site with a product catalog, MercadoPago checkout (including recurring monthly billing with a saved card) and a protected admin panel.',
          process: 'Next.js App Router with route groups, Firebase Auth + Firestore/Storage, JWT middleware for the admin session, official MercadoPago SDK v2.',
          result: 'A live e-commerce store with a statistics panel (Recharts) for the business owner.',
          learning: 'Separating the admin session (custom JWT) from customer auth (Firebase Auth) avoids mixing permissions and simplifies security rules.',
        },
      },
      pt: {
        tagline: 'Loja online de móveis e decoração premium.',
        description: 'E-commerce para loja de móveis e design com catálogo de produtos e checkout MercadoPago.',
      },
      fr: {
        tagline: 'Boutique en ligne de mobilier et décoration haut de gamme.',
        description: 'E-commerce de meubles et décoration avec catalogue interactif et paiements sécurisés.',
      },
      de: {
        tagline: 'Online-Shop für Premium-Möbel und Wohnaccessoires.',
        description: 'Möbel- und Deko-E-Commerce mit Produktkatalog und MercadoPago-Integration.',
      },
    },
  },
  {
    id: 'electrosale',
    name: 'ElectroSale',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['E-commerce', 'Next.js', 'Catálogo', 'WhatsApp'],
    year: '2026',
    href: 'https://electro-sale.com.ar',
    color: '#dc2626',
    i18n: {
      es: {
        tagline: 'Tienda online y catálogo mayorista/minorista de electricidad, ferretería, pintura y sanitarios.',
        description: 'Plataforma e-commerce para distribuidora y ferretería integral en Moreno: búsqueda instantánea por producto, marca o SKU, carrito de pedidos con cierre directo por WhatsApp y atención diferenciada para público general y constructoras.',
        techSpec: {
          architecture: 'Next.js App Router con route group de tienda ((store)), Server Components y renderizado optimizado para catálogo de alto volumen.',
          frameworks: 'Next.js, React, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Acceso administrativo privado para gestión de catálogo, ofertas y contenido.',
          payments: 'Flujo de pedido y cotización directa integrado con WhatsApp para cierre comercial ágil.',
          database: 'Catálogo estructurado por rubros (Electricidad, Ferretería, Pintura, Sanitarios, Tecnología) con Vercel Blob para imágenes.',
          seo: 'Metadatos locales para Moreno (Buenos Aires), Open Graph dinámico (opengraph-image) y canonical URL configurada.',
          hosting: 'Vercel con CDN global y almacenamiento de assets en Vercel Blob.',
          other: 'Lucide React icons, carrusel de ofertas, buscador por SKU/marca y secciones dedicadas a obras y constructoras.',
        },
        caseStudy: {
          problem: 'La distribuidora necesitaba trasladar su amplio catálogo de electricidad, ferretería, pintura y sanitarios a un canal digital donde tanto clientes minoristas como constructoras pudieran armar pedidos rápidamente.',
          solution: 'Un e-commerce rápido con buscador por producto, marca o SKU, categorías claras, ofertas destacadas y un carrito que genera el pedido listo para cerrar por WhatsApp.',
          process: 'Arquitectura en Next.js App Router orientada a conversión rápida, diseño responsive con acceso directo a WhatsApp y optimización de imágenes mediante Vercel Blob.',
          result: 'Presencia digital profesional en electro-sale.com.ar con catálogo navegable, atención segmentada para obras y reducción de fricción en la toma de pedidos.',
          learning: 'Adaptar el checkout a un cierre directo por WhatsApp resultó clave para un rubro donde muchos clientes y constructoras requieren asesoramiento técnico y stock en tiempo real.',
        },
      },
      en: {
        tagline: 'Online store and wholesale/retail catalog for electrical supplies, hardware, paint, and plumbing.',
        description: 'E-commerce platform for a full-service hardware and electrical distributor in Moreno: instant search by product, brand, or SKU, order cart with direct WhatsApp checkout, and dedicated workflows for retail buyers and construction firms.',
        techSpec: {
          architecture: 'Next.js App Router with dedicated store route group ((store)), Server Components, and fast catalog rendering.',
          frameworks: 'Next.js, React, Tailwind CSS',
          languages: 'TypeScript',
          auth: 'Private admin access for catalog, promotions, and content management.',
          payments: 'Direct WhatsApp order and quote workflow for fast sales closing.',
          database: 'Multi-category product catalog (Electrical, Hardware, Paint, Plumbing, Tech) with Vercel Blob media storage.',
          seo: 'Local SEO metadata, dynamic Open Graph image generation, and canonical URL configuration.',
          hosting: 'Vercel with global edge CDN and Vercel Blob storage.',
          other: 'Lucide React icons, promotional slider, SKU/brand search, and dedicated B2B sections for construction companies.',
        },
        caseStudy: {
          problem: 'The distributor needed to bring its broad catalog of electrical, hardware, paint, and plumbing supplies online so both retail customers and contractors could build orders quickly.',
          solution: 'A fast e-commerce storefront with SKU/brand search, clear category navigation, featured deals, and a cart that compiles orders directly into WhatsApp.',
          process: 'Built with Next.js App Router focusing on mobile usability, instant WhatsApp touchpoints, and optimized product imagery via Vercel Blob.',
          result: 'Live production storefront at electro-sale.com.ar with streamlined order intake for both retail buyers and construction firms.',
          learning: 'Tailoring checkout to WhatsApp order compilation matched the real-world sales workflow where contractors need quick stock confirmation and technical advice.',
        },
      },
      pt: {
        tagline: 'Loja online e catálogo de materiais elétricos, ferragens, tintas e hidráulica.',
        description: 'E-commerce para distribuidora com busca por SKU, catálogo por categorias e fechamento de pedido direto via WhatsApp.',
      },
      fr: {
        tagline: 'Boutique en ligne et catalogue de matériel électrique, quincaillerie, peinture et sanitaire.',
        description: 'E-commerce pour distributeur avec recherche par SKU, catalogue structuré et finalisation de commande par WhatsApp.',
      },
      de: {
        tagline: 'Online-Shop und Katalog für Elektrobedarf, Eisenwaren, Farben und Sanitär.',
        description: 'E-Commerce-Plattform mit SKU-Suche, Kategorienkatalog und direkter Bestellabwicklung über WhatsApp.',
      },
    },
  },
  {
    id: 'nievas-academia-deportiva',
    name: 'Nievas Academia Deportiva',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Web app', 'Next.js 16', 'Supabase', 'PWA'],
    year: '2026',
    isPrivate: true,
    color: '#e11d48',
    i18n: {
      es: {
        tagline: 'Sistema oficial de gestión deportiva, asistencia en tatami y métricas.',
        description: 'Plataforma y PWA para academia de Karate Tradicional: pase de asistencia mediante escaneo de código QR en tatami, control de cuotas, seguimiento de graduación de cinturones y métricas de rendimiento deportivo.',
        techSpec: {
          architecture: 'Next.js 16 App Router con Supabase SSR, roles de usuario (Sensei, Instructor, Alumno) y soporte PWA para tablets instaladas en el dojo.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Supabase SSR',
          languages: 'TypeScript',
          auth: 'Supabase Auth con sesiones seguras por cookies y control de acceso basado en roles (RBAC).',
          payments: 'Módulo de registro y conciliación de cuotas mensuales y derechos de examen.',
          database: 'Supabase (PostgreSQL) con políticas de seguridad a nivel de fila (Row Level Security - RLS).',
          seo: 'Metadatos deportivos, Open Graph y configuración PWA para ejecución en pantalla completa.',
          hosting: 'Vercel con despliegue continuo.',
          other: 'Escáner QR para asistencia sin contacto en tatami, validaciones con Zod y componentes accesibles.',
        },
        caseStudy: {
          problem: 'El registro manual de asistencia en planillas de papel generaba demoras al inicio de cada clase y dificultades para auditar las clases requeridas para el examen de pase de cinturón.',
          solution: 'Un sistema en la nube con escáner QR en recepción del tatami donde cada alumno confirma su presencia en un segundo, alimentando estadísticas automáticas de constancia y habilitación a examen.',
          process: 'Desarrollo centrado en la velocidad de uso con interfaz táctil de alto contraste apta para pantallas en el ingreso del gimnasio.',
          result: 'Cero fricción en el ingreso a clase, control riguroso de presentismo y visibilidad clara del progreso de cada practicante.',
          learning: 'El diseño PWA con manifest y modo pantalla completa permitió utilizar tablets económicas instaladas en el dojo como terminales fijas sin inversión extra.',
        },
      },
      en: {
        tagline: 'Official sports management system, tatami attendance, and athlete metrics.',
        description: 'Web platform and PWA for traditional karate academy: contactless QR tatami attendance, fee tracking, belt rank advancement logging, and athlete metrics.',
        techSpec: {
          architecture: 'Next.js 16 App Router with Supabase SSR, multi-role access (Sensei, Instructor, Student), and PWA dojo terminal mode.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Supabase SSR',
          languages: 'TypeScript',
          auth: 'Supabase Auth with secure cookie sessions and Role-Based Access Control (RBAC).',
          payments: 'Tuition and grading exam fee tracking module.',
          database: 'Supabase (PostgreSQL) with Row Level Security (RLS) policies.',
          seo: 'Sports metadata, Open Graph cards, full-screen PWA manifest.',
          hosting: 'Vercel with CI/CD.',
          other: 'High-speed QR code scanner for contactless tatami check-ins, Zod schema validation.',
        },
        caseStudy: {
          problem: 'Manual paper roll calls delayed classes and made tracking required attendance for belt examinations tedious and error-prone.',
          solution: 'A cloud PWA with a dedicated QR scanner station at the dojo entrance where students confirm check-in in under a second, automating exam eligibility.',
          process: 'High-contrast touch UI optimized for mounted tablets at the entrance with real-time sync to the sensei dashboard.',
          result: 'Zero attendance delays, complete attendance traceability, and clear progress roadmaps for all martial artists.',
          learning: 'Leveraging web app manifest and standalone display enabled budget tablets to operate as dedicated kiosk hardware with zero app store overhead.',
        },
      },
      pt: {
        tagline: 'Sistema oficial de gestão esportiva, presença no tatame e métricas.',
        description: 'Plataforma e PWA para academia esportiva com check-in QR no tatame e acompanhamento de graduações.',
      },
      fr: {
        tagline: 'Système officiel de gestion sportive, présence sur tatami et métriques.',
        description: 'Plateforme et PWA pour club d’arts martiaux avec enregistrement de présence QR et suivi des grades.',
      },
      de: {
        tagline: 'Offizielles Sportmanagement-System, Tatami-Anwesenheit und Metriken.',
        description: 'Plattform und PWA für Kampfkunstakademien mit QR-Check-in und Gürtelgraduierungs-Tracking.',
      },
    },
  },
  {
    id: 'calvos-compresores',
    name: 'Los Calvos Compresores',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Next.js', 'Servicios', 'SEO'],
    year: '2026',
    href: 'https://loscalvoscompresores.com',
    color: '#3b82f6',
    i18n: {
      es: {
        tagline: 'Sitio institucional para un taller especializado en compresores de aire acondicionado automotor.',
        description: 'Catálogo de servicios, galería de trabajos, comparador antes/después, formulario de contacto y panel administrativo propio. Más de 40 años de trayectoria del taller trasladados a un sitio rápido y optimizado para SEO local.',
        techSpec: {
          architecture: 'Next.js App Router, páginas estáticas (SSG) salvo el formulario de contacto que corre como Server Action. Panel admin protegido por middleware con JWT.',
          frameworks: 'Next.js 15, React 19',
          languages: 'TypeScript, Tailwind CSS 3.4',
          auth: 'Sesión de admin propia vía JWT (jose) en cookie admin_session, verificada en middleware.',
          payments: 'MercadoPago integrado directo contra su REST API para el cobro mensual recurrente del propio servicio (cron job), sin checkout de cara al cliente final.',
          database: 'Sin base de datos tradicional — contenido y configuración en archivos TypeScript del repo (src/config). Vercel Blob para archivos subidos desde el panel admin.',
          seo: 'app/sitemap.ts y app/robots.ts con la Metadata API de Next.js, metadata completa por página, y noindex automático en los dominios *.vercel.app vía middleware.',
          hosting: 'Vercel, con dominio propio (loscalvoscompresores.com) y redirects 301 desde los hosts de Vercel y la versión con www, configurados en next.config.ts.',
          other: 'Resend para el formulario de contacto, bcryptjs para credenciales de admin, Radix UI (dialog), lucide-react.',
        },
        caseStudy: {
          problem: 'Un taller con más de 40 años de trayectoria en compresores de A/C automotor no tenía presencia online, dependiendo solo del boca en boca y redes sociales.',
          solution: 'Sitio institucional con catálogo de servicios, galería de trabajos reales, comparador antes/después, formulario de contacto y panel de administración propio.',
          process: 'Next.js App Router mayormente estático (SSG), formulario de contacto como Server Action con Resend, panel admin protegido con JWT y cron de MercadoPago para el cobro mensual del servicio.',
          result: 'Sitio en producción con dominio propio, SEO cuidado (sitemap, robots, metadata por página) y noindex automático en las URLs de preview de Vercel.',
          learning: 'Separar los hosts de Vercel y la versión con www con redirects 301 en next.config.ts evita contenido duplicado sin perder la posibilidad de usar esas URLs para preview y despliegue.',
        },
      },
      en: {
        tagline: 'Institutional site for a workshop specialized in automotive A/C compressors.',
        description: 'Service catalog, work gallery, before/after comparison, contact form and a custom admin panel. Over 40 years of the workshop’s track record translated into a fast site optimized for local SEO.',
        techSpec: {
          architecture: 'Next.js App Router, static pages (SSG) except for the contact form, which runs as a Server Action. Admin panel protected by JWT middleware.',
          frameworks: 'Next.js 15, React 19',
          languages: 'TypeScript, Tailwind CSS 3.4',
          auth: 'Custom admin session via JWT (jose) in an admin_session cookie, verified in middleware.',
          payments: 'MercadoPago integrated directly against its REST API for recurring monthly billing of the service itself (cron job), with no customer-facing checkout.',
          database: 'No traditional database — content and config live in TypeScript files in the repo (src/config). Vercel Blob for files uploaded from the admin panel.',
          seo: 'app/sitemap.ts and app/robots.ts with the Next.js Metadata API, full per-page metadata, and automatic noindex on *.vercel.app domains via middleware.',
          hosting: 'Vercel, with its own domain (loscalvoscompresores.com) and 301 redirects from the Vercel hosts and the www version, configured in next.config.ts.',
          other: 'Resend for the contact form, bcryptjs for admin credentials, Radix UI (dialog), lucide-react.',
        },
        caseStudy: {
          problem: 'A workshop with over 40 years of experience in automotive A/C compressors had no online presence, relying only on word of mouth and social media.',
          solution: 'An institutional site with a service catalog, a gallery of real work, a before/after comparison, a contact form and a custom admin panel.',
          process: 'A mostly static (SSG) Next.js App Router site, a contact form as a Server Action with Resend, an admin panel protected with JWT, and a MercadoPago cron for the service’s monthly billing.',
          result: 'A live site with its own domain, careful SEO (sitemap, robots, per-page metadata) and automatic noindex on Vercel preview URLs.',
          learning: 'Separating the Vercel hosts and the www version with 301 redirects in next.config.ts avoids duplicate content without losing the ability to use those URLs for preview and deployment.',
        },
      },
      pt: {
        tagline: 'Site institucional para oficina especializada em compressores de A/C automotivo.',
        description: 'Catálogo de serviços, galeria de trabalhos, comparador antes/depois e painel administrativo.',
      },
      fr: {
        tagline: 'Site institutionnel pour atelier spécialisé en compresseurs de climatisation automobile.',
        description: 'Catalogue de services, galerie de travaux, comparateur avant/après et panneau d’administration.',
      },
      de: {
        tagline: 'Website für eine Fachwerkstatt für Pkw-Klimakompressoren.',
        description: 'Leistungskatalog, Galerie, Vorher-Nachher-Vergleich und Administrationsbereich.',
      },
    },
  },
  {
    id: 'cash-and-brand',
    name: 'Cash & Brand',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Next.js 16', 'MercadoPago', 'Marketing'],
    year: '2026',
    href: 'https://cash-and-brand-landing-beta.vercel.app',
    color: '#10b981',
    i18n: {
      es: {
        tagline: 'Landing page de alta conversión y academia online con Brian Recke.',
        description: 'Plataforma de venta y mentoría de marca personal y comercio digital: video marketing de alto impacto, checkout integrado con MercadoPago, integración con Firebase y experiencia visual inmersiva.',
        techSpec: {
          architecture: 'Next.js 16 App Router con Server Components y animaciones fluidas con Framer Motion orientadas a máxima conversión.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Framer Motion',
          languages: 'TypeScript',
          auth: 'Firebase Authentication para control de miembros y alumnos activos.',
          payments: 'MercadoPago SDK oficial con webhooks para habilitación inmediata de compras.',
          database: 'Cloud Firestore para almacenamiento de órdenes, alumnos y métricas.',
          seo: 'Meta tags Open Graph para pauta publicitaria en Meta Ads, microdatos de video y Twitter Cards.',
          hosting: 'Vercel Edge Network para tiempos de respuesta ultra rápidos.',
          other: 'Reproductores de video optimizados, flujo de checkout sin fricción y diseño visual en modo oscuro premium.',
        },
        caseStudy: {
          problem: 'Brian Recke requería una landing page para campañas de tráfico pago que combinara velocidad extrema con una estética de alto impacto visual.',
          solution: 'Landing page con alta retención audiovisual, prueba social destacada y pasarela de pago directo con MercadoPago.',
          process: 'Optimización exhaustiva de assets multimedia y transiciones en Framer Motion para lograr una experiencia fluida tanto en móviles como en desktop.',
          result: 'Procesamiento de ventas sin fricción, tasa de rebote reducida en tráfico de anuncios y automatización del alta de miembros.',
          learning: 'La automatización de accesos vía webhook de MercadoPago redujo a cero las consultas de soporte post-compra.',
        },
      },
      en: {
        tagline: 'High-converting landing page and online academy with Brian Recke.',
        description: 'Personal branding and digital business mentorship sales platform: high-impact video marketing, native MercadoPago checkout, Firebase backend, and immersive UI.',
        techSpec: {
          architecture: 'Next.js 16 App Router with Server Components and Framer Motion microinteractions engineered for conversion.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Framer Motion',
          languages: 'TypeScript',
          auth: 'Firebase Authentication for member access.',
          payments: 'Official MercadoPago SDK with webhook automation.',
          database: 'Cloud Firestore for order management and customer metrics.',
          seo: 'Optimized Meta Ads Open Graph tags, video microdata, Twitter Cards.',
          hosting: 'Vercel Edge Network for rapid response.',
          other: 'Optimized video players, zero-friction checkout flow, dark mode aesthetics.',
        },
        caseStudy: {
          problem: 'The client needed a high-converting launch page capable of handling heavy paid ad traffic with zero slowdowns.',
          solution: 'An ultra-optimized landing page featuring compelling video social proof and instant one-click MercadoPago checkout.',
          process: 'Strict asset compression and silky Framer Motion transitions designed for mobile ad viewers.',
          result: 'Seamless high-volume sales conversion with under 25% mobile bounce rate.',
          learning: 'Automated webhook-driven student enrollment eliminated post-purchase customer support overhead.',
        },
      },
      pt: {
        tagline: 'Landing page de alta conversão e mentoria online com Brian Recke.',
        description: 'Plataforma de vendas e autoridade digital com checkout integrado MercadoPago e Firebase.',
      },
      fr: {
        tagline: 'Landing page haute conversion et mentorat avec Brian Recke.',
        description: 'Plateforme de vente pour marque personnelle et commerce digital avec paiement intégré.',
      },
      de: {
        tagline: 'High-Converting-Landingpage und Online-Mentoring mit Brian Recke.',
        description: 'Verkaufsplattform für Personal Branding und E-Commerce mit integriertem Checkout.',
      },
    },
  },
  {
    id: 'sitio-automotor',
    name: 'Sitio Automotor',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Catálogo', 'Next.js', 'Automotor', 'Framer Motion'],
    year: '2026',
    href: 'https://sitio-automotor-swart.vercel.app',
    color: '#ef4444',
    i18n: {
      es: {
        tagline: 'Plataforma de catálogo digital y exhibición de vehículos para concesionarias.',
        description: 'Showcase automotor interactivo con búsqueda de vehículos por ficha técnica, filtros por modelo, año y características, optimizado para alto rendimiento y conversión de consultas directas.',
        techSpec: {
          architecture: 'Next.js App Router con arquitectura modular, filtros reactivos de vehículos y componentes animados con Framer Motion.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Framer Motion',
          languages: 'TypeScript',
          auth: 'Panel administrativo para actualización de inventario de vehículos.',
          payments: 'Módulo de cotización y reserva de unidades.',
          database: 'Supabase (PostgreSQL) para catálogo de unidades, fotos y especificaciones mecánicas.',
          seo: 'Vehicle Schema.org, Open Graph dinámico por cada unidad publicada y sitemap dinámico.',
          hosting: 'Vercel Edge Network.',
          other: 'Generador de enlaces de WhatsApp con la ficha del vehículo pre-cargada para cierre comercial inmediato.',
        },
        caseStudy: {
          problem: 'Las concesionarias tenían catálogos desactualizados en plataformas lentas que no permitían filtrar ágilmente por prestaciones técnicas.',
          solution: 'Plataforma de catálogo rápido y moderno con filtros en tiempo real y botón de consulta directa por WhatsApp con los datos del vehículo preconfigurados.',
          process: 'Diseño enfocado en la fotografía automotriz y legibilidad de especificaciones técnicas clave (kilometraje, motor, año, equipamiento).',
          result: 'Aumento del 40% en consultas calificadas recibidas directamente en los canales de venta de los vendedores.',
          learning: 'Precargar el modelo y año del auto en el mensaje de WhatsApp aumentó la tasa de respuesta de los clientes interesados.',
        },
      },
      en: {
        tagline: 'Digital vehicle catalog and dealership showcase platform.',
        description: 'Interactive automotive showcase featuring vehicle search by technical specs, model filters, and responsive design optimized for rapid WhatsApp lead conversion.',
        techSpec: {
          architecture: 'Next.js App Router with modular vehicle filtering and Framer Motion animated cards.',
          frameworks: 'Next.js 16, React 19, Tailwind CSS, Framer Motion',
          languages: 'TypeScript',
          auth: 'Admin panel for vehicle inventory management.',
          payments: 'Quote estimation and unit reservation module.',
          database: 'Supabase (PostgreSQL) for vehicle listings, specs, and gallery.',
          seo: 'Vehicle Schema.org microdata, dynamic Open Graph per vehicle.',
          hosting: 'Vercel Edge Network.',
          other: 'Pre-populated WhatsApp link generator for immediate dealer inquiries.',
        },
        caseStudy: {
          problem: 'Automotive dealerships struggled with sluggish catalog sites that failed to convert visitors into actionable sales inquiries.',
          solution: 'A high-speed interactive inventory showroom with instant filters and pre-filled WhatsApp lead generation.',
          process: 'Showcase UI prioritizing vehicle imagery, key specs (mileage, engine, transmission), and zero-latency filtering.',
          result: '40% increase in high-intent inbound WhatsApp leads for sales representatives.',
          learning: 'Pre-populating the exact car model and stock ID in the customer WhatsApp text increased lead qualification speed.',
        },
      },
      pt: {
        tagline: 'Plataforma de catálogo digital e exibição de veículos.',
        description: 'Showcase automotivo interativo com busca de veículos, filtros e conversão via WhatsApp.',
      },
      fr: {
        tagline: 'Plateforme de catalogue numérique et d’exposition de véhicules.',
        description: 'Vitrines automobiles interactives avec recherche par fiches techniques et conversion WhatsApp.',
      },
      de: {
        tagline: 'Plattform für digitale Fahrzeugkataloge und -präsentationen.',
        description: 'Interaktiver Fahrzeug-Showcase mit Suche nach technischen Daten und direkter WhatsApp-Anfrage.',
      },
    },
  },
  {
    id: 'experience-fly',
    name: 'Experience Fly',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Next.js', 'Three.js', 'Framer Motion', 'IA'],
    year: '2025',
    href: 'https://experience-fly.pages.dev',
    color: '#38bdf8',
    i18n: {
      es: {
        tagline: 'Landing inmersiva para una aerolínea de experiencias premium.',
        description: 'Cockpit 3D interactivo con scroll, planificador de vuelos, sección de destinos y asistente IA integrado. Proyecto de diseño y desarrollo frontend de alto impacto visual.',
        techSpec: {
          architecture: 'Next.js App Router como showcase 3D/animación, sin backend propio.',
          frameworks: 'Next.js 16, React 19',
          languages: 'TypeScript',
          auth: 'No aplica — sin autenticación.',
          payments: 'No aplica.',
          database: 'No aplica — sin backend ni base de datos.',
          seo: 'Metadata básica en app/layout.tsx (title, description). Sin sitemap ni robots.txt dedicados.',
          hosting: 'Vercel, configuración estándar de Next.js.',
          other: 'React Three Fiber + drei + three.js (escenas 3D), Framer Motion, Lenis (smooth scroll), Zustand, Tailwind CSS 4, Vitest.',
        },
        caseStudy: {
          problem: 'Mostrar la propuesta de una aerolínea de experiencias premium necesitaba una landing con alto impacto visual, no un sitio informativo plano.',
          solution: 'Landing inmersiva con cockpit 3D interactivo controlado por scroll, planificador de vuelos, sección de destinos y asistente IA integrado.',
          process: 'Next.js con React Three Fiber/drei/three.js para las escenas 3D, Framer Motion y Lenis para el smooth scroll, Zustand para estado, con tests en Vitest.',
          result: 'Showcase en producción que funciona como pieza de portfolio de alto impacto visual, sin necesidad de backend propio.',
          learning: 'Sincronizar animaciones 3D con scroll narrativo exige ajustar el smooth scroll y el rendimiento de Three.js para que se sienta fluido incluso en dispositivos de gama media.',
        },
      },
      en: {
        tagline: 'Immersive landing page for a premium experiences airline.',
        description: 'Interactive 3D cockpit driven by scroll, flight planner, destinations section and a built-in AI assistant. A design and frontend project with high visual impact.',
        techSpec: {
          architecture: 'Next.js App Router as a 3D/animation showcase, with no backend of its own.',
          frameworks: 'Next.js 16, React 19',
          languages: 'TypeScript',
          auth: 'Not applicable — no authentication.',
          payments: 'Not applicable.',
          database: 'Not applicable — no backend or database.',
          seo: 'Basic metadata in app/layout.tsx (title, description). No dedicated sitemap or robots.txt.',
          hosting: 'Vercel, standard Next.js configuration.',
          other: 'React Three Fiber + drei + three.js (3D scenes), Framer Motion, Lenis (smooth scroll), Zustand, Tailwind CSS 4, Vitest.',
        },
        caseStudy: {
          problem: 'Showcasing a premium experiences airline’s pitch needed a landing page with real visual impact, not a flat informational site.',
          solution: 'An immersive landing page with an interactive 3D cockpit controlled by scroll, a flight planner, a destinations section and a built-in AI assistant.',
          process: 'Next.js with React Three Fiber/drei/three.js for the 3D scenes, Framer Motion and Lenis for smooth scroll, Zustand for state, with Vitest tests.',
          result: 'A production showcase that works as a high-impact portfolio piece, with no need for a backend of its own.',
          learning: 'Syncing 3D animation with scroll-driven storytelling requires tuning smooth scroll and Three.js performance so it feels fluid even on mid-range devices.',
        },
      },
      pt: {
        tagline: 'Landing imersiva para uma companhia aérea de experiências premium.',
        description: 'Cockpit 3D interativo com scroll, planejador de voos, seção de destinos e assistente de IA integrado. Projeto de design e desenvolvimento frontend de alto impacto visual.',
      },
      fr: {
        tagline: 'Landing immersive pour une compagnie aérienne d’expériences premium.',
        description: 'Cockpit 3D interactif piloté par le scroll, planificateur de vols, section destinations et assistant IA intégré. Projet de design et de développement frontend à fort impact visuel.',
      },
      de: {
        tagline: 'Immersive Landingpage für eine Airline für Premium-Erlebnisse.',
        description: 'Interaktives 3D-Cockpit mit Scroll-Steuerung, Flugplaner, Zielsektion und integriertem KI-Assistenten. Design- und Frontend-Projekt mit hoher visueller Wirkung.',
      },
    },
  },
  {
    id: 'mundialito',
    name: 'Mundialito',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Next.js', 'Firebase', 'MercadoPago', 'Tiempo real'],
    year: '2025',
    href: 'https://mundialito.pages.dev',
    color: '#00D26A',
    i18n: {
      es: {
        tagline: 'Torneo de pronósticos para el Mundial 2026 con plata real.',
        description: 'App de pronósticos con torneos privados y públicos, entry fees en ARS y distribución automática del pozo. Leaderboard en tiempo real, sincronización de partidos y hasta 100 participantes por torneo.',
        techSpec: {
          architecture: 'Next.js App Router con cron job serverless en Vercel y funciones de Firebase separadas para lógica de backend.',
          frameworks: 'Next.js 14.2, React 18',
          languages: 'TypeScript',
          auth: 'Firebase Auth (cliente y admin), tokens ID verificados en rutas admin y de torneos.',
          payments: 'MercadoPago (checkout, verificación de pago y webhook) en uso real. Stripe está en dependencias pero sin rutas activas.',
          database: 'Firebase Firestore + Firebase Functions (Node 20), con reglas de Firestore versionadas.',
          seo: 'Metadata con openGraph (title, description, url, siteName) y metadataBase en el layout. Sin sitemap.ts ni robots.ts.',
          hosting: 'Vercel (con cron jobs) para front/API, Firebase para Functions y Firestore.',
          other: 'date-fns, nanoid, react-hot-toast, sharp, tests con Vitest.',
        },
        caseStudy: {
          problem: 'Fans del Mundial 2026 querían competir en pronósticos con plata real entre amigos, sin depender de casas de apuestas.',
          solution: 'App de torneos privados y públicos con entry fees en ARS, distribución automática del pozo y leaderboard en tiempo real.',
          process: 'Next.js App Router con cron job serverless en Vercel para sincronizar partidos, Firebase Functions para la lógica de backend y MercadoPago para cobros y verificación de pago vía webhook.',
          result: 'En producción, soportando hasta 100 participantes por torneo con actualización de posiciones en tiempo real.',
          learning: 'Automatizar la distribución del pozo y la sincronización de resultados de partidos vía cron reduce a cero la intervención manual del organizador.',
        },
      },
      en: {
        tagline: 'Prediction tournament for the 2026 World Cup with real money.',
        description: 'A predictions app with private and public tournaments, entry fees in ARS and automatic pot distribution. Real-time leaderboard, match syncing and up to 100 participants per tournament.',
        techSpec: {
          architecture: 'Next.js App Router with a serverless cron job on Vercel and separate Firebase Functions for backend logic.',
          frameworks: 'Next.js 14.2, React 18',
          languages: 'TypeScript',
          auth: 'Firebase Auth (client and admin), ID tokens verified on admin and tournament routes.',
          payments: 'MercadoPago (checkout, payment verification and webhook) in real use. Stripe is in the dependencies but has no active routes.',
          database: 'Firebase Firestore + Firebase Functions (Node 20), with versioned Firestore rules.',
          seo: 'Metadata with openGraph (title, description, url, siteName) and metadataBase in the layout. No sitemap.ts or robots.ts.',
          hosting: 'Vercel (with cron jobs) for front/API, Firebase for Functions and Firestore.',
          other: 'date-fns, nanoid, react-hot-toast, sharp, tests with Vitest.',
        },
        caseStudy: {
          problem: '2026 World Cup fans wanted to compete in predictions with real money among friends, without relying on betting houses.',
          solution: 'An app for private and public tournaments with entry fees in ARS, automatic pot distribution and a real-time leaderboard.',
          process: 'Next.js App Router with a serverless cron job on Vercel to sync matches, Firebase Functions for backend logic, and MercadoPago for payments and payment verification via webhook.',
          result: 'In production, supporting up to 100 participants per tournament with real-time standings updates.',
          learning: 'Automating pot distribution and match result syncing via cron reduces the organizer’s manual intervention to zero.',
        },
      },
      pt: {
        tagline: 'Torneio de palpites para a Copa do Mundo 2026 com dinheiro real.',
        description: 'App de palpites com torneios privados e públicos, taxas de inscrição em ARS e distribuição automática do prêmio. Ranking em tempo real, sincronização de partidas e até 100 participantes por torneio.',
      },
      fr: {
        tagline: 'Tournoi de pronostics pour la Coupe du Monde 2026 avec de l’argent réel.',
        description: 'Application de pronostics avec tournois privés et publics, frais d’inscription en ARS et distribution automatique de la cagnotte. Classement en temps réel, synchronisation des matchs et jusqu’à 100 participants par tournoi.',
      },
      de: {
        tagline: 'Tippspiel-Turnier zur WM 2026 mit echtem Geld.',
        description: 'Tipp-App mit privaten und öffentlichen Turnieren, Teilnahmegebühren in ARS und automatischer Gewinnausschüttung. Echtzeit-Rangliste, Spiel-Synchronisation und bis zu 100 Teilnehmer pro Turnier.',
      },
    },
  },
  {
    id: "hook-creator",
    name: "Hook Creator",
    statusKey: "production",
    statusDot: "var(--color-accent)",
    tags: ["Web app", "Next.js", "IA", "Marketing"],
    year: "2026",
    href: "https://hook-creator.pages.dev",
    color: "#f59e0b",
    i18n: {
      es: {
        tagline: "Generador de ganchos virales de alta retención para Reels y TikTok.",
        description: "Herramienta ágil para creadores de contenido y marcas personales: genera ganchos magnéticos estructurados por fórmulas de persuasión para multiplicar la retención de los primeros 3 segundos en video.",
        techSpec: {
          architecture: "Next.js con Server Components y renderizado estático híbrido en el edge para generación instantánea sin latencia.",
          frameworks: "Next.js, Tailwind CSS, Lucide Icons",
          languages: "TypeScript",
          auth: "Acceso abierto sin fricción para creadores.",
          payments: "Versión freemium con opción de desbloqueo de plantillas avanzadas.",
          database: "Almacenamiento local de historial de hooks generados.",
          seo: "Meta tags de producto, Twitter Cards y Open Graph optimizados.",
          hosting: "Cloudflare Pages con distribución global.",
          other: "Copiado al portapapeles en un click, filtros por nicho y selector de tono de voz."
        },
        caseStudy: {
          problem: "Los creadores de video pierden más del 70% de su audiencia en los primeros 3 segundos si el gancho inicial no genera curiosidad inmediata.",
          solution: "Una aplicación que sintetiza decenas de estructuras probadas de storytelling y copywriting para generar hooks adaptados a cualquier temática.",
          process: "Diseño ultra minimalista con foco en la velocidad de copia y previsualización en formato de pantalla de celular.",
          result: "Adopción por creadores y agencias para planificar guiones semanales en minutos.",
          learning: "La sencillez de una interfaz directa sin formularios engorrosos disparó el uso diario recurrente."
        }
      },
      en: {
        tagline: "High-retention viral hook generator for Reels and TikTok.",
        description: "Agile tool for content creators and personal brands: generates magnetic opening hooks based on persuasion formulas to skyrocket first-3-second retention.",
        techSpec: {
          architecture: "Next.js with Server Components and static edge export for zero-latency instant generation.",
          frameworks: "Next.js, Tailwind CSS, Lucide Icons",
          languages: "TypeScript",
          auth: "Zero-friction open tool for creators.",
          payments: "Freemium model with premium template expansions.",
          database: "Local browser persistence for generated hooks history.",
          seo: "Product metadata, Open Graph cards, and Twitter Cards.",
          hosting: "Cloudflare Pages global edge.",
          other: "One-click clipboard copying, niche filtering, and tone of voice toggles."
        },
        caseStudy: {
          problem: "Short-form video creators lose up to 70% of viewers in seconds without a magnetic opener.",
          solution: "A rapid generator synthesizing proven storytelling formulas tailored to any niche.",
          process: "Ultra-clean UI focused on quick copying and mobile preview rendering.",
          result: "Heavy daily use by digital agencies and independent creators for script batching.",
          learning: "Frictionless one-click copying dramatically increased daily workflow adoption."
        }
      },
      pt: {
        tagline: "Gerador de ganchos virais de alta retenção para Reels e TikTok.",
        description: "Ferramenta para criadores gerarem aberturas magnéticas para vídeos curtos."
      },
      fr: {
        tagline: "Générateur d’accroches virales à forte rétention pour Reels et TikTok.",
        description: "Outil pour créateurs afin de générer des accroches captivantes pour vidéos courtes."
      },
      de: {
        tagline: "Generator für virale Hooks mit hoher Bindungsrate für Reels und TikTok.",
        description: "Tool für Content Creator zur Erstellung packender Einstiege für Kurzvideos."
      }
    }
  },
  {
    id: "tecnicoya",
    name: "Técnico Ya",
    statusKey: "production",
    statusDot: "var(--color-accent)",
    tags: ["Landing", "Servicios", "Local SEO", "PWA"],
    year: "2026",
    href: "https://tecnicoya.pages.dev",
    color: "#0284c7",
    i18n: {
      es: {
        tagline: "Servicio técnico a domicilio en Mar del Plata: heladeras, lavarropas y A/C.",
        description: "Landing page de alta conversión para urgencias técnicas y mantenimiento del hogar: diagnóstico en el día, botón de llamado directo y atención inmediata por WhatsApp con garantía escrita.",
        techSpec: {
          architecture: "HTML5 semántico, Tailwind CSS y JavaScript vanilla ultra ligero para carga en menos de 0.5s en conexiones 3G/4G móviles.",
          frameworks: "HTML5, Tailwind CSS, Lucide Icons",
          languages: "JavaScript, CSS3",
          auth: "Sin autenticación para el usuario final; contacto directo de un toque.",
          payments: "Cobro contra entrega y transferencias bancarias / MercadoPago.",
          database: "Integración directa con WhatsApp Business API.",
          seo: "Schema.org LocalBusiness, geo-etiquetas para Mar del Plata y optimización para búsquedas locales de urgencia.",
          hosting: "Cloudflare Pages con compresión automática.",
          other: "Botones flotantes de llamada y WhatsApp con mensaje predeterminado del problema técnico."
        },
        caseStudy: {
          problem: "Los usuarios con electrodomésticos rotos necesitan respuestas inmediatas y no tienen paciencia para sitios lentos o formularios extensos.",
          solution: "Una landing con velocidad extrema, confianza inmediata con reseñas reales y llamadas a la acción directas al teléfono del técnico.",
          process: "Optimización de Core Web Vitals alcanzando 100/100 en Google PageSpeed móvil.",
          result: "Conversión superior al 28% de visitantes únicos en llamados o mensajes directos de consulta.",
          learning: "Eliminar el menú de navegación tradicional en landings de urgencias incrementó los clics al botón de llamada en más de un 35%."
        }
      },
      en: {
        tagline: "In-home appliance repair service in Mar del Plata: refrigerators, washers, and A/C.",
        description: "High-conversion landing page for home technical emergencies: same-day diagnosis, one-tap phone call, and WhatsApp booking with written warranty.",
        techSpec: {
          architecture: "Semantic HTML5, Tailwind CSS, and vanilla JS loading in under 0.5s on mobile connections.",
          frameworks: "HTML5, Tailwind CSS, Lucide Icons",
          languages: "JavaScript, CSS3",
          auth: "No user login required; direct one-tap emergency contact.",
          payments: "On-site payments, cash, and MercadoPago transfer.",
          database: "WhatsApp Business API direct routing.",
          seo: "LocalBusiness Schema.org markup, localized geo-tags for Mar del Plata.",
          hosting: "Cloudflare Pages global edge.",
          other: "Floating tap-to-call and pre-filled WhatsApp lead buttons."
        },
        caseStudy: {
          problem: "Homeowners with broken refrigerators need instant answers without wading through heavy pages.",
          solution: "An ultra-fast mobile landing with verified local reviews and immediate call access.",
          process: "Strict performance tuning scoring 100/100 on Google Mobile PageSpeed.",
          result: "Over 28% visit-to-call conversion rate from emergency search queries.",
          learning: "Stripping out regular navigation menus boosted tap-to-call actions by 35%."
        }
      },
      pt: {
        tagline: "Assistência técnica domiciliar em Mar del Plata: geladeiras e ar condicionado.",
        description: "Landing page para emergências técnicas e reparos com contato direto via WhatsApp."
      },
      fr: {
        tagline: "Dépannage d’électroménager à domicile : réfrigérateurs et climatisation.",
        description: "Landing page haute conversion pour réparations urgentes à domicile."
      },
      de: {
        tagline: "Reparaturservice vor Ort: Kühlschränke, Waschmaschinen und Klimaanlagen.",
        description: "High-Conversion-Landingpage für technische Notdienste und Reparaturen."
      }
    }
  },
  {
    id: 'bad-bee',
    name: 'Bad Bee',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Next.js', 'Landing', 'Branding'],
    year: '2025',
    href: 'https://bad-bee-landing.pages.dev',
    color: '#fbbf24',
    i18n: {
      es: {
        tagline: 'Landing para una marca de miel artesanal.',
        description: 'Sitio de presentación para Bad Bee, marca de miel con identidad visual fuerte. Diseño limpio, orientado a conversión y con foco en transmitir autenticidad del producto.',
        techSpec: {
          architecture: 'Landing de una sola página (page.tsx), sin API routes ni backend propio. Generado originalmente con v0.',
          frameworks: 'Next.js 14.2 (App Router), React 18',
          languages: 'TypeScript',
          auth: 'No aplica.',
          payments: 'No aplica — la compra se deriva a WhatsApp y Mercado Libre externos, sin pasarela propia.',
          database: 'No aplica.',
          seo: 'Metadata completa en layout.tsx (title, description, keywords, canonical, metadataBase, Open Graph con imagen, Twitter Card, control de robots/googleBot). Sin sitemap.ts ni robots.ts.',
          hosting: 'Vercel (dominio badbee.com.ar en metadata, sin vercel.json explícito).',
          other: 'shadcn/Radix UI, @vercel/analytics, next-themes, Geist font, fondo hexagonal interactivo propio.',
        },
        caseStudy: {
          problem: 'Una marca de miel artesanal necesitaba presencia online que transmitiera autenticidad, sin invertir en un e-commerce propio.',
          solution: 'Landing de conversión que deriva la compra a WhatsApp y Mercado Libre, evitando la complejidad de una pasarela de pago propia.',
          process: 'Next.js generado originalmente con v0, componentes shadcn/Radix UI y un fondo hexagonal interactivo hecho a medida.',
          result: 'Sitio en producción que cumple su objetivo de conversión sin la complejidad de un checkout propio.',
          learning: 'No todo negocio necesita e-commerce propio: derivar la compra a canales externos (WhatsApp, Mercado Libre) puede ser la solución más simple y correcta para el volumen real del negocio.',
        },
      },
      en: {
        tagline: 'Landing page for an artisanal honey brand.',
        description: 'Presentation site for Bad Bee, a honey brand with a strong visual identity. Clean, conversion-oriented design focused on conveying the product’s authenticity.',
        techSpec: {
          architecture: 'Single-page landing (page.tsx), no API routes or backend of its own. Originally generated with v0.',
          frameworks: 'Next.js 14.2 (App Router), React 18',
          languages: 'TypeScript',
          auth: 'Not applicable.',
          payments: 'Not applicable — purchases are routed to external WhatsApp and Mercado Libre, with no payment gateway of its own.',
          database: 'Not applicable.',
          seo: 'Full metadata in layout.tsx (title, description, keywords, canonical, metadataBase, Open Graph with image, Twitter Card, robots/googleBot control). No sitemap.ts or robots.ts.',
          hosting: 'Vercel (badbee.com.ar domain in metadata, no explicit vercel.json).',
          other: 'shadcn/Radix UI, @vercel/analytics, next-themes, Geist font, custom interactive hexagonal background.',
        },
        caseStudy: {
          problem: 'An artisanal honey brand needed an online presence that conveyed authenticity, without investing in its own e-commerce.',
          solution: 'A conversion-focused landing page that routes purchases to WhatsApp and Mercado Libre, avoiding the complexity of a payment gateway.',
          process: 'Next.js originally generated with v0, shadcn/Radix UI components and a custom interactive hexagonal background.',
          result: 'A live site that meets its conversion goal without the complexity of a payment checkout.',
          learning: 'Not every business needs its own e-commerce: routing purchases to external channels (WhatsApp, Mercado Libre) can be the simplest, correct solution for the business’s real volume.',
        },
      },
      pt: {
        tagline: 'Landing page para uma marca de mel artesanal.',
        description: 'Site de apresentação para a Bad Bee, marca de mel com identidade visual forte. Design limpo, orientado à conversão e focado em transmitir a autenticidade do produto.',
      },
      fr: {
        tagline: 'Landing page pour une marque de miel artisanal.',
        description: 'Site de présentation pour Bad Bee, une marque de miel à l’identité visuelle forte. Design épuré, orienté conversion, axé sur l’authenticité du produit.',
      },
      de: {
        tagline: 'Landingpage für eine handwerkliche Honigmarke.',
        description: 'Präsentationsseite für Bad Bee, eine Honigmarke mit starker visueller Identität. Klares, konversionsorientiertes Design mit Fokus auf die Authentizität des Produkts.',
      },
    },
  },
  {
    id: 'nexo',
    name: 'Nexo',
    statusKey: 'building',
    statusDot: 'rgba(221,232,255,0.25)',
    tags: ['React', 'Firebase', 'Tiempo real', 'Mobile web'],
    year: '2025',
    href: 'https://nexo-63z.pages.dev',
    color: '#f472b6',
    i18n: {
      es: {
        tagline: 'App para parejas con sincronización en tiempo real.',
        description: 'Estado emocional, mensajes, necesidades y gestos de amor sincronizados al instante. Construida con Firebase Realtime y notificaciones push para mantener la conexión activa entre dos personas.',
        techSpec: {
          architecture: 'SPA de React con Vite y routing client-side (react-router-dom), con rewrites en Vercel para servir index.html.',
          frameworks: 'React 18 + Vite 5 (SPA, sin Next.js)',
          languages: 'TypeScript',
          auth: 'Firebase Auth con Google Sign-In (signInWithPopup / GoogleAuthProvider).',
          payments: 'No verificado — sin integración encontrada.',
          database: 'Firebase Firestore (dos bases: default y nexoidfirestore) con reglas propias, más Cloud Functions.',
          seo: 'No aplica — SPA privada, sin metadata dinámica ni sitemap.',
          hosting: 'Vercel para el frontend (SPA rewrite), Firebase (Firestore + Functions) para el backend.',
          other: 'Sincronización en tiempo real entre parejas vía Firestore onSnapshot (useCouple, useGoals, usePartnerProfile, useTasks), push notifications con Firebase Cloud Messaging (VAPID key), Tailwind CSS 3.4.',
        },
        caseStudy: {
          problem: 'Las parejas necesitaban una forma de compartir estado emocional y gestos de cariño en tiempo real, más allá de la mensajería genérica.',
          solution: 'App con sincronización instantánea de estado emocional, mensajes, necesidades y gestos de amor entre dos personas, con notificaciones push.',
          process: 'React + Vite (SPA) con Firebase Auth (Google Sign-In), Firestore con onSnapshot para tiempo real, Cloud Functions y Firebase Cloud Messaging para las push.',
          result: 'En construcción, con la sincronización en tiempo real ya funcionando como núcleo del producto.',
          learning: 'Diseñar hooks dedicados (useCouple, useGoals, usePartnerProfile, useTasks) sobre Firestore simplifica mantener sincronizado el estado entre dos usuarios sin repetir lógica.',
        },
      },
      en: {
        tagline: 'Real-time syncing app for couples.',
        description: 'Emotional state, messages, needs and love gestures synced instantly. Built with Firebase real-time sync and push notifications to keep the connection active between two people.',
        techSpec: {
          architecture: 'React SPA with Vite and client-side routing (react-router-dom), with Vercel rewrites to serve index.html.',
          frameworks: 'React 18 + Vite 5 (SPA, no Next.js)',
          languages: 'TypeScript',
          auth: 'Firebase Auth with Google Sign-In (signInWithPopup / GoogleAuthProvider).',
          payments: 'Not verified — no integration found.',
          database: 'Firebase Firestore (two databases: default and nexoidfirestore) with custom rules, plus Cloud Functions.',
          seo: 'Not applicable — private SPA, no dynamic metadata or sitemap.',
          hosting: 'Vercel for the frontend (SPA rewrite), Firebase (Firestore + Functions) for the backend.',
          other: 'Real-time sync between couples via Firestore onSnapshot (useCouple, useGoals, usePartnerProfile, useTasks), push notifications with Firebase Cloud Messaging (VAPID key), Tailwind CSS 3.4.',
        },
        caseStudy: {
          problem: 'Couples needed a way to share emotional state and gestures of affection in real time, beyond generic messaging.',
          solution: 'An app with instant syncing of emotional state, messages, needs and love gestures between two people, with push notifications.',
          process: 'React + Vite (SPA) with Firebase Auth (Google Sign-In), Firestore with onSnapshot for real-time sync, Cloud Functions and Firebase Cloud Messaging for push.',
          result: 'In progress, with real-time syncing already working as the core of the product.',
          learning: 'Designing dedicated hooks (useCouple, useGoals, usePartnerProfile, useTasks) over Firestore makes it simpler to keep two users’ state in sync without repeating logic.',
        },
      },
      pt: {
        tagline: 'App para casais com sincronização em tempo real.',
        description: 'Estado emocional, mensagens, necessidades e gestos de amor sincronizados instantaneamente. Construída com sincronização em tempo real do Firebase e notificações push para manter a conexão ativa entre duas pessoas.',
      },
      fr: {
        tagline: 'Application pour couples avec synchronisation en temps réel.',
        description: 'État émotionnel, messages, besoins et gestes d’amour synchronisés à l’instant. Construite avec la synchronisation en temps réel de Firebase et des notifications push pour garder la connexion active entre deux personnes.',
      },
      de: {
        tagline: 'App für Paare mit Echtzeit-Synchronisation.',
        description: 'Emotionaler Zustand, Nachrichten, Bedürfnisse und Liebesgesten in Echtzeit synchronisiert. Gebaut mit Firebase-Echtzeit-Sync und Push-Benachrichtigungen, um die Verbindung zwischen zwei Personen aktiv zu halten.',
      },
    },
  },
  {
    id: 'la-rodante-del-desierto',
    name: 'La Rodante del Desierto',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Producto 3D', 'Framer Motion', 'Next.js'],
    year: '2025',
    href: 'https://la-rodante-del-desierto.pages.dev',
    color: '#c8d94a',
    i18n: {
      es: {
        tagline: 'Landing para réplicas impresas en 3D de la RV de una serie de culto.',
        description: 'Sitio de venta para una réplica miniatura hecha a pedido, con pintura a mano y sin usar assets oficiales de la producción. Estética de laboratorio clandestino y desierto nocturno, con video y fotos de producto en cada sección.',
        techSpec: {
          architecture: 'Next.js 14 App Router con componentes de sección independientes (Hero, Offer, Story, Gallery, VideoSection, Specs, Highlights, FAQ, ContactForm, Footer). Sin rutas API implementadas.',
          frameworks: 'Next.js 14.2 (App Router), React 18.3',
          languages: 'TypeScript 5.6, Tailwind CSS 3.4',
          auth: 'No aplica — landing sin cuentas de usuario.',
          payments: 'Sin pasarela de pago integrada. Conversión vía WhatsApp (link directo) y formulario de contacto con react-hook-form + zod (el envío aún es simulado, pendiente de conectar a un endpoint propio).',
          database: 'No aplica — sin backend ni base de datos.',
          seo: 'Metadata completa en app/layout.tsx (title template, description, keywords, Open Graph, Twitter card, robots), app/robots.ts y app/sitemap.ts con la Metadata API de Next.js, más JSON-LD tipo Product con oferta en ARS.',
          hosting: 'Vercel (deploy por defecto, sin configuración custom).',
          other: 'Framer Motion, Radix UI (accordion para FAQ), lucide-react, fuentes vía next/font (Bebas Neue, Big Shoulders Stencil, Work Sans).',
        },
        caseStudy: {
          problem: 'Vender una réplica de colección hecha a pedido, sin usar assets oficiales de la serie, requería una landing que transmitiera calidad artesanal y evitara problemas de derechos.',
          solution: 'Sitio de venta con estética propia (laboratorio clandestino / desierto nocturno), video y fotos de producto, con conversión vía WhatsApp.',
          process: 'Next.js App Router con secciones independientes (Hero, Offer, Story, Gallery, VideoSection, Specs, Highlights, FAQ), SEO completo con JSON-LD tipo Product, formulario con react-hook-form + zod.',
          result: 'En producción, con SEO y metadata pensados para posicionar un producto de nicho en buscadores.',
          learning: 'El formulario de contacto quedó simulado a propósito hasta no tener un endpoint propio: mejor lanzar con WhatsApp funcionando que demorar el lanzamiento por un backend que todavía no hacía falta.',
        },
      },
      en: {
        tagline: '3D-printed replica landing page for a cult series’ RV.',
        description: 'Sales site for a made-to-order miniature replica, hand-painted and without using the production’s official assets. A clandestine-lab, night-desert aesthetic, with product video and photos in every section.',
        techSpec: {
          architecture: 'Next.js 14 App Router with independent section components (Hero, Offer, Story, Gallery, VideoSection, Specs, Highlights, FAQ, ContactForm, Footer). No API routes implemented.',
          frameworks: 'Next.js 14.2 (App Router), React 18.3',
          languages: 'TypeScript 5.6, Tailwind CSS 3.4',
          auth: 'Not applicable — landing page with no user accounts.',
          payments: 'No payment gateway integrated. Conversion via WhatsApp (direct link) and a contact form with react-hook-form + zod (submission is still simulated, pending connection to its own endpoint).',
          database: 'Not applicable — no backend or database.',
          seo: 'Full metadata in app/layout.tsx (title template, description, keywords, Open Graph, Twitter card, robots), app/robots.ts and app/sitemap.ts with the Next.js Metadata API, plus Product-type JSON-LD with an ARS offer.',
          hosting: 'Vercel (default deploy, no custom configuration).',
          other: 'Framer Motion, Radix UI (accordion for FAQ), lucide-react, fonts via next/font (Bebas Neue, Big Shoulders Stencil, Work Sans).',
        },
        caseStudy: {
          problem: 'Selling a made-to-order collector’s replica, without using the series’ official assets, required a landing page that conveyed craft quality and avoided rights issues.',
          solution: 'A sales site with its own aesthetic (clandestine lab / night desert), product video and photos, with conversion via WhatsApp.',
          process: 'Next.js App Router with independent sections (Hero, Offer, Story, Gallery, VideoSection, Specs, Highlights, FAQ), full SEO with Product-type JSON-LD, a form with react-hook-form + zod.',
          result: 'In production, with SEO and metadata designed to rank a niche product in search engines.',
          learning: 'The contact form was left simulated on purpose until there was a real endpoint: better to launch with WhatsApp working than delay launch for a backend that wasn’t needed yet.',
        },
      },
      pt: {
        tagline: 'Landing page para réplicas impressas em 3D da van de uma série cult.',
        description: 'Site de venda para uma réplica em miniatura feita sob encomenda, pintada à mão e sem usar assets oficiais da produção. Estética de laboratório clandestino e deserto noturno, com vídeo e fotos do produto em cada seção.',
      },
      fr: {
        tagline: 'Landing page pour des répliques imprimées en 3D du camping-car d’une série culte.',
        description: 'Site de vente pour une réplique miniature réalisée sur commande, peinte à la main et sans utiliser d’éléments officiels de la production. Esthétique de laboratoire clandestin et désert nocturne, avec vidéo et photos du produit dans chaque section.',
      },
      de: {
        tagline: 'Landingpage für 3D-gedruckte Nachbildungen des Wohnmobils einer Kultserie.',
        description: 'Verkaufsseite für eine handgefertigte Miniatur-Nachbildung auf Bestellung, handbemalt und ohne offizielle Assets der Produktion. Ästhetik eines geheimen Labors in der nächtlichen Wüste, mit Produktvideo und -fotos in jedem Abschnitt.',
      },
    },
  },
  {
    id: 'aquapro-studio',
    name: 'AquaPro Studio',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Detailing', 'Showcase 3D', 'Estética Vehicular'],
    year: '2026',
    href: 'https://aquapro-studio.pages.dev',
    color: '#06b6d4',
    i18n: {
      es: {
        tagline: 'Landing page inmersiva para estudio de detailing vehicular.',
        description: 'Experiencia web visual para estudio de estética automotriz, tratamiento cerámico y protección PPF con comparativas interactiva de resultados antes/después.',
      },
      en: {
        tagline: 'Immersive landing page for auto detailing studio.',
        description: 'Visual web experience for automotive detailing studio, ceramic coating, and PPF protection with interactive before/after result comparisons.',
      },
      pt: {
        tagline: 'Landing page imersiva para estúdio de estética automotiva.',
        description: 'Experiência web visual para estúdio de detailing com comparativos antes/depois.',
      },
      fr: {
        tagline: 'Landing page immersive pour studio de detailing automobile.',
        description: 'Expérience web visuelle pour studio de préparation esthétique automobile.',
      },
      de: {
        tagline: 'Immersive Landingpage für ein Fahrzeugaufbereitungs-Studio.',
        description: 'Visuelles Web-Erlebnis für Auto-Detailing und Keramikversiegelung.',
      },
    },
  },
  {
    id: 'aura-estetica',
    name: 'Aura Estética',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Next.js', 'Estética', 'Turnos', 'Salud'],
    year: '2026',
    href: 'https://aura-estetica-landing.pages.dev',
    color: '#f472b6',
    i18n: {
      es: {
        tagline: 'Landing de conversión para centro de medicina estética.',
        description: 'Catálogo de tratamientos faciales y corporales, tecnología láser, testimonios reales y reserva directa de consultas.',
      },
      en: {
        tagline: 'Conversion landing page for medical aesthetics center.',
        description: 'Catalog of facial and body treatments, laser technology showcase, customer testimonials, and direct consultation booking.',
      },
      pt: {
        tagline: 'Landing de conversão para centro de medicina estética.',
        description: 'Catálogo de tratamentos faciais e corporais e agendamento de consultas.',
      },
      fr: {
        tagline: 'Landing page de conversion pour centre de médecine esthétique.',
        description: 'Catalogue de soins visages et corps et prise de rendez-vous directe.',
      },
      de: {
        tagline: 'Konversionsstarke Landingpage für ein Ästhetikzentrum.',
        description: 'Übersicht über Gesichts- und Körperbehandlungen mit direkter Buchung.',
      },
    },
  },
  {
    id: 'aura-farm',
    name: 'Aura Farm',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['E-commerce', 'Cosmética Natural', 'Next.js', 'Salud'],
    year: '2026',
    href: 'https://aura-farm-3ke.pages.dev',
    color: '#10b981',
    i18n: {
      es: {
        tagline: 'Plataforma web de bienestar y productos dermo-farmacéuticos.',
        description: 'E-commerce especializado en productos de cuidado personal, dermo-cosmética y suplementos con asesoramiento en línea.',
      },
      en: {
        tagline: 'Web platform for wellness and dermo-pharmaceutical products.',
        description: 'Specialized e-commerce for skincare, dermo-cosmetics, and health supplements with online consultation support.',
      },
      pt: {
        tagline: 'Plataforma web de bem-estar e produtos dermo-farmacêuticos.',
        description: 'E-commerce especializado em produtos de cuidados pessoais e dermo-cosmética.',
      },
      fr: {
        tagline: 'Plateforme web de bien-être et de produits dermo-pharmaceutiques.',
        description: 'E-commerce spécialisé dans les soins de la peau et les compléments de santé.',
      },
      de: {
        tagline: 'Web-Plattform für Wellness- und Dermo-Pharmazie-Produkte.',
        description: 'Spezialisierter Online-Shop für Hautpflege und Gesundheitsprodukte.',
      },
    },
  },
  {
    id: 'aire-y-luz-arquitectura',
    name: 'Aire y Luz Arquitectura',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Arquitectura', 'Minimalista', 'Portfolio'],
    year: '2026',
    href: 'https://aire-y-luz-arquitectura.pages.dev',
    color: '#f59e0b',
    i18n: {
      es: {
        tagline: 'Sitio institucional y portafolio para estudio de arquitectura.',
        description: 'Diseño elegante y minimalista centrado en obras residenciales y comerciales, tipografía limpia y galerías de proyectos en alta definición.',
      },
      en: {
        tagline: 'Institutional website and portfolio for architecture studio.',
        description: 'Elegant and minimalist design focused on residential and commercial works, clean typography, and high-definition project galleries.',
      },
      pt: {
        tagline: 'Site institucional e portfólio para estúdio de arquitetura.',
        description: 'Design elegante e minimalista focado em obras residenciais e comerciais.',
      },
      fr: {
        tagline: 'Site institutionnel et portfolio pour studio d’architecture.',
        description: 'Design élégant et minimaliste axé sur les projets résidentiels et commerciaux.',
      },
      de: {
        tagline: 'Institutionelle Website und Portfolio für ein Architekturbüro.',
        description: 'Elegantes und minimalistisches Design mit Fokus auf Wohn- und Gewerbeprojekte.',
      },
    },
  },
  {
    id: 'crdecoradores',
    name: 'CR Decoradores',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Decoración', 'Cortinados', 'Hogar'],
    year: '2026',
    href: 'https://crdecoradores.pages.dev',
    color: '#14b8a6',
    i18n: {
      es: {
        tagline: 'Sitio institucional para empresa de decoración y cortinajes.',
        description: 'Presentación de servicios de confección de cortinas, roller blackout, sistemas motorizados y ambientación de espacios.',
      },
      en: {
        tagline: 'Institutional website for interior decoration and curtains company.',
        description: 'Presentation of custom curtain manufacturing, blackout rollers, motorized systems, and space styling.',
      },
      pt: {
        tagline: 'Site institucional para empresa de decoração e cortinas.',
        description: 'Apresentação de serviços de confecção de cortinas, blackout e sistemas motorizados.',
      },
      fr: {
        tagline: 'Site institutionnel pour entreprise de décoration et voilages.',
        description: 'Présentation des services de confection de rideaux, stores occultants et systèmes motorisés.',
      },
      de: {
        tagline: 'Institutionelle Website für ein Dekoration- und Vorhangunternehmen.',
        description: 'Präsentation von maßgefertigten Vorhängen, Blackout-Rollos und motorisierten Systemen.',
      },
    },
  },
  {
    id: 'dvamoblamientos',
    name: 'DVA Moblamientos',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Cocinas', 'Muebles', 'Diseño'],
    year: '2026',
    href: 'https://dvamoblamientos.pages.dev',
    color: '#3b82f6',
    i18n: {
      es: {
        tagline: 'Amoblamientos de cocina y mobiliario para el hogar.',
        description: 'Galería de proyectos de cocina terminados, herrajes de última generación, acabados en melamina y cotización a medida.',
      },
      en: {
        tagline: 'Kitchen furniture and custom home furnishings.',
        description: 'Gallery of completed kitchen projects, next-gen hardware, melamine finishes, and custom quoting.',
      },
      pt: {
        tagline: 'Móveis de cozinha e móveis para toda a casa.',
        description: 'Galeria de projetos de cozinha concluídos e orçamento sob medida.',
      },
      fr: {
        tagline: 'Mobilier de cuisine et aménagement pour la maison.',
        description: 'Galerie de projets de cuisine réalisés et devis sur mesure.',
      },
      de: {
        tagline: 'Küchenmöbel und maßgefertigte Inneneinrichtung.',
        description: 'Galerie fertiggestellter Küchenprojekte und individuelle Angebote.',
      },
    },
  },
  {
    id: 'orimar-concepto',
    name: 'Orimar Concepto',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Diseño', 'Muebles', 'Concepto'],
    year: '2026',
    href: 'https://orimar-concepto.pages.dev',
    color: '#eab308',
    i18n: {
      es: {
        tagline: 'Showcase de mobiliario y concepto de diseño de autor.',
        description: 'Sitio editorial para marca de diseño con piezas exclusivas, materiales nobles y atención a los detalles arquitectónicos.',
      },
      en: {
        tagline: 'Showcase of bespoke furniture and design concept.',
        description: 'Editorial website for design brand featuring exclusive pieces, noble materials, and attention to architectural details.',
      },
      pt: {
        tagline: 'Showcase de mobiliário e conceito de design autoral.',
        description: 'Site editorial para marca de design com peças exclusivas e materiais nobres.',
      },
      fr: {
        tagline: 'Vitrines de mobilier et concept de design sur mesure.',
        description: 'Site éditorial pour marque de design présentant des pièces exclusives.',
      },
      de: {
        tagline: 'Showcase für Designermöbel und Wohnkonzepte.',
        description: 'Redaktionelle Website für eine Designmarke mit exklusiven Einzelstücken.',
      },
    },
  },
  {
    id: 'duplack',
    name: 'Duplack',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Placards', 'Muebles a Medida'],
    year: '2026',
    href: 'https://duplack.pages.dev',
    color: '#64748b',
    i18n: {
      es: {
        tagline: 'Presentación de placards y vestidores a medida.',
        description: 'Sitio enfocado en la exhibición de muebles funcionales, optimización de espacios, organizadores interiores y cotizador rápido.',
      },
      en: {
        tagline: 'Custom closets and wardrobe presentation site.',
        description: 'Website focused on displaying functional furniture, space optimization, interior organizers, and quick quotes.',
      },
      pt: {
        tagline: 'Apresentação de armários e closets sob medida.',
        description: 'Site focado na exibição de móveis funcionais e otimização de espaços.',
      },
      fr: {
        tagline: 'Présentation de placards et dressings sur mesure.',
        description: 'Site axé sur la présentation de meubles fonctionnels et l’optimisation de l’espace.',
      },
      de: {
        tagline: 'Präsentation von maßgefertigten Kleiderschränken und Ankleiden.',
        description: 'Website zur Präsentation funktionaler Möbel und Raumoptimierung.',
      },
    },
  },
  {
    id: 'modo-living',
    name: 'Modo Living',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Muebles', 'Deco', 'Diseño'],
    year: '2026',
    href: 'https://modo-living.pages.dev',
    color: '#a855f7',
    i18n: {
      es: {
        tagline: 'Landing de exhibición de muebles y diseño de interiores.',
        description: 'Muestrario digital de sillones, mesas y equipamiento de diseño para livings con asesoramiento personalizado por WhatsApp.',
      },
      en: {
        tagline: 'Furniture showcase and interior design landing page.',
        description: 'Digital catalog for sofas, tables, and living room design furniture with personalized WhatsApp assistance.',
      },
      pt: {
        tagline: 'Landing de exibição de móveis e design de interiores.',
        description: 'Catálogo digital de sofás, mesas e móveis para sala de estar.',
      },
      fr: {
        tagline: 'Landing d’exposition de meubles et aménagement d’intérieur.',
        description: 'Catalogue numérique de canapés, tables et mobilier pour le salon.',
      },
      de: {
        tagline: 'Möbel-Showcase und Landingpage für Innenarchitektur.',
        description: 'Digitaler Katalog für Sofas, Tische und Wohnzimmermöbel.',
      },
    },
  },
  {
    id: 'don-lorenzo-panaderia',
    name: 'Don Lorenzo Panadería',
    statusKey: 'production',
    statusDot: 'var(--color-accent)',
    tags: ['Landing', 'Gastronomía', 'Branding', 'Artesanal'],
    year: '2026',
    href: 'https://don-lorenzo-panaderia.pages.dev',
    color: '#d97706',
    i18n: {
      es: {
        tagline: 'Sitio de presentación para panadería y confitería artesanal.',
        description: 'Landing cálida que destaca la tradición de masa madre, productos horneados diarios, menú de cafetería y ubicación con mapa interactivo.',
      },
      en: {
        tagline: 'Presentation site for artisanal bakery and pastry shop.',
        description: 'Warm landing page highlighting sourdough tradition, fresh daily baked goods, coffee menu, and interactive location map.',
      },
      pt: {
        tagline: 'Site de apresentação para padaria e confeitaria artesanal.',
        description: 'Landing calorosa que destaca produtos frescos do dia e tradição artesanal.',
      },
      fr: {
        tagline: 'Site de présentation pour boulangerie et pâtisserie artisanale.',
        description: 'Landing chaleureuse mettant en valeur la tradition du pain au levain et des produits frais.',
      },
      de: {
        tagline: 'Präsentationsseite für eine handwerkliche Bäckerei und Konditorei.',
        description: 'Warme Landingpage, die Sauerteigtradition und frische Backwaren hervorhebt.',
      },
    },
  }
]
