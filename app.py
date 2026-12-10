import os

import requests
from flask import Flask, Response, jsonify, request, render_template

app = Flask(__name__, static_folder="src", template_folder="src", static_url_path="")

NOMINATIM_BUSCA = "https://nominatim.openstreetmap.org/search" #converte o endereço em coordenada
NOMINATIM_REVERSO = "https://nominatim.openstreetmap.org/reverse" #converte a coordenada em endereço

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/buscar-dados-coordenadas", methods=["POST"])
def buscar_dados_coordenadas():
	idioma = request.accept_languages.best_match(['pt-BR', 'en', 'es']) or 'pt-BR'
	data = request.get_json()
	latitude = float(data.get("latitude"))
	longitude = float(data.get("longitude"))

	if latitude is None or longitude is None:
		return jsonify({"error": "Latitude e longitude são obrigatórios"}), 404

	params = {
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
		response = requests.get(NOMINATIM_REVERSO, params=params, headers=headers)
		response.raise_for_status()
		final_response = response.json()
		if "error" in final_response:
			return jsonify({"error": final_response["error"]}), 404
		return jsonify(final_response)
	except requests.exceptions.RequestException as e:
		return jsonify({"erro": str(e)}), 500

@app.route("/buscar-cafes", methods=["POST"])
def buscar_cafes():
    latitude = request.json.get("latitude")
    longitude = request.json.get("longitude")
    raio = request.json.get("raio")
    if latitude is None or longitude is None:
        return jsonify({"error": "Latitude e longitude são obrigatórios"}), 404
    
    if raio is None:
        raio = 800

if __name__ == "__main__":
    app.run(
        debug=True,
        host="0.0.0.0"
    )
    
# Por que POST: a consulta é uma instrução, e não um recurso que você pede. Também é mais seguro para consultas longas, porque o corpo não depende do limite de tamanho da URL.
