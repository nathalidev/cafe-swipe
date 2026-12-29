const options = {
	enableHighAccuracy: true, // Pede a localização mais precisa possível
	timeout: 12000,           // Tempo máximo de espera (12 segundos)
	maximumAge: 0,            // Não reaproveita localização antiga do cache
};

const cacheEnderecos = new Map();
const cacheCafes = new Map();
let requisicaoEmAndamento = false;

function traduzirErroLocalizacao(error) {
	const idioma = navigator.language.slice(0, 2).toLowerCase();

	const mensagens = {
		pt: {
			1: "Permissão negada para acessar a localização.",
			2: "Localização indisponível no momento.",
			3: "O tempo limite para obter a localização esgotou.",
			padrao: "Erro desconhecido ao obter localização."
		},
		en: {
			1: "Permission denied to access location.",
			2: "Location is currently unavailable.",
			3: "The request to get location timed out.",
			padrao: "Unknown error while getting location."
		},
		es: {
			1: "Permiso denegado para acceder a la ubicación.",
			2: "La ubicación no está disponible en este momento.",
			3: "Se agotó el tiempo de espera para obtener la ubicación.",
			padrao: "Error desconocido al obtener la ubicación."
		}
	};

	const dicionario = mensagens[idioma] || mensagens.en;
	return dicionario[error.code] || dicionario.padrao;
}

function chave_cache(latitude, longitude, raio) {
	const latitudeArredondada = (Math.round(Number(latitude) * 1000) / 1000).toFixed(3);
	const longitudeArredondada = (Math.round(Number(longitude) * 1000) / 1000).toFixed(3);
	return `${latitudeArredondada},${longitudeArredondada},${raio}`;
}

function chave_cache_endereco(latitude, longitude) {
	const latitudeArredondada = (Math.round(Number(latitude) * 100000) / 100000).toFixed(5);
	const longitudeArredondada = (Math.round(Number(longitude) * 100000) / 100000).toFixed(5);
	return `${latitudeArredondada},${longitudeArredondada}`;
}

document.addEventListener("DOMContentLoaded", () => {
	const elemento = document.getElementById("location");
	const botaoAtualizar = document.getElementById("refresh-location");

	async function processarLocalizacao(position) {
		const latitudeGPS = Math.round(position.coords.latitude * 100000) / 100000;
		const longitudeGPS = Math.round(position.coords.longitude * 100000) / 100000;
		const chaveEndereco = chave_cache_endereco(latitudeGPS, longitudeGPS);

		try {
			let localizacao = cacheEnderecos.get(chaveEndereco);

			if (localizacao) {
				console.log("Endereço reutilizado do cache.");
			} else {
				const resposta = await fetch('/buscar-dados-coordenadas', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						latitude: latitudeGPS,
						longitude: longitudeGPS
					})
				});
				const dados = await resposta.json();

				if (!resposta.ok) {
					throw new Error(dados.error || dados.erro || `Erro ${resposta.status}`);
				}

				localizacao = {
					latitude: Number(dados.lat),
					longitude: Number(dados.lon),
					endereco: dados.display_name
				};
				cacheEnderecos.set(chaveEndereco, localizacao);
			}

			elemento.textContent = `Localização: ${localizacao.endereco}`;

			const raio = 6000;
			const latitudeBusca = Math.round(localizacao.latitude * 1000) / 1000;
			const longitudeBusca = Math.round(localizacao.longitude * 1000) / 1000;
			const chaveCafes = chave_cache(latitudeBusca, longitudeBusca, raio);
			let cafeBuscados = cacheCafes.get(chaveCafes);

			if (cafeBuscados) {
				console.log("Cafeterias reutilizadas do cache.");
			} else {
				cafeBuscados = await buscarCafes(latitudeBusca, longitudeBusca, raio);
				cacheCafes.set(chaveCafes, cafeBuscados);
				console.log("Resultado da busca de cafeterias salvo no cache.");
			}

			cafeBuscados.features.forEach(cafe => {
				const propriedadesFacilities = {
					air_conditioning: "Ar-condicionado",
					changing_table: "Trocador de fraldas",
					internet_access: "Acesso à internet",
					outdoor_seating: "Mesas ao ar livre",
					toilets: "Banheiros",
					wheelchair: "Acessibilidade para cadeira de rodas",
					wheelchair_details: "Detalhes da acessibilidade"
				};
				const facilities = Object.fromEntries(
					Object.entries(cafe.properties.facilities ?? {}).map(([chave, valor]) => [
						propriedadesFacilities[chave] || chave,
						typeof valor === "boolean" ? (valor ? "Sim" : "Não") : valor
					])
				);

				if (facilities["Detalhes da acessibilidade"]?.condition === "limited") {
					facilities["Detalhes da acessibilidade"] = "Limitada";
				}

				console.log({
					"Nome da cafeteria": cafe.properties.name,
					Endereço: cafe.properties.formatted,
					Longitude: cafe.properties.lon,
					Latitude: cafe.properties.lat,
					"Horário de funcionamento": cafe.properties.opening_hours,
					Site: cafe.properties.website,
					Telefone: cafe.properties.contact?.phone,
					Email: cafe.properties.contact?.email,
					Comodidades: facilities,
					ID: cafe.properties.place_id,
					"Distância aproximada (km)": cafe.distancia.toFixed(2) //a distancia esta em linha reta por enquanto, futuramente podemos calcular a distancia real usando a API do google maps, o toFixed(2) transforma o dado em string.
				});
			});
		} catch (error) {
			console.error("Falha ao buscar o endereço ou as cafeterias:", error);
			elemento.textContent = `Falha ao buscar dados: ${error.message}`;
		} finally {
			requisicaoEmAndamento = false;
			botaoAtualizar.disabled = false;
		}
	}

	function obterLocalizacao() {
		if (requisicaoEmAndamento) return;

		if (!navigator.geolocation) {
			elemento.textContent = "Este navegador não oferece suporte à geolocalização.";
			return;
		}

		requisicaoEmAndamento = true;
		botaoAtualizar.disabled = true;
		elemento.textContent = "Obtendo localização...";

		navigator.geolocation.getCurrentPosition(
			processarLocalizacao,
			error => {
				console.error("Falha ao obter localização:", error);
				elemento.textContent = `Falha ao obter localização: ${traduzirErroLocalizacao(error)}`;
				requisicaoEmAndamento = false;
				botaoAtualizar.disabled = false;
			},
			options
		);
	}

	botaoAtualizar.addEventListener("click", obterLocalizacao);
	obterLocalizacao();
});

async function buscarCafes(latitude, longitude, raio) {
	if (latitude == null || longitude == null || raio == null) {
		throw new Error("Latitude, longitude e raio são obrigatórios.");
	}

	const resposta = await fetch('/buscar-cafes', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ latitude, longitude, raio })
	});
	const dados = await resposta.json();

	if (!resposta.ok) {
		throw new Error(dados.erro || dados.error || `Erro ${resposta.status}`);
	}

	console.log("akjfsakfjakfj", dados);

	return dados;
}
