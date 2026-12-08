const options = {
	enableHighAccuracy: true, // Pede a localização mais precisa possível
	timeout: 12000,           // Tempo máximo de espera (12 segundos)
	maximumAge: 0,            // Não reaproveita localização antiga do cache
};

function pegarLocalizacao(options) {
	return new Promise((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(
			(position) => {
				resolve({
					latitude: position.coords.latitude,
					longitude: position.coords.longitude,
					accuracy: position.coords.accuracy
				});
			},
			(error) => {
				reject(`Erro ao obter localização: ${error.code}\n${error.message}`);
			},
			options
		);
	});
}

async function obterLocalizacao() {
	console.log("Obtendo localização...");
	try {
		// 1. Primeiro espera o navegador pegar as coordenadas
		const coordenadas = await pegarLocalizacao(options);
		console.log("Coordenadas obtidas:", coordenadas);

		// 2. Depois envia essas coordenadas para o servidor Flask
		const responde = await fetch('/buscar-dados-coordenadas', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(coordenadas)
		});

		if (!responde.ok) {
			throw new Error(`Erro na requisição: ${responde.status}`);
		}

		const data = await responde.json();

		if (data.erro) {
			throw new Error(`Erro na resposta do servidor: ${data.erro}`);
		}

		console.log("Endereço recebido do Python:", data);
		return data;

	} catch (error) {
		console.error("Falha:", error);
	}
}

// Dispara a função completa assim que a página terminar de carregar
document.addEventListener("DOMContentLoaded", async () => {
	let localizacao = await obterLocalizacao();

    document.getElementById("location").textContent = "Localização: " + localizacao.display_name;
});
