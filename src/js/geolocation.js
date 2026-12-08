const options = {
    enableHighAccuracy: true, //Pede a localização mais precisa possível (usa o GPS real do celular em vez de só estimar pelo Wi-Fi)
    timeout: 12000, //Tempo máximo de espera pela localização (em milissegundos)
    maximumAge: 0, //Obriga o navegador a buscar a posição atual na hora, sem reaproveitar uma localização antiga que tenha ficado salva na memória (cache).
};

navigator.geolocation.clearWatch(watchId); //Para de monitorar a posição do usuário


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
    try{
        const responde = await fetch('/buscar-dados-coordenadas', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(chamada_da_funcao)
        });

        if (!responde.ok) {
            throw new Error(`Erro na requisição: ${responde.status}`);
        }

        const data = await responde.json();

        if (data.erro) {
            throw new Error(`Erro na resposta do servidor: ${data.erro}`);
        }

        return data; // Retorna os dados recebidos do servidor
    } catch (error) {
        console.error(error);
    }
}

// Abaixo temos o conceito de Promise, tem certas ações que levam um tempo para ocorrer sendo necessário esperar, se não fosse esperada a ação não ocorreria por falta de tempo e eu não teria o resultado esperado.

//quando usar await ou não? O restante do código depende da resposta da função pra continuar, então é necessário usar await. se eu quero apenas executar uma tarefa em segundo plano independente de tempo, não seria necessário usar await.

chamada_da_funcao = await pegarLocalizacao(options);