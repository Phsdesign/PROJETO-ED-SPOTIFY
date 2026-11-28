import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// `npm run build` gera o site para o Cloudflare (rotas limpas, base /).
// `npm run build:preview` gera a prévia estática sem banco (rotas com #, caminhos relativos).
export default defineConfig(({ mode }) => ({
  base: mode === 'artifact' ? './' : '/',
  plugins: [react(), tailwindcss()],
}))
