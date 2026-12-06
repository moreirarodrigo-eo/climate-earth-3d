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
