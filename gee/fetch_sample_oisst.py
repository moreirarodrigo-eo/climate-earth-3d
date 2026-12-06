import json
import os
import requests
import ee

ee.Initialize(project="ee-rodrigomoreira")

# Pasta de saída para testar direto no frontend
OUT_DIR = os.path.join("public", "datasets")
os.makedirs(OUT_DIR, exist_ok=True)

# Região Niño 3.4 (5°S–5°N, 170°W–120°W)
nino34 = ee.Geometry.Rectangle([-170, -5, -120, 5], proj="EPSG:4326", geodesic=False)

# Data de teste (mesma da imagem de referência)
target_date = "2026-01-14"

col = ee.ImageCollection("NOAA/CDR/OISST/V2_1").filterDate(target_date, "2026-01-16")

if col.size().getInfo() == 0:
    # Fallback para a imagem mais recente disponível caso a data não exista
    img = ee.ImageCollection("NOAA/CDR/OISST/V2_1").sort("system:time_start", False).first()
else:
    img = col.first()

date_str = ee.Date(img.get("system:time_start")).format("YYYY-MM-DD").getInfo()

# A banda 'anom' do OISST v2.1 no GEE tem fator de escala 0.01 (°C)
anom_c = img.select("anom").multiply(0.01)

# Média espacial na região Niño 3.4
stats = anom_c.reduceRegion(
    reducer=ee.Reducer.mean(),
    geometry=nino34,
    scale=27830,  # ~0.25°
    maxPixels=1e8,
).getInfo()

nino34_val = round(stats.get("anom", 0.0), 2)
print(f"Data: {date_str} | Niño 3.4: {nino34_val:+.2f} °C")

# Gera PNG equiretangular global (-180 a 180, -90 a 90)
# Paleta: azul (frio) -> escuro/neutro -> laranja/vermelho (quente)
vis_params = {
    "min": -3.0,
    "max": 3.0,
    "palette": [
        "#08306b", "#08519c", "#2171b5", "#4292c6",
        "#000000",
        "#fd8d3c", "#f16913", "#d94801", "#8c2d04"
    ],
    "region": ee.Geometry.Rectangle([-180, -90, 180, 90], proj="EPSG:4326", geodesic=False),
    "dimensions": "1440x720",
    "format": "png",
}

# Mascara anomalias muito próximas de zero (|anom| < 0.25 °C) para deixar o oceano base aparecer
anom_masked = anom_c.updateMask(anom_c.abs().gte(0.25))
thumb_url = anom_masked.getThumbURL(vis_params)

png_path = os.path.join(OUT_DIR, f"oisst_anom_{date_str}.png")
resp = requests.get(thumb_url, timeout=60)
resp.raise_for_status()
with open(png_path, "wb") as f:
    f.write(resp.content)

meta = {
    "date": date_str,
    "nino34_c": nino34_val,
    "texture": f"datasets/oisst_anom_{date_str}.png",
    "source": "NOAA/CDR/OISST/V2_1",
}
meta_path = os.path.join(OUT_DIR, "sample_meta.json")
with open(meta_path, "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2)

print(f"Textura salva em: {png_path}")
print(f"Metadados salvos em: {meta_path}")