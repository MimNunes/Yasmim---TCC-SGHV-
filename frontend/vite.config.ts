import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import svgr from 'vite-plugin-svgr';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // O plugin do router precisa vir antes do react() para gerar src/routeTree.gen.ts.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    svgr(),
  ],
  // As rotas são carregadas sob demanda (autoCodeSplitting): sem isto, o Vite só descobre as dependências
  // de uma tela ao abri-la pela primeira vez, reotimiza e reinicia — derrubando a página aberta naquele momento.
  optimizeDeps: {
    entries: ['src/**/*.tsx'],
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // /api/* → API ASP.NET Core, sem o prefixo /api. Aceita o certificado de desenvolvimento do .NET.
      '/api': {
        target: 'https://localhost:7285',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
