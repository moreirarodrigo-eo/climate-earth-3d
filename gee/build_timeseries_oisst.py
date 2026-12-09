import json
import os
import requests
import ee

ee.Initialize(project="ee-rodrigomoreira")

START_YEAR = 1981
END_YEAR = 2026

# Define o diretório base e a pasta específica para anomalias
OUT_DIR = os.path.join("public", "datasets")
FRAMES_DIR = os.path.join(OUT_DIR, "anomaly")  # <-- MUDANÇA AQUI
TS_PATH = os.path.join(OUT_DIR, "timeseries_anom.json")

# Cria a pasta se não existir
os.makedirs(FRAMES_DIR, exist_ok=True)

# Regiões ENSO padrão NOAA (usadas apenas para o cálculo numérico dos índices)
nino12 = ee.Geometry.Rectangle([-90, -10, -80, 0], proj="EPSG:4326", geodesic=False)
nino3 = ee.Geometry.Rectangle([-150, -5, -90, 5], proj="EPSG:4326", geodesic=False)
nino34 = ee.Geometry.Rectangle([-170, -5, -120, 5], proj="EPSG:4326", geodesic=False)
# Niño 4 cruza o antimeridiano (160°E–150°W), por isso dividimos em dois blocos
nino4 = ee.Geometry.MultiPolygon([
    ee.Geometry.Rectangle([160, -5, 180, 5], proj="EPSG:4326", geodesic=False),
    ee.Geometry.Rectangle([-180, -5, -150, 5], proj="EPSG:4326", geodesic=False),
])

regions_fc = ee.FeatureCollection([
    ee.Feature(nino12, {"region": "nino12"}),
    ee.Feature(nino3, {"region": "nino3"}),
    ee.Feature(nino34, {"region": "nino34"}),
    ee.Feature(nino4, {"region": "nino4"}),
])

# Parâmetros de visualização do GLOBO INTEIRO (-180 a 180, -90 a 90)
vis_params = {
    "min": -3.0,
    "max": 3.0,
    "palette": [
        "#08306b", "#08519c", "#2171b5", "#4292c6",
        "#1b2a41",
        "#fd8d3c", "#f16913", "#d94801", "#8c2d04"
    ],
    "region": ee.Geometry.Rectangle([-180, -90, 180, 90], proj="EPSG:4326", geodesic=False),
    "dimensions": "1024x512",
    "format": "png",
}

# Carrega registros já existentes para permitir retomada rápida
existing_by_label = {}
if os.path.exists(TS_PATH):
    with open(TS_PATH, "r", encoding="utf-8") as f:
        old_data = json.load(f)
        for rec in old_data.get("frames", []):
            existing_by_label[rec["label"]] = rec


def save_timeseries(records_dict):
    ordered = [records_dict[k] for k in sorted(records_dict.keys())]
    output = {
        "source": "NOAA/CDR/OISST/V2_1",
        "cadence": "monthly",
        "frames": ordered,
    }
    with open(TS_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)


col = ee.ImageCollection("NOAA/CDR/OISST/V2_1")

for year in range(START_YEAR, END_YEAR + 1):
    updated_year = False

    for month in range(1, 13):
        ym = f"{year}-{month:02d}"
        png_name = f"oisst_anom_{ym}.png"
        png_path = os.path.join(FRAMES_DIR, png_name)  # Salva na pasta anomaly/

        # Pula meses que já estão completos (JSON + PNG)
        if ym in existing_by_label and os.path.exists(png_path):
            continue

        start = ee.Date.fromYMD(year, month, 1)
        end = start.advance(1, "month")
        monthly_col = col.filterDate(start, end)

        if monthly_col.size().getInfo() == 0:
            continue

        # Média mensal da anomalia em °C
        anom_c = monthly_col.select("anom").mean().multiply(0.01)

        # Calcula os 4 índices ENSO de uma vez
        stats = anom_c.reduceRegions(
            collection=regions_fc,
            reducer=ee.Reducer.mean(),
            scale=27830,
        ).getInfo()

        indices = {}
        for feat in stats["features"]:
            name = feat["properties"]["region"]
            val = feat["properties"].get("mean")
            indices[name] = round(val, 2) if val is not None else 0.0

        # Baixa o PNG global apenas se ainda não existir
        if not os.path.exists(png_path):
            anom_masked = anom_c.updateMask(anom_c.abs().gte(0.30))
            thumb_url = anom_masked.getThumbURL(vis_params)
            resp = requests.get(thumb_url, timeout=60)
            resp.raise_for_status()
            with open(png_path, "wb") as f:
                f.write(resp.content)

        # Atualiza o caminho no JSON para apontar para a nova pasta
        existing_by_label[ym] = {
            "date": f"{ym}-15",
            "label": ym,
            "nino12": indices.get("nino12", 0.0),
            "nino3": indices.get("nino3", 0.0),
            "nino34": indices.get("nino34", 0.0),
            "nino4": indices.get("nino4", 0.0),
            "texture": f"datasets/anomaly/{png_name}",  # <-- MUDANÇA AQUI
        }
        updated_year = True

        print(
            f"{ym} | Niño 3.4: {indices.get('nino34', 0):+.2f} °C "
            f"| 1+2: {indices.get('nino12', 0):+.2f} | 3: {indices.get('nino3', 0):+.2f} | 4: {indices.get('nino4', 0):+.2f}"
        )

    # Salva o JSON ao final de cada ano processado
    if updated_year:
        save_timeseries(existing_by_label)

save_timeseries(existing_by_label)
print(f"\nConcluído! {len(existing_by_label)} meses salvos em {TS_PATH}")