import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function newId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

interface AppState {
  sessionId: string
  userName: string
  language: 'ne' | 'en' | 'hi'
  isSpeaking: boolean
  isListening: boolean

  setUserName: (name: string) => void
  setLanguage: (lang: 'ne' | 'en' | 'hi') => void
  resetSession: () => void
  setIsSpeaking: (v: boolean) => void
  setIsListening: (v: boolean) => void
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      sessionId: newId(),
      userName: 'User',
      language: 'ne',
      isSpeaking: false,
      isListening: false,

      setUserName: (name) => set({ userName: name }),
      setLanguage: (language) => set({ language }),
      resetSession: () => set({ sessionId: newId() }),
      setIsSpeaking: (v) => set({ isSpeaking: v }),
      setIsListening: (v) => set({ isListening: v }),
    }),
    {
      name: 'chinki-store',
      partialize: (s) => ({ userName: s.userName, language: s.language }),
    }
  )
)
