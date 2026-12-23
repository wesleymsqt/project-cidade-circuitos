import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: funciona na raiz de um domínio ou em subpasta (ex.: GitHub Pages)
export default defineConfig({ base: './', plugins: [react()] })
