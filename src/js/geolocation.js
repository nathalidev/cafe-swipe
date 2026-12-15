const options = {
	enableHighAccuracy: true, // Pede a localização mais precisa possível
	timeout: 12000,           // Tempo máximo de espera (12 segundos)
	maximumAge: 0,            // Não reaproveita localização antiga do cache
};

let ultimaRequisicao = 0;
const intervaloMinimo = 1000;
let  requisicaoEmAndamento = false;

function traduzirErroLocalizacao(error) {
	// Pega os dois primeiros caracteres do idioma do PC (ex: "pt", "en", "es")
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
    // Regra de acesso a objetos:
    // Use ponto (obj.chave) -> quando o nome da chave for fixo e conhecido.
    // Use colchetes (obj[variavel]) -> quando a chave vier de uma variável ou for um número.

}


document.addEventListener("DOMContentLoaded", () => {
    const elemento = document.getElementById("location");

    navigator.geolocation.getCurrentPosition(async (position) => {
        const agora = Date.now();

        if (agora - ultimaRequisicao < intervaloMinimo) return;
		
		if (requisicaoEmAndamento) return;

		requisicaoEmAndamento = true;
        ultimaRequisicao = agora;


        try {
            const resposta = await fetch('/buscar-dados-coordenadas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                })
            });

            const dados = await resposta.json();

            // campos que seria importante extrair da const dados para localizar cafeterias:
            // osm_id, display, lat, lon

            if (!resposta.ok) {
                throw new Error(dados.error || `Erro ${resposta.status}`);
            }

            elemento.textContent = `Localização: ${dados.display_name}`;
        } catch (error) {
            console.error("Falha ao buscar o endereço:", error);
        } finally {
            requisicaoEmAndamento = false;
        }
    }, (error) => {
        console.error("Falha ao obter localização:", error);
        elemento.textContent = `Falha ao obter localização: ${traduzirErroLocalizacao(error)}`;

    }, options);
});

async function buscarCafes(latitude, longitude, raio) {

    if (latitude == null || longitude == null || raio == null) {
        throw new Error("Latitude, longitude e raio são obrigatórios.");
    }
    
    try{
        const resposta = await fetch('/buscar-cafes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude, longitude, raio })
        });
        const dados = await resposta.json();
        
        if (!resposta.ok) {
            throw new Error(dados.error || `Erro ${resposta.status}`);
        }

        return dados; // Retorna os dados das cafeterias
    } catch (error) {
        console.error("Falha ao buscar cafeterias:", error);
        throw error; // Propaga o erro para ser tratado onde a função foi chamada
    }
}
