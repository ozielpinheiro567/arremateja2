# ArremateJá (`arremateja2`) — Estrutura Pronta

Este pacote já está **organizado nas pastas corretas** (pronto para extrair e rodar, ou subir direto no GitHub).

## Comandos
```bash
npm install
npm run lint
npm run build
```

## O que já foi corrigido e validado
- Estrutura completa de pastas (`src/`, `src/components/`, `src/data/`, `src/lib/`, `src/utils/`, `src/assets/images/`, `public/`, `public/assets/aistudio/`, `.github/workflows/`).
- `package.json`: `esbuild` atualizado para `^0.28.2` (compatível com `vite ^8.3.0`, sem erro `ERESOLVE`).
- `.github/workflows/deploy-pages.yml`: gatilho configurado para as branches `arremateja` e `main`.
- `vite.config.ts`: `base: '/arremateja2/'` e caminho ESM com `fileURLToPath(import.meta.url)` (sem aviso de `__dirname`).
- `public/supabase-config.js`: já conectado com a URL e a chave pública publishable do projeto Supabase (protegida por RLS).
- Todas as imagens, vídeo MP4 do hero e áudio natural WAV do Guarion incluídos e preservados byte a byte.
- Regras intactas: agendamento apenas próximo dia útil 15 ou 30 (`00:01–23:59`, sem publicação imediata), Central de Controle separada e protegida por `AdminLoginGate.tsx` (Supabase Auth + fallback local).
