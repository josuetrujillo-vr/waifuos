import { create } from 'zustand';

/** Filtros de Projects.exe, compartidos con Inicio y Skills. */
export const useProjectFilter = create<{ query: string; tech: string; status: string }>(() => ({ query: '', tech: '', status: '' }));
