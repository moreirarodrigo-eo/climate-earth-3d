# Climate Earth 3D

Plataforma pública de exploração e visualização climática. Frontend estático
publicado no GitHub Pages; processamento científico separado em Python/GEE.

## Executar localmente

Requisitos: Node.js LTS e npm.

```bash
npm install
npm run dev
```

Abra o endereço local apresentado pelo Vite.

## Publicar no GitHub Pages

1. Crie um repositório público chamado `climate-earth-3d`.
2. Envie todo o conteúdo desta pasta para a branch `main`.
3. No GitHub, abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **GitHub Actions** como source.
5. A workflow `.github/workflows/deploy.yml` fará o build e a publicação a cada push na `main`.
6. O endereço esperado será `https://SEU-USUARIO.github.io/climate-earth-3d/`.

O `vite.config.ts` já configura o caminho `/climate-earth-3d/` durante o build
no GitHub Actions e mantém `/` no desenvolvimento local.

## Estrutura

- `src/`: interface React/TypeScript e globo 3D.
- `public/`: recursos estáticos e dados pequenos.
- `gee/`: documentação e scripts do pipeline Google Earth Engine.
- `.github/workflows/`: automação de build e deploy.

## Google Earth Engine

Consulte [`gee/README.md`](gee/README.md) para configurar o ambiente Python.
As credenciais do Earth Engine nunca devem ser inseridas no frontend ou commitadas.

## Estado científico da versão inicial

O protótipo apresenta o globo e controles de interface. Ainda não está conectado
a observações NOAA/ERA5; elementos demonstrativos não devem ser interpretados
como dados climáticos reais. A integração de dados será implementada com
metadados, definição de baseline, unidades e validação documentadas.
