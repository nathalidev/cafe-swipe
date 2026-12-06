var options = {
    enableHighAccuracy: true, //Pede a localização mais precisa possível (usa o GPS real do celular em vez de só estimar pelo Wi-Fi)
    timeout: 12000, //Tempo máximo de espera pela localização (em milissegundos)
    maximumAge: 0, //Obriga o navegador a buscar a posição atual na hora, sem reaproveitar uma localização antiga que tenha ficado salva na memória (cache).
};

function success(pos) {
    var crd = pos.coords;

    console.log("Coordenadas: ", crd);

    console.log("Sua posição atual é:");
    console.log("Latitude : " + crd.latitude);
    console.log("Longitude: " + crd.longitude);
    console.log("Margem de erro em metros: " + crd.accuracy + " metros.");
    document.getElementById("location").innerHTML = "Sua posição atual é: Latitude: " + crd.latitude + ", Longitude: " + crd.longitude;
}

function error(err) {
    console.warn(`Erro: ${err.code}\n${err.message}`);
    document.getElementById("location").innerHTML = "Erro ao obter localização: " + err.message;
}

var watchId = navigator.geolocation.watchPosition(success, error, options);
navigator.geolocation.clearWatch(watchId); //Para de monitorar a posição do usuário