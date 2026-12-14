import { useEffect, useState } from 'react';

export type DocumentAttachment = { id: string; name: string; mimeType: string; textContent?: string };
export type Message = { id: string; role: 'user' | 'assistant'; text: string; createdAt: string; attachments: DocumentAttachment[] };
export type Conversation = { id: string; title: string; messages: Message[]; attachments: DocumentAttachment[]; updatedAt: string };
export type CaseFile = { id: string; title: string; reference: string; description: string; notes: string; createdAt: string };
export type MatterTask = { id: string; title: string; description: string; status: 'Pendiente' | 'En curso' | 'Completada'; dueDate?: string };
export type Deadline = { id: string; title: string; dueAt: string; notes: string; done: boolean };
export type Draft = { id: string; title: string; body: string; updatedAt: string };
export type Note = { id: string; title: string; body: string; favorite: boolean; updatedAt: string };
export type UserSettings = { theme: 'light' | 'dark'; role: string; displayName: string };
export type Source = { id: string; institution: string; title: string; url: string; category: string };

export function useStoredList<T>(key: string): [T[], (next: T[] | ((current: T[]) => T[])) => void, string | null] {
  const [items, setItems] = useState<T[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`lexia:${key}`);
      if (saved) setItems(JSON.parse(saved) as T[]);
    } catch {
      setError('No se pudieron leer los datos locales. El almacenamiento del navegador puede estar bloqueado o dañado.');
    }
  }, [key]);
  const update = (next: T[] | ((current: T[]) => T[])) => {
    setItems(current => {
      const value = typeof next === 'function' ? (next as (current: T[]) => T[])(current) : next;
      try {
        localStorage.setItem(`lexia:${key}`, JSON.stringify(value));
        setError(null);
      } catch {
        setError('No se pudo guardar: el almacenamiento local está lleno o no disponible.');
      }
      return value;
    });
  };
  return [items, update, error];
}

export const officialSources: Source[] = [
  { id: 'bacn', institution: 'BACN', title: 'No identificado / No verificado', url: 'https://www.bacn.gov.py/leyes-paraguayas', category: 'Legislación' },
  { id: 'pj', institution: 'Poder Judicial', title: 'No identificado / No verificado', url: 'https://www.pj.gov.py/', category: 'Portal institucional' },
  { id: 'gestion', institution: 'CSJ Gestión', title: 'No identificado / No verificado', url: 'https://www.csj.gov.py/gestion/', category: 'Gestión' },
  { id: 'portal', institution: 'CSJ Portal', title: 'No identificado / No verificado', url: 'https://www.csj.gov.py/portal', category: 'Portal institucional' },
  { id: 'ingresos', institution: 'Ingresos Judiciales', title: 'No identificado / No verificado', url: 'https://apps.csj.gov.py/ingresos-judiciales', category: 'Servicios judiciales' },
  { id: 'jurisprudencia', institution: 'Jurisprudencia', title: 'No identificado / No verificado', url: 'https://www.csj.gov.py/jurisprudencia/', category: 'Jurisprudencia' },
  { id: 'legislacion', institution: 'Legislación', title: 'No identificado / No verificado', url: 'https://www.csj.gov.py/legislacion/', category: 'Legislación' },
];

export const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
