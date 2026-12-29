import type { Project } from './types';

const published: Project[] = [
  {
    slug: 'qrono',
    published: true,
    title: { es: 'Qrono, checador de asistencia', en: 'Qrono, attendance clock' },
    summary: {
      es: 'Registro de jornada para equipos pequeños con QR temporal, quiosco con PIN y revisión de incidencias.',
      en: 'Time tracking for small teams with short-lived QR codes, a PIN kiosk and incident review.',
    },
    status: 'live',
    period: '2026',
    context: { es: 'Proyecto personal', en: 'Personal project' },
    stack: ['React', 'TypeScript', 'PostgreSQL', 'Supabase', 'Playwright'],
    problem: {
      es: 'Las pymes suelen llevar la asistencia en papel o en hojas de cálculo. Es fácil perder un registro y difícil saber quién corrigió qué.',
      en: 'Small companies often track attendance on paper or spreadsheets. Records get lost and it is hard to tell who corrected what.',
    },
    contribution: {
      es: 'Diseñé y desarrollé la aplicación completa: interfaz, modelo de datos, permisos, funciones del servidor, pruebas y despliegue.',
      en: 'I designed and built the whole application: interface, data model, permissions, server functions, tests and deployment.',
    },
    architecture: {
      es: 'PWA en React y TypeScript. Supabase aporta autenticación y PostgreSQL con reglas por fila; las Edge Functions validan el QR y registran cada marca.',
      en: 'React and TypeScript PWA. Supabase provides authentication and PostgreSQL with row-level rules; Edge Functions validate the QR and record each entry.',
    },
    decisions: [
      {
        es: 'La hora siempre la fija PostgreSQL, nunca el teléfono de la persona.',
        en: 'PostgreSQL always sets the time, never the person’s phone.',
      },
      {
        es: 'Las marcas no se editan: una corrección es un registro nuevo que conserva el original.',
        en: 'Entries are never edited: a correction is a new record that keeps the original.',
      },
      {
        es: 'Sin biometría ni ubicación. Se piden solo los datos necesarios.',
        en: 'No biometrics and no location. It only asks for the data it needs.',
      },
    ],
    result: {
      es: 'Versión publicada en qrono.pages.dev con pruebas de negocio, de base de datos y de navegador en el repositorio.',
      en: 'Published at qrono.pages.dev, with business, database and browser tests in the repository.',
    },
    limits: {
      es: 'No calcula nómina ni horas extra y no certifica cumplimiento legal. Falta validar cámara e instalación en más dispositivos reales.',
      en: 'It does not calculate payroll or overtime and does not certify legal compliance. Camera and install still need checks on more real devices.',
    },
    flow: {
      alt: {
        es: 'Flujo de Qrono: el quiosco muestra un QR temporal, la persona lo escanea, el servidor valida y guarda la marca, y administración revisa las incidencias.',
        en: 'Qrono flow: the kiosk shows a short-lived QR, the person scans it, the server validates and stores the entry, and an administrator reviews incidents.',
      },
      nodes: [
        { id: 'k', label: { es: 'Quiosco con QR', en: 'QR kiosk' }, x: 70, y: 50, tone: 'amber' },
        { id: 'p', label: { es: 'Teléfono', en: 'Phone' }, x: 230, y: 50 },
        { id: 's', label: { es: 'Función del servidor', en: 'Server function' }, x: 400, y: 50, tone: 'mint' },
        { id: 'd', label: { es: 'PostgreSQL', en: 'PostgreSQL' }, x: 400, y: 150, tone: 'mint' },
        { id: 'i', label: { es: 'Incidencia', en: 'Incident' }, x: 230, y: 150 },
        { id: 'a', label: { es: 'Administración', en: 'Administrator' }, x: 70, y: 150, tone: 'coral' },
      ],
      edges: [
        { from: 'k', to: 'p' },
        { from: 'p', to: 's' },
        { from: 's', to: 'd' },
        { from: 'p', to: 'i' },
        { from: 'i', to: 'a' },
        { from: 'i', to: 'd' },
      ],
    },
    demo: 'attendance',
    links: [
      { label: { es: 'Abrir Qrono', en: 'Open Qrono' }, url: 'https://qrono.pages.dev' },
      { label: { es: 'Ver código', en: 'View code' }, url: 'https://github.com/josuetrujillo-vr/qrono' },
    ],
  },
  {
    slug: 'odoo-plm-kicad',
    published: true,
    title: { es: 'Odoo PLM y KiCad', en: 'Odoo PLM and KiCad' },
    summary: {
      es: 'Conexión entre el diseño electrónico y el ERP para gestionar listas de materiales y sus cambios.',
      en: 'A link between electronic design and the ERP to manage bills of materials and their changes.',
    },
    status: 'prototype',
    period: '2026',
    context: { es: 'Electronic Cats', en: 'Electronic Cats' },
    stack: ['Odoo', 'Python', 'PostgreSQL', 'Docker', 'KiCad'],
    problem: {
      es: 'La lista de materiales nace en el diseño de la placa, pero compras e inventario trabajan en el ERP. Copiarla a mano rompe la trazabilidad.',
      en: 'The bill of materials starts in the board design, while purchasing and inventory work in the ERP. Copying it by hand breaks traceability.',
    },
    contribution: {
      es: 'Personalizo Odoo 18 Community y trabajo en la integración de conceptos PLM con KiCad para listas de materiales y cambios de ingeniería.',
      en: 'I customize Odoo 18 Community and work on bringing PLM concepts and KiCad together for bills of materials and engineering changes.',
    },
    architecture: {
      es: 'Módulos de Odoo en Python sobre PostgreSQL, con entornos en Docker. KiCad es el origen de la lista de materiales.',
      en: 'Python modules for Odoo on PostgreSQL, with Docker environments. KiCad is the source of the bill of materials.',
    },
    decisions: [
      {
        es: 'El diseño es la fuente de la lista; el ERP conserva cada revisión.',
        en: 'The design is the source of the list; the ERP keeps every revision.',
      },
      {
        es: 'Extender Odoo con módulos en lugar de modificar su núcleo.',
        en: 'Extend Odoo with modules instead of changing its core.',
      },
    ],
    result: {
      es: 'Trabajo en curso dentro de la empresa. El código y los datos son internos, por eso aquí solo se describe el flujo.',
      en: 'Ongoing work inside the company. Code and data are internal, so only the flow is described here.',
    },
    limits: null,
    flow: {
      alt: {
        es: 'Flujo: KiCad genera la lista de materiales, el módulo de Odoo la registra como revisión y de ahí la usan inventario y compras.',
        en: 'Flow: KiCad produces the bill of materials, the Odoo module stores it as a revision, and inventory and purchasing use it.',
      },
      nodes: [
        { id: 'k', label: { es: 'Diseño en KiCad', en: 'KiCad design' }, x: 70, y: 100, tone: 'amber' },
        { id: 'b', label: { es: 'Lista de materiales', en: 'Bill of materials' }, x: 235, y: 100 },
        { id: 'o', label: { es: 'Revisión en Odoo', en: 'Odoo revision' }, x: 400, y: 100, tone: 'mint' },
        { id: 'i', label: { es: 'Inventario', en: 'Inventory' }, x: 400, y: 30 },
        { id: 'c', label: { es: 'Compras', en: 'Purchasing' }, x: 400, y: 170 },
      ],
      edges: [
        { from: 'k', to: 'b' },
        { from: 'b', to: 'o' },
        { from: 'o', to: 'i' },
        { from: 'o', to: 'c' },
      ],
    },
    demo: null,
    links: [],
  },
  {
    slug: 'portal-utr',
    published: true,
    title: { es: 'Sitio web de la UT El Retoño', en: 'UT El Retoño website' },
    summary: {
      es: 'Componentes reutilizables y adaptables para el sitio oficial de la universidad.',
      en: 'Reusable, responsive components for the university’s official website.',
    },
    status: 'done',
    period: '2025 – 2026',
    context: { es: 'Universidad Tecnológica El Retoño', en: 'Universidad Tecnológica El Retoño' },
    stack: ['Astro', 'React', 'Tailwind CSS', 'JavaScript'],
    problem: {
      es: 'Un sitio con mucha información académica necesita verse consistente y funcionar bien desde cualquier dispositivo.',
      en: 'A site with a lot of academic information needs to stay consistent and work well on any device.',
    },
    contribution: {
      es: 'Desarrollé componentes de interfaz y mejoras de rendimiento, en colaboración con diseño y backend bajo SCRUM.',
      en: 'I built interface components and performance improvements, working with design and backend under SCRUM.',
    },
    architecture: {
      es: 'Páginas en Astro con componentes de React donde hace falta interacción, y estilos con Tailwind CSS.',
      en: 'Astro pages with React components where interaction is needed, styled with Tailwind CSS.',
    },
    decisions: [
      {
        es: 'Componentes pequeños y compartidos para mantener la misma apariencia en todo el sitio.',
        en: 'Small shared components to keep the same look across the site.',
      },
      {
        es: 'JavaScript solo en las partes interactivas.',
        en: 'JavaScript only in the interactive parts.',
      },
    ],
    result: {
      es: 'Participación completada de agosto de 2025 a mayo de 2026 como parte de la educación dual.',
      en: 'Completed participation from August 2025 to May 2026 as part of a dual education programme.',
    },
    limits: null,
    flow: {
      alt: {
        es: 'Estructura: contenido y componentes compartidos se unen en páginas de Astro que el navegador recibe como HTML.',
        en: 'Structure: content and shared components come together in Astro pages that the browser receives as HTML.',
      },
      nodes: [
        { id: 'c', label: { es: 'Contenido', en: 'Content' }, x: 75, y: 50 },
        { id: 'r', label: { es: 'Componentes', en: 'Components' }, x: 75, y: 150, tone: 'coral' },
        { id: 'a', label: { es: 'Páginas Astro', en: 'Astro pages' }, x: 240, y: 100, tone: 'mint' },
        { id: 'b', label: { es: 'Navegador', en: 'Browser' }, x: 400, y: 100 },
      ],
      edges: [
        { from: 'c', to: 'a' },
        { from: 'r', to: 'a' },
        { from: 'a', to: 'b' },
      ],
    },
    demo: null,
    links: [],
  },
  {
    slug: 'gestion-juridica',
    published: true,
    title: { es: 'Gestión jurídica digital', en: 'Digital legal management' },
    summary: {
      es: 'Registro y consulta de expedientes, usuarios y reportes PDF para una institución pública.',
      en: 'Case records, users and PDF reports for a public institution.',
    },
    status: 'done',
    period: '2024',
    context: { es: 'DIF Estatal de Aguascalientes', en: 'DIF Estatal de Aguascalientes' },
    stack: ['PHP', 'JavaScript', 'SQL Server'],
    problem: {
      es: 'Los expedientes necesitaban un lugar único donde registrarlos, encontrarlos y darles seguimiento.',
      en: 'Case files needed a single place to be recorded, found and followed up.',
    },
    contribution: {
      es: 'Diseñé el sistema y desarrollé los módulos de registro, consulta, usuarios y reportes.',
      en: 'I designed the system and built the modules for records, search, users and reports.',
    },
    architecture: {
      es: 'Aplicación web en PHP y JavaScript con base de datos SQL Server 2012.',
      en: 'PHP and JavaScript web application with a SQL Server 2012 database.',
    },
    decisions: [
      {
        es: 'Generar los reportes PDF desde los mismos datos del expediente para no capturarlos dos veces.',
        en: 'Generate PDF reports from the same case data so nothing is typed twice.',
      },
    ],
    result: {
      es: 'Sistema desarrollado entre agosto y diciembre de 2024. Los datos son confidenciales y no se muestran.',
      en: 'System developed between August and December 2024. Its data is confidential and is not shown.',
    },
    limits: null,
    flow: {
      alt: {
        es: 'Flujo: se registra un expediente, se consulta y se le da seguimiento, y de ahí se genera el reporte PDF.',
        en: 'Flow: a case is recorded, searched and followed up, and a PDF report is generated from it.',
      },
      nodes: [
        { id: 'r', label: { es: 'Registro', en: 'Record' }, x: 70, y: 100, tone: 'coral' },
        { id: 'd', label: { es: 'SQL Server', en: 'SQL Server' }, x: 235, y: 100, tone: 'mint' },
        { id: 'c', label: { es: 'Consulta', en: 'Search' }, x: 400, y: 50 },
        { id: 'p', label: { es: 'Reporte PDF', en: 'PDF report' }, x: 400, y: 150, tone: 'amber' },
      ],
      edges: [
        { from: 'r', to: 'd' },
        { from: 'd', to: 'c' },
        { from: 'd', to: 'p' },
      ],
    },
    demo: null,
    links: [],
  },
  {
    slug: 'mole',
    published: true,
    title: { es: 'Mole, asistente para Odoo', en: 'Mole, an assistant for Odoo' },
    summary: {
      es: 'Chat dentro de Odoo 18 para consultar vacaciones y existencias con un modelo local.',
      en: 'A chat inside Odoo 18 to check vacation balances and stock using a local model.',
    },
    status: 'prototype',
    period: '2026',
    context: { es: 'Proyecto personal', en: 'Personal project' },
    stack: ['Odoo', 'Python', 'PostgreSQL'],
    problem: {
      es: 'Consultar un saldo o una existencia obliga a navegar varios menús del ERP.',
      en: 'Checking a balance or a stock level means going through several ERP menus.',
    },
    contribution: {
      es: 'Desarrollé los módulos de Odoo, el control de acceso y la interpretación de preguntas en español e inglés.',
      en: 'I built the Odoo modules, the access control and the parsing of questions in Spanish and English.',
    },
    architecture: {
      es: 'Módulos separados por área sobre Discuss. El modelo local clasifica la intención; las cifras siempre salen de Odoo.',
      en: 'Separate modules per area on top of Discuss. The local model classifies intent; figures always come from Odoo.',
    },
    decisions: [
      {
        es: 'El modelo nunca ejecuta código ni SQL: solo elige entre capacidades registradas.',
        en: 'The model never runs code or SQL: it only picks from registered capabilities.',
      },
      {
        es: 'Mover inventario exige una confirmación explícita.',
        en: 'Moving stock requires explicit confirmation.',
      },
    ],
    result: {
      es: 'Prototipo con código público. No está validado para producción.',
      en: 'Prototype with public code. It is not validated for production.',
    },
    limits: {
      es: 'Puede rechazar preguntas válidas con frases ambiguas.',
      en: 'It may reject valid questions when the wording is ambiguous.',
    },
    flow: {
      alt: {
        es: 'Flujo: la pregunta llega al chat, un modelo local reconoce la intención, se revisan permisos y Odoo entrega el dato.',
        en: 'Flow: the question reaches the chat, a local model detects the intent, permissions are checked and Odoo returns the data.',
      },
      nodes: [
        { id: 'q', label: { es: 'Pregunta', en: 'Question' }, x: 65, y: 100, tone: 'coral' },
        { id: 'm', label: { es: 'Intención local', en: 'Local intent' }, x: 200, y: 100 },
        { id: 'p', label: { es: 'Permisos', en: 'Permissions' }, x: 325, y: 100, tone: 'amber' },
        { id: 'o', label: { es: 'Datos de Odoo', en: 'Odoo data' }, x: 430, y: 40, tone: 'mint' },
      ],
      edges: [
        { from: 'q', to: 'm' },
        { from: 'm', to: 'p' },
        { from: 'p', to: 'o' },
      ],
    },
    demo: null,
    links: [{ label: { es: 'Ver código', en: 'View code' }, url: 'https://github.com/josuetrujillo-vr/Odoo-MoleBot' }],
  },
  {
    slug: 'vr-shooter',
    published: true,
    title: { es: 'Shooter de realidad virtual', en: 'Virtual reality shooter' },
    summary: {
      es: 'Experiencia para Quest 3 con objetivos, colisiones y puntos de vida.',
      en: 'A Quest 3 experience with targets, collisions and life points.',
    },
    status: 'prototype',
    period: null,
    context: { es: 'Proyecto personal', en: 'Personal project' },
    stack: ['A-Frame', 'JavaScript', 'WebVR'],
    problem: {
      es: 'Quería entender cómo cambia una interfaz cuando se usa con las manos y no con un ratón.',
      en: 'I wanted to understand how an interface changes when you use your hands instead of a mouse.',
    },
    contribution: {
      es: 'Programé objetivos, puntos de vida, movimiento, colisiones y disparo con los controles del visor.',
      en: 'I programmed targets, life points, movement, collisions and shooting with the headset controllers.',
    },
    architecture: {
      es: 'Escena en A-Frame que corre en el navegador del visor, sin instalar una aplicación.',
      en: 'An A-Frame scene that runs in the headset browser, with nothing to install.',
    },
    decisions: [
      {
        es: 'Usar la web para poder probar cambios en el visor al instante.',
        en: 'Use the web so changes can be tested on the headset right away.',
      },
    ],
    result: { es: 'Prototipo jugable en Quest 3.', en: 'Playable prototype on Quest 3.' },
    limits: null,
    flow: null,
    demo: null,
    links: [],
  },
  {
    slug: 'castbridge',
    published: true,
    title: { es: 'CastBridge para Android', en: 'CastBridge for Android' },
    summary: {
      es: 'Envía archivos o la pantalla del teléfono a la tele, sin cuentas ni anuncios.',
      en: 'Sends files or the phone screen to a TV, with no accounts and no ads.',
    },
    status: 'prototype',
    period: '2026',
    context: { es: 'Proyecto personal', en: 'Personal project' },
    stack: ['Java', 'Android'],
    problem: {
      es: 'Muchas apps para transmitir a la tele piden cuenta, muestran anuncios o suben contenido a un servidor.',
      en: 'Many casting apps ask for an account, show ads or upload content to a server.',
    },
    contribution: {
      es: 'Desarrollé la app, el servidor local de medios y los receptores experimentales.',
      en: 'I built the app, the local media server and the experimental receivers.',
    },
    architecture: {
      es: 'El teléfono publica el contenido en la red local y la tele lo reproduce. Usa Google Cast cuando está disponible.',
      en: 'The phone serves the content on the local network and the TV plays it. It uses Google Cast when available.',
    },
    decisions: [
      {
        es: 'Todo ocurre en la red local: no hay servidor propio en internet.',
        en: 'Everything happens on the local network: there is no internet server.',
      },
    ],
    result: {
      es: 'Prototipo con código público y pruebas automáticas.',
      en: 'Prototype with public code and automated tests.',
    },
    limits: {
      es: 'Falta validar la compatibilidad con más televisores.',
      en: 'Compatibility with more TVs still needs to be validated.',
    },
    flow: null,
    demo: null,
    links: [
      { label: { es: 'Ver código', en: 'View code' }, url: 'https://github.com/josuetrujillo-vr/castbridge-android' },
    ],
  },
  {
    slug: 'portafolio',
    published: true,
    title: { es: 'Este portafolio', en: 'This portfolio' },
    summary: {
      es: 'Una habitación 3D que se conecta con un escritorio web de nueve aplicaciones.',
      en: 'A 3D room connected to a web desktop with nine applications.',
    },
    status: 'done',
    period: '2026',
    context: { es: 'Proyecto personal', en: 'Personal project' },
    stack: ['Astro', 'React', 'TypeScript', 'Three.js', 'Playwright'],
    problem: {
      es: 'Quería un portafolio con personalidad que no hiciera esperar a quien solo busca el CV.',
      en: 'I wanted a portfolio with personality that never makes someone wait when they only need the résumé.',
    },
    contribution: {
      es: 'Definí el concepto, los dos espacios, el personaje y las reglas de interacción.',
      en: 'I defined the concept, the two spaces, the character and the interaction rules.',
    },
    architecture: {
      es: 'Sitio estático en Astro. El escritorio es React con estado compartido en Zustand; el motor 3D se descarga solo si eliges explorar.',
      en: 'Static Astro site. The desktop is React with shared state in Zustand; the 3D engine only downloads if you choose to explore.',
    },
    decisions: [
      {
        es: 'La pantalla del monitor es un dibujo ligero del estado de las ventanas, no una segunda copia del escritorio.',
        en: 'The monitor screen is a light drawing of the window state, not a second copy of the desktop.',
      },
      {
        es: 'La vista rápida es HTML sin JavaScript y usa el mismo contenido.',
        en: 'The quick view is plain HTML without JavaScript and uses the same content.',
      },
      {
        es: 'La habitación y el personaje se generan con código, sin modelos de terceros.',
        en: 'The room and the character are generated with code, with no third-party models.',
      },
    ],
    result: {
      es: 'Es el sitio que estás viendo: puedes comprobar cada función aquí mismo.',
      en: 'It is the site you are looking at: you can check every feature right here.',
    },
    limits: null,
    flow: {
      alt: {
        es: 'Estructura: el mismo contenido alimenta la habitación, el escritorio y la vista rápida.',
        en: 'Structure: the same content feeds the room, the desktop and the quick view.',
      },
      nodes: [
        { id: 'c', label: { es: 'Contenido', en: 'Content' }, x: 70, y: 100, tone: 'amber' },
        { id: 's', label: { es: 'Estado compartido', en: 'Shared state' }, x: 235, y: 65, tone: 'mint' },
        { id: 'r', label: { es: 'Habitación 3D', en: '3D room' }, x: 400, y: 30, tone: 'coral' },
        { id: 'w', label: { es: 'WaifuOS', en: 'WaifuOS' }, x: 400, y: 100, tone: 'coral' },
        { id: 'q', label: { es: 'Vista rápida', en: 'Quick view' }, x: 400, y: 170 },
      ],
      edges: [
        { from: 'c', to: 's' },
        { from: 's', to: 'r' },
        { from: 's', to: 'w' },
        { from: 'c', to: 'q' },
      ],
    },
    demo: null,
    links: [],
  },
];

/** src/drafts es opcional y local: git la ignora y solo se lee con SHOW_DRAFTS=1. */
const drafts = __DRAFTS__ ? Object.values(import.meta.glob<{ draftProjects: Project[] }>('../drafts/projects.ts', { eager: true })).flatMap((m) => m.draftProjects) : [];

export const projects: Project[] = [...published, ...drafts].filter(
  (p) => p.published || __DRAFTS__,
);

export const projectBySlug = (slug: string | null | undefined) => projects.find((p) => p.slug === slug) ?? null;
export const allStacks = [...new Set(projects.flatMap((p) => p.stack))].sort((a, b) => a.localeCompare(b));
