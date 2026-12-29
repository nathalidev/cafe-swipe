import os
import time

import requests
from flask import Flask, Response, jsonify, request, render_template

from haversine import haversine, Unit

app = Flask(__name__, static_folder="src", template_folder="src", static_url_path="")

NOMINATIM_BUSCA = "https://nominatim.openstreetmap.org/search" #converte o endereço em coordenada
NOMINATIM_REVERSO = "https://nominatim.openstreetmap.org/reverse" #converte a coordenada em endereço

SERVIDOR_GEOAPIFY = "https://api.geoapify.com/v2/places?PARAMS"

TRADUCAO_ERROS = {
    "Timeout": "O servidor demorou muito para responder",
    "ConnectTimeout": "O servidor demorou muito para aceitar a conexão",
    "ReadTimeout": "O servidor demorou para enviar os dados",
    "ConnectionError": "Não foi possível conectar ao servidor (verifique sua internet)",
    "HTTPError": "O servidor recusou ou não conseguiu processar o pedido",
    "TooManyRedirects": "Erro de redirecionamento no endereço acessado",
}

def traduzir_erro(e):
    if isinstance(e, requests.exceptions.ConnectTimeout):
        return TRADUCAO_ERROS["ConnectTimeout"]
    if isinstance(e, requests.exceptions.ReadTimeout):
        return TRADUCAO_ERROS["ReadTimeout"]
    if isinstance(e, requests.exceptions.Timeout):
        return TRADUCAO_ERROS["Timeout"]
    if isinstance(e, requests.exceptions.ConnectionError):
        return TRADUCAO_ERROS["ConnectionError"]
    if isinstance(e, requests.exceptions.HTTPError):
        return TRADUCAO_ERROS["HTTPError"]
    if isinstance(e, requests.exceptions.TooManyRedirects):
        return TRADUCAO_ERROS["TooManyRedirects"]
    return "Erro inesperado ao buscar as cafeterias"

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/buscar-dados-coordenadas", methods=["POST"])
def buscar_dados_coordenadas():
    data = request.get_json()
    latitude = data.get("latitude")
    longitude = data.get("longitude")

    idioma = request.accept_languages.best_match(['pt-BR', 'en', 'es']) or 'pt-BR'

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
        codigo_erro = (
            e.response.status_code
            if e.response is not None
            else 504 if isinstance(e, requests.exceptions.Timeout) else 502
        )
        return jsonify({"erro": traduzir_erro(e)}), codigo_erro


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
        dados = response.json()
        features = dados.get("features", [])

        for cafe in features:
            longitude_cafe, latitude_cafe = cafe["geometry"]["coordinates"]
            cafe["distancia"] = minha_distancia_do_cafe_km(
                latitude, longitude, latitude_cafe, longitude_cafe
            )
            
        lista_ordenada = sorted(features, key=lambda cafe: cafe["distancia"])
        dados["features"] = lista_ordenada

        return jsonify(dados)
    except requests.exceptions.RequestException as e:
        codigo_erro = (
            e.response.status_code
            if e.response is not None
            else 504 if isinstance(e, requests.exceptions.Timeout) else 502
        )
        return jsonify({"erro": traduzir_erro(e)}), codigo_erro

def minha_distancia_do_cafe_km(minha_latitude, minha_longitude, latitude_cafe, longitude_cafe):
    return haversine((minha_latitude, minha_longitude), (latitude_cafe, longitude_cafe), unit=Unit.KILOMETERS)



if __name__ == "__main__":
    app.run(
        debug=True,
        host="127.0.0.1"
    )

# Por que POST: a consulta é uma instrução, e não um recurso que você pede. Também é mais seguro para consultas longas, porque o corpo não depende do limite de tamanho da URL.

#Só usar o host 0.0.0.0 quando tambem quiser testar no celular ai é só estar no mesmo wi-fi e jogar o ip do pc que ta rodando o flask no navegador do celular.
