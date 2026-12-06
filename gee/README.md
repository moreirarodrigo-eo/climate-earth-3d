# Google Earth Engine — pipeline de dados

O processamento autenticado do Earth Engine deve ser executado fora do frontend,
por exemplo no Mac do pesquisador usando Python e a biblioteca `earthengine-api`.

## Instalação no ambiente Python

```bash
python -m pip install earthengine-api geemap xarray netCDF4 numpy pandas
```

## Autenticação inicial

```bash
earthengine authenticate
```

Em seguida, valide a inicialização em Python:

```python
import ee

ee.Initialize()
print(ee.String("Earth Engine conectado").getInfo())
```

Se sua conta exigir projeto Google Cloud associado ao Earth Engine, inicialize
com o ID do projeto autorizado:

```python
ee.Initialize(project="SEU_PROJECT_ID")
```

Não coloque tokens, arquivos de credenciais, chaves privadas ou segredos no
repositório GitHub. O site público deve consumir somente dados já exportados
e preparados para distribuição pública.

## Pipeline planejado

1. Consultar a coleção climática no Earth Engine.
2. Aplicar filtros temporais e espaciais.
3. Calcular ou selecionar as anomalias conforme a definição científica adotada.
4. Exportar arquivos compactos e metadados.
5. Publicar os dados em armazenamento público apropriado.
6. O frontend carrega os arquivos por data/região.

A coleção, bandas, escala, projeção, baseline climatológica e método de anomalia
serão documentados antes da implementação científica.
