import { create } from 'zustand'

/** Panel original abierto dentro de la hoja nativa; vacío = solo el visor. */
export const useNativePanel = create<{ panel: string | null }>(() => ({ panel: null }))

export const setNativePanel = (panel: string | null) => useNativePanel.setState({ panel })
