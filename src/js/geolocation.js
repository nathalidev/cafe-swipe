const options = {
	enableHighAccuracy: true, // Pede a localização mais precisa possível
	timeout: 12000,           // Tempo máximo de espera (12 segundos)
	maximumAge: 0,            // Não reaproveita localização antiga do cache
};

let ultimaRequisicao = 0;
const intervaloMinimo = 1000;
let  requisicaoEmAndamento = false;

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
        elemento.textContent = `Falha ao obter localização: ${error}`;

    }, options);
});
