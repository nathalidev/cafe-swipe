import os
from urllib import response
import time

import requests
from flask import Flask, Response, jsonify, request, render_template

app = Flask(__name__, static_folder="src", template_folder="src", static_url_path="")

NOMINATIM_BUSCA = "https://nominatim.openstreetmap.org/search" #converte o endereço em coordenada
NOMINATIM_REVERSO = "https://nominatim.openstreetmap.org/reverse" #converte a coordenada em endereço

SERVIDORES_OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
# API do Overpass para buscar dados do OpenStreetMap

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/buscar-dados-coordenadas", methods=["POST"])
def buscar_dados_coordenadas():
	idioma = request.accept_languages.best_match(['pt-BR', 'en', 'es']) or 'pt-BR'
	data = request.get_json()
	latitude = data.get("latitude")
	longitude = data.get("longitude")

	if latitude is None or longitude is None:
		return jsonify({"error": "Latitude e longitude são obrigatórios"}), 400

	meus_parametros = {
		"lat": latitude,
		"lon": longitude,
		"format": "jsonv2",
		"zoom": 18,
		"addressdetails": 0,
		"accept-language": idioma
	}
	headers = {
		"User-Agent": "nathalidev (nathalidorio@gmail.com)"
	}

	try:
		response = requests.get(NOMINATIM_REVERSO, params=meus_parametros, headers=headers, timeout=30)
		response.raise_for_status()
		final_response = response.json()
		if "error" in final_response:
			return jsonify({"error": final_response["error"]}), 404
		return jsonify(final_response)
	except requests.exceptions.RequestException as e:
		return jsonify({"erro": str(e)}), 502

@app.route("/buscar-cafes", methods=["POST"])
def buscar_cafes():
    data = request.get_json()
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    raio = data.get("raio", 6000)

    if latitude is None or longitude is None or raio is None:
        return jsonify({"error": "Latitude, longitude e raio são obrigatórios"}), 400
    categoria = data.get("categoria", "cafe")

    query = f"""
    [out:json][timeout:25];
    (
        node["amenity"="{categoria}"](around:{raio},{latitude},{longitude});
        way["amenity"="{categoria}"](around:{raio},{latitude},{longitude});
    );
    out center tags;
    """

    meus_parametros = {
        "data": query
    }
    headers = {
        "User-Agent": "nathalidev (nathalidorio@gmail.com)"
    }

    rodadas = 3
    motivos = []
    for rodada in range(rodadas):
        for servidor in SERVIDORES_OVERPASS:
            try:
                response = requests.post(servidor, data=meus_parametros, headers=headers, timeout=30)
                response.raise_for_status()
                if "json" not in response.headers.get("Content-Type", ""):
                    # 200 com página HTML de erro: o servidor recusou sem dizer pelo código
                    raise ValueError("respondeu HTML: " + response.text[:300])
                return jsonify(response.json())
            except (requests.exceptions.RequestException, ValueError) as e:
                print(f"Erro ao usar o servidor {servidor}: {e}")
                motivos.append(f"{servidor}: {e}")
        if rodada < rodadas - 1:
            time.sleep(2 ** (rodada + 1))  # 2 s, 4 s: dá tempo do servidor desafogar

    return jsonify({"erro": "Todos os servidores Overpass falharam: " + " | ".join(motivos)}), 502

if __name__ == "__main__":
    app.run(
        debug=True,
        host="127.0.0.1"
    )

# Por que POST: a consulta é uma instrução, e não um recurso que você pede. Também é mais seguro para consultas longas, porque o corpo não depende do limite de tamanho da URL.

#Só usar o host 0.0.0.0 quando tambem quiser testar no celular ai é só estar no mesmo wi-fi e jogar o ip do pc que ta rodando o flask no navegador do celular.
