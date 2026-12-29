import type { Lang } from './types';

const es = {
  // Navegación común
  projects: 'Proyectos', cv: 'CV', quickView: 'Vista rápida', skipContent: 'Saltar al contenido', mainNav: 'Accesos directos',
  explore: 'Explorar habitación', enter: 'Entrar a WaifuOS', close: 'Cerrar', cancel: 'Cancelar', back: 'Volver', newTab: '(abre otra pestaña)',
  // Habitación
  roomRegion: 'Habitación', posterAlt: 'Estudio de programación de noche: Nami escribe frente a un monitor iluminado mientras llueve en Aguascalientes.',
  loadingRoom: 'Preparando la habitación…', loadingSlow: 'Está tardando más de lo normal.', continue2d: 'Continuar en 2D', cancelLoad: 'Cancelar carga',
  askMonitor: '¿Quieres ver en qué trabaja Josué?', resetView: 'Restablecer vista', objects: 'Objetos de la habitación', objectsShort: 'Objetos', hideObjects: 'Ocultar lista',
  dragHint: 'Arrastra para mirar alrededor y usa la rueda para acercarte. Elige un objeto para abrirlo.', dragHintTouch: 'Desliza para mirar alrededor y pellizca para acercarte. Toca un objeto para abrirlo.',
  zoom: 'Zoom', zoomIn: 'Acercar', zoomOut: 'Alejar', enterMonitor: 'Ver el monitor', gotIt: 'Entendido',
  roomFallbackTitle: 'La habitación 3D no está disponible en este dispositivo', roomFallbackText: 'Puedes abrir lo mismo desde aquí o entrar directamente al escritorio.', retry3d: 'Reintentar',
  roomBack: 'Has vuelto a la habitación', desktopReady: 'Escritorio WaifuOS', transitionTo: 'Entrando al monitor', pressEsc: 'Escape para volver',
  namiMenuTitle: 'Nami', namiMenuText: 'Te muestro dónde está cada cosa.', namiMore: 'Ver más', catPurr: 'El gato dejó una huella en el escritorio.', catUnlocked: 'Fondo del gato desbloqueado. Está en Ajustes.',
  // Escritorio
  desktopRegion: 'Escritorio', taskbar: 'Barra de tareas', start: 'Inicio', startSearch: 'Buscar apps, proyectos o tecnologías', startResults: 'Resultados', noResults: 'Sin resultados. Prueba con otra palabra.',
  apps: 'Aplicaciones', recents: 'Apps recientes', noRecents: 'No hay aplicaciones abiertas.', backToRoom: 'Volver a la habitación', goToRoom: 'Ir a la habitación', roomShort: 'Habitación',
  power: 'Apagar', sleepTitle: 'WaifuOS está en reposo', sleepBye: '¡Hasta pronto!', backToDesktop: 'Volver al escritorio', backToStudio: 'Volver al estudio',
  showNami: 'Mostrar a Nami', hideNami: 'Ocultar a Nami', openNami: 'Hablar con Nami', settings: 'Ajustes', sound: 'Sonido', langSwitch: 'Switch to English', localTime: 'Hora local',
  // Ventana
  minimize: 'Minimizar', maximize: 'Maximizar', restore: 'Restaurar', closeWindow: 'Cerrar', windowMenu: 'Opciones de la ventana', moveKeys: 'Mover con el teclado', resizeKeys: 'Cambiar tamaño con el teclado',
  center: 'Centrar', snapLeft: 'Ajustar a la izquierda', snapRight: 'Ajustar a la derecha', keysMove: 'Flechas para mover. Enter para terminar.', keysResize: 'Flechas para cambiar tamaño. Enter para terminar.',
  loadingApp: 'Abriendo…', appError: 'Esta aplicación no se pudo cargar.', retry: 'Reintentar',
  // Ajustes
  volume: 'Volumen', musicVolume: 'Volumen de la música', ambientSound: 'Lluvia y teclado', ambientVolume: 'Volumen del ambiente', mute: 'Silenciar', unmute: 'Activar sonido', muteAll: 'Silenciar todo',
  theme: 'Tema', dark: 'Oscuro', light: 'Claro', motion: 'Movimiento', motionAuto: 'Según el sistema', motionFull: 'Completo', motionReduced: 'Reducido',
  contrast: 'Alto contraste', largeText: 'Texto más grande', pauseBg: 'Pausar el fondo', quality: 'Calidad 3D', qAuto: 'Automática', qHigh: 'Alta', qLow: 'Baja',
  suggestions: 'Sugerencias de Nami', reactions: 'Reacciones y huellas', wallpaper: 'Fondo', wpStudio: 'Estudio', wpCat: 'Gato', storageFail: 'No se pueden guardar los ajustes en este navegador. Se usarán hasta que cierres la pestaña.',
  language: 'Idioma',
  // About
  aboutTab: 'Sobre mí', offDutyTab: 'Fuera del código', seeProjects: 'Ver proyectos', seeExperience: 'Ver experiencia', openCv: 'Abrir CV', namiNote: 'Nami es la guía ilustrada de este sitio, no un retrato de Josué.', languagesLabel: 'Idiomas',
  // Projects
  searchProjects: 'Buscar por título o tecnología', tech: 'Tecnología', status: 'Estado', all: 'Todas', allStatus: 'Todos', clearFilters: 'Limpiar filtros', noMatches: 'Ningún proyecto coincide con estos filtros.', projectCount: 'proyectos', oneProject: 'proyecto',
  problem: 'Problema', contribution: 'Mi parte', architecture: 'Cómo está hecho', decisions: 'Decisiones', result: 'Resultado', limits: 'Límites actuales', links: 'Enlaces', backToList: 'Volver a la lista', chooseProject: 'Elige un proyecto de la lista.', draft: 'Borrador',
  noPublicLinks: 'Este proyecto no tiene enlaces públicos.', tryIt: 'Pruébalo', fictional: 'Datos ficticios',
  st_live: 'Publicado', st_done: 'Terminado', st_prototype: 'Prototipo', st_concept: 'En preparación',
  // Experience
  work: 'Trabajo', education: 'Formación', certifications: 'Certificaciones', duties: 'Responsabilidades', tools: 'Herramientas', relatedProject: 'Ver proyecto relacionado', noDate: 'Fecha por confirmar', noDetail: 'Sin más detalles por ahora.',
  // Skills
  skillsHint: 'Elige una tecnología para ver dónde la usé.', evidence: 'Dónde la usé', interest: 'Interés', noEvidence: 'Todavía no hay un proyecto público que lo demuestre.', allAreas: 'Todas las áreas', area: 'Área', openIn: 'Abrir ficha', nProjects: 'proyectos',
  // Contact
  email: 'Correo', copy: 'Copiar', copied: 'Correo copiado', copyFail: 'No se pudo copiar. Selecciona el texto y cópialo.', writeEmail: 'Escribir correo', mailSubject: 'Hola, Josué: vi tu portafolio', contactIntro: 'El correo es la mejor forma de contactarme.', noContact: 'Los datos de contacto aún no están publicados.', openProfile: 'Abrir perfil',
  // Resume
  resumeLang: 'Idioma del CV', openApart: 'Abrir aparte', download: 'Descargar PDF', printSave: 'Imprimir o guardar como PDF', resumeHtml: 'Versión web del CV', pdfPreview: 'Vista previa del CV',
  // Música
  play: 'Reproducir', pause: 'Pausar', prev: 'Anterior', next: 'Siguiente', repeat: 'Repetir pista', progress: 'Progreso', nowPlaying: 'Pista actual', musicError: 'El navegador no permitió reproducir. Pulsa Play otra vez.', musicLoading: 'Cargando…', original: 'Pieza original', tracklist: 'Pistas',
  // Terminal
  termWelcome: 'WaifuOS. Escribe help para ver los comandos.', termInput: 'Comando', termLog: 'Salida de la terminal',
  // Asistente
  assistantLog: 'Conversación con Nami', askNami: 'Escribe una pregunta', send: 'Enviar', chipProject: 'Muéstrame un proyecto', chipTech: '¿Qué tecnologías usa Josué?', chipCv: 'Abrir CV', chipContact: 'Contacto', chipMute: 'Silenciar sugerencias', chipUnmute: 'Activar sugerencias',
  assistantHello: 'Hola, soy Nami. Respondo con la información de este sitio.', muted: 'Listo, no haré más sugerencias.', unmuted: 'Listo, volveré a sugerir cosas de vez en cuando.', dismiss: 'Cerrar mensaje', you: 'Tú',
  namiPortrait: 'Retrato de Nami',
};

const en: Record<keyof typeof es, string> = {
  projects: 'Projects', cv: 'Résumé', quickView: 'Quick view', skipContent: 'Skip to content', mainNav: 'Shortcuts',
  explore: 'Explore the room', enter: 'Enter WaifuOS', close: 'Close', cancel: 'Cancel', back: 'Back', newTab: '(opens in a new tab)',
  roomRegion: 'Room', posterAlt: 'A programming studio at night: Nami types in front of a glowing monitor while it rains in Aguascalientes.',
  loadingRoom: 'Getting the room ready…', loadingSlow: 'This is taking longer than usual.', continue2d: 'Continue in 2D', cancelLoad: 'Cancel loading',
  askMonitor: 'Want to see what Josué is working on?', resetView: 'Reset view', objects: 'Objects in the room', objectsShort: 'Objects', hideObjects: 'Hide list',
  dragHint: 'Drag to look around and scroll to zoom in. Pick an object to open it.', dragHintTouch: 'Swipe to look around and pinch to zoom in. Tap an object to open it.',
  zoom: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', enterMonitor: 'See the monitor', gotIt: 'Got it',
  roomFallbackTitle: 'The 3D room isn’t available on this device', roomFallbackText: 'You can open the same things from here or go straight to the desktop.', retry3d: 'Try again',
  roomBack: 'You are back in the room', desktopReady: 'WaifuOS desktop', transitionTo: 'Entering the monitor', pressEsc: 'Escape to go back',
  namiMenuTitle: 'Nami', namiMenuText: 'I’ll show you where everything is.', namiMore: 'See more', catPurr: 'The cat left a paw print on the desktop.', catUnlocked: 'Cat wallpaper unlocked. You’ll find it in Settings.',
  desktopRegion: 'Desktop', taskbar: 'Taskbar', start: 'Start', startSearch: 'Search apps, projects or technologies', startResults: 'Results', noResults: 'No results. Try another word.',
  apps: 'Applications', recents: 'Recent apps', noRecents: 'No applications are open.', backToRoom: 'Back to the room', goToRoom: 'Go to the room', roomShort: 'Room',
  power: 'Shut down', sleepTitle: 'WaifuOS is asleep', sleepBye: 'See you soon!', backToDesktop: 'Back to the desktop', backToStudio: 'Back to the studio',
  showNami: 'Show Nami', hideNami: 'Hide Nami', openNami: 'Talk to Nami', settings: 'Settings', sound: 'Sound', langSwitch: 'Cambiar a español', localTime: 'Local time',
  minimize: 'Minimize', maximize: 'Maximize', restore: 'Restore', closeWindow: 'Close', windowMenu: 'Window options', moveKeys: 'Move with the keyboard', resizeKeys: 'Resize with the keyboard',
  center: 'Center', snapLeft: 'Snap left', snapRight: 'Snap right', keysMove: 'Arrows to move. Enter to finish.', keysResize: 'Arrows to resize. Enter to finish.',
  loadingApp: 'Opening…', appError: 'This application could not be loaded.', retry: 'Try again',
  volume: 'Volume', musicVolume: 'Music volume', ambientSound: 'Rain and keyboard', ambientVolume: 'Ambient volume', mute: 'Mute', unmute: 'Unmute', muteAll: 'Mute everything',
  theme: 'Theme', dark: 'Dark', light: 'Light', motion: 'Motion', motionAuto: 'Follow system', motionFull: 'Full', motionReduced: 'Reduced',
  contrast: 'High contrast', largeText: 'Larger text', pauseBg: 'Pause the background', quality: '3D quality', qAuto: 'Automatic', qHigh: 'High', qLow: 'Low',
  suggestions: 'Nami’s suggestions', reactions: 'Reactions and paw prints', wallpaper: 'Wallpaper', wpStudio: 'Studio', wpCat: 'Cat', storageFail: 'Settings can’t be saved in this browser. They will last until you close the tab.',
  language: 'Language',
  aboutTab: 'About me', offDutyTab: 'Away from code', seeProjects: 'See projects', seeExperience: 'See experience', openCv: 'Open résumé', namiNote: 'Nami is the illustrated guide to this site, not a portrait of Josué.', languagesLabel: 'Languages',
  searchProjects: 'Search by title or technology', tech: 'Technology', status: 'Status', all: 'All', allStatus: 'All', clearFilters: 'Clear filters', noMatches: 'No project matches these filters.', projectCount: 'projects', oneProject: 'project',
  problem: 'Problem', contribution: 'My part', architecture: 'How it’s built', decisions: 'Decisions', result: 'Result', limits: 'Current limits', links: 'Links', backToList: 'Back to the list', chooseProject: 'Pick a project from the list.', draft: 'Draft',
  noPublicLinks: 'This project has no public links.', tryIt: 'Try it', fictional: 'Fictional data',
  st_live: 'Published', st_done: 'Finished', st_prototype: 'Prototype', st_concept: 'In preparation',
  work: 'Work', education: 'Education', certifications: 'Certifications', duties: 'Responsibilities', tools: 'Tools', relatedProject: 'See related project', noDate: 'Date to be confirmed', noDetail: 'No further details for now.',
  skillsHint: 'Pick a technology to see where I used it.', evidence: 'Where I used it', interest: 'Interest', noEvidence: 'There is no public project to show for it yet.', allAreas: 'All areas', area: 'Area', openIn: 'Open details', nProjects: 'projects',
  email: 'Email', copy: 'Copy', copied: 'Email copied', copyFail: 'Could not copy. Select the text and copy it.', writeEmail: 'Write an email', mailSubject: 'Hi Josué, I saw your portfolio', contactIntro: 'Email is the best way to reach me.', noContact: 'Contact details aren’t published yet.', openProfile: 'Open profile',
  resumeLang: 'Résumé language', openApart: 'Open separately', download: 'Download PDF', printSave: 'Print or save as PDF', resumeHtml: 'Web version of the résumé', pdfPreview: 'Résumé preview',
  play: 'Play', pause: 'Pause', prev: 'Previous', next: 'Next', repeat: 'Repeat track', progress: 'Progress', nowPlaying: 'Current track', musicError: 'The browser blocked playback. Press Play again.', musicLoading: 'Loading…', original: 'Original piece', tracklist: 'Tracks',
  termWelcome: 'WaifuOS. Type help to see the commands.', termInput: 'Command', termLog: 'Terminal output',
  assistantLog: 'Conversation with Nami', askNami: 'Type a question', send: 'Send', chipProject: 'Show me a project', chipTech: 'What technologies does Josué use?', chipCv: 'Open résumé', chipContact: 'Contact', chipMute: 'Mute suggestions', chipUnmute: 'Turn suggestions on',
  assistantHello: 'Hi, I’m Nami. I answer from the information on this site.', muted: 'Done, no more suggestions.', unmuted: 'Done, I’ll suggest things now and then.', dismiss: 'Dismiss message', you: 'You',
  namiPortrait: 'Portrait of Nami',
};

export const ui: Record<Lang, Record<keyof typeof es, string>> = { es, en };
export type UiKey = keyof typeof es;
