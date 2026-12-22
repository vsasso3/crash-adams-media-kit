import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'verify-kit-media',
      config() {
        execFileSync(process.execPath, ['prepare-media.mjs'], { stdio: 'inherit' })
      },
    },
  ],
})
