/** Lo poco que se usa de Cloudflare y lo que genera tools/empaquetar-nube.mjs. */
declare module 'cloudflare:workers' {
  interface Almacen {
    get<T>(clave: string): Promise<T | undefined>
    put(clave: string, valor: unknown): Promise<void>
    deleteAll(): Promise<void>
    setAlarm(cuando: number): Promise<void>
  }
  export class DurableObject<Entorno = unknown> {
    constructor(ctx: { storage: Almacen }, env: Entorno)
    protected ctx: { storage: Almacen }
    protected env: Entorno
  }
}

declare module 'virtual:guias' {
  const guias: import('./ordenes.ts').Guias
  export default guias
}

declare module 'virtual:muestras' {
  const muestras: string[]
  export default muestras
}
