# Guia Rápido: APIs do OpenStreetMap (Overpass e Nominatim)

Este resumo explica o que cada API retorna e o significado das principais chaves no formato JSON.

---

## 1. Overpass API (Overpass Turbo)
**O que faz:** Busca lugares, estabelecimentos e estruturas próximas usando filtros (como cafeterias, hospitais ou ruas) a partir de coordenadas.

### Chaves Principais (Raiz)
* **`version` / `generator`:** Versão do formato de dados e do motor da API.
* **`osm3s`:** Metadados do banco de dados, contendo a data da última atualização (`timestamp_osm_base`) e direitos autorais (`copyright`).
* **`elements`:** Lista principal com todos os lugares encontrados na busca.

### Chaves de cada item em `elements`
* **`type`:** Formato do objeto no mapa (`node` = ponto único, `way` = rua ou área, `relation` = conjunto de áreas).
* **`id`:** Identificador numérico único do local no OpenStreetMap.
* **`lat` / `lon`:** Latitude e longitude exatas do local.
* **`tags`:** Dicionário com os detalhes cadastrados do lugar.

### Principais `tags` de estabelecimentos
* **`amenity`:** Categoria do local (ex: `cafe`, `restaurant`, `pharmacy`).
* **`name`:** Nome do estabelecimento (pode vir ausente se ninguém cadastrou no mapa).
* **`cuisine`:** Especialidade culinária (ex: `coffee_shop`).
* **`opening_hours`:** Horário de funcionamento no padrão internacional (ex: `Mo-Fr 07:00-20:00`).
* **`outdoor_seating`:** Indica se há mesas ao ar livre (`yes` ou `no`).
* **`contact:instagram` / `website`:** Redes sociais e site oficial.
* **`check_date`:** Data da última verificação presencial dos dados.

---

## 2. Nominatim API (Geocodificação Reversa)
**O que faz:** Converte coordenadas geográficas (`lat` e `lon`) em um endereço legível (rua, bairro, cidade, país) ou faz o caminho inverso.

### Chaves Principais (Raiz)
* **`place_id`:** Identificador interno do lugar dentro do banco de dados do Nominatim.
* **`osm_type` / `osm_id`:** Tipo (`node`, `way`) e ID original do objeto no OpenStreetMap.
* **`lat` / `lon`:** Coordenadas centrais do endereço encontrado.
* **`display_name`:** Endereço completo formatado em uma única linha de texto (pronto para exibir na tela).
* **`class` / `type`:** Categoria geral e específica do ponto (ex: `highway` e `residential` para rua residencial).
* **`address`:** Dicionário detalhado separando cada parte do endereço (retornado quando se usa `addressdetails=1` na URL).

### Principais chaves dentro de `address`
* **`road`:** Nome da rua ou avenida.
* **`house_number`:** Número do imóvel (quando disponível no mapa).
* **`suburb` / `neighbourhood`:** Bairro ou região.
* **`city` / `town`:** Nome da cidade ou município.
* **`state`:** Estado ou unidade federativa.
* **`postcode`:** Código postal (CEP).
* **`country` / `country_code`:** Nome do país e sigla de duas letras em minúsculo (ex: `br`).

Em retornos de APIs REST, os erros costumam aparecer principalmente nas famílias 4xx (problemas causados pela requisição do cliente) e 5xx (problemas no servidor ou em serviços dependentes)
