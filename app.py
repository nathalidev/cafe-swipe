import os
from urllib import response
import time

import requests
from flask import Flask, Response, jsonify, request, render_template

app = Flask(__name__, static_folder="src", template_folder="src", static_url_path="")

NOMINATIM_BUSCA = "https://nominatim.openstreetmap.org/search" #converte o endereço em coordenada
NOMINATIM_REVERSO = "https://nominatim.openstreetmap.org/reverse" #converte a coordenada em endereço

SERVIDOR_GEOAPIFY = "https://api.geoapify.com/v2/places?PARAMS"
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
    
    chave = os.environ.get("GEOAPIFY_KEY")
    
    if not chave:
        return jsonify({"error": "Chave da API Geoapify não encontrada"}), 500

    params = {
        "categories": "catering.cafe",
        "filter": f"circle:{longitude},{latitude},{raio}",
        "lang": "pt",
        "limit": 50,
        "apiKey": chave
    }

    try:
        response = requests.get(SERVIDOR_GEOAPIFY, params=params, timeout=30)
        response.raise_for_status()
        if "json" not in response.headers.get("Content-Type", ""):
            # 200 com página HTML de erro: o servidor recusou sem dizer pelo código
            raise ValueError("respondeu HTML: " + response.text[:300])
        return jsonify(response.json())
    except (requests.exceptions.RequestException, ValueError) as e:
        print(f"Erro ao usar o servidor {SERVIDOR_GEOAPIFY}: {e}")
        return jsonify({"erro": str(e)}), 502


if __name__ == "__main__":
    app.run(
        debug=True,
        host="127.0.0.1"
    )

# Por que POST: a consulta é uma instrução, e não um recurso que você pede. Também é mais seguro para consultas longas, porque o corpo não depende do limite de tamanho da URL.

#Só usar o host 0.0.0.0 quando tambem quiser testar no celular ai é só estar no mesmo wi-fi e jogar o ip do pc que ta rodando o flask no navegador do celular.
