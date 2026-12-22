# Variáveis de ambiente: o que são, quando usar e como definir
 
Este documento explica o `os.environ` do Python e como definir variáveis de ambiente no Linux Mint, no Ubuntu e no Windows.
 
---
 
## 1. O que são variáveis de ambiente
 
Toda sessão do sistema operacional guarda um conjunto de pares **nome = valor** que ficam disponíveis para os programas que rodam nela. Pense nelas como um quadro de avisos compartilhado pelo sistema: qualquer programa pode ler o que está escrito ali.
 
O sistema já usa algumas delas. Por exemplo:
 
- `PATH`: lista de pastas onde o sistema procura programas.
- `HOME` (no Linux) ou `USERPROFILE` (no Windows): a pasta pessoal do usuário.
 
Você pode criar as suas. Foi o que fizemos com `GEOAPIFY_KEY`, que guarda a chave de acesso à API.
 
---
 
## 2. O que é o `os.environ`
 
`os.environ` é a forma de o Python ler esse quadro de avisos. Ele se comporta como um dicionário: você pede uma chave pelo nome e recebe o valor.
 
```python
import os
 
chave = os.environ["GEOAPIFY_KEY"]
```
 
### Diferença entre `[]` e `.get()`
 
```python
chave = os.environ["GEOAPIFY_KEY"]        # se a variável não existir, o programa quebra com KeyError
chave = os.environ.get("GEOAPIFY_KEY")    # se não existir, devolve None e o programa continua
```
 
Com `[]`, o erro aparece na hora, mas ele é pouco explicativo. Com `.get()`, você pode checar o caso e mostrar uma mensagem clara:
 
```python
chave = os.environ.get("GEOAPIFY_KEY")
if chave is None:
    raise RuntimeError("Defina a variável GEOAPIFY_KEY antes de rodar o app.")
```
 
Essa checagem é uma boa prática: ela transforma um erro confuso em uma instrução do que fazer.
 
---
 
## 3. Quando usar
 
Use variáveis de ambiente para valores que:
 
1. **São sensíveis**, como chaves de API e senhas. Se ficarem escritos no código, qualquer pessoa com acesso ao arquivo (ou ao repositório no GitHub) pode usá-los.
2. **Mudam entre ambientes**, como o endereço de um banco de dados que é diferente no seu computador e no servidor.
 
### Por que não escrever direto no código
 
```python
# ruim: a chave vai junto para o GitHub
chave = "abc123-minha-chave-secreta"
 
# melhor: a chave fica fora do código
chave = os.environ.get("GEOAPIFY_KEY")
```
 
Se você fizer um commit com a chave escrita direto, ela fica no histórico do repositório, mesmo que você apague depois. Por isso, a regra é: **chave nunca no código**.
 
---
 
## 4. Definir no Linux Mint e no Ubuntu
 
Os dois usam o mesmo shell, o **bash**, então os comandos são iguais. Abra o terminal e use os comandos abaixo.
 
### Opção A: só na sessão atual do terminal
 
Vale enquanto a janela do terminal estiver aberta:
 
```bash
export GEOAPIFY_KEY="sua_chave_aqui"
python3 app.py
```
 
### Opção B: só para uma execução
 
A variável existe apenas durante aquele comando:
 
```bash
GEOAPIFY_KEY="sua_chave_aqui" python3 app.py
```
 
### Opção C: de forma permanente
 
Adicione a linha ao final do arquivo `~/.bashrc`, que é carregado toda vez que você abre um terminal:
 
```bash
echo 'export GEOAPIFY_KEY="sua_chave_aqui"' >> ~/.bashrc
source ~/.bashrc
```
 
O `source` aplica a mudança ao terminal atual, sem precisar fechar e abrir.
 
> Se o seu terminal usar **zsh** (verifique com `echo $SHELL`), troque `~/.bashrc` por `~/.zshrc`.
 
### Conferir
 
```bash
echo $GEOAPIFY_KEY
```
 
Se aparecer a chave, a variável está definida. Se aparecer uma linha vazia, não está.
 
### Para remover
 
Na opção C, apague a linha do `~/.bashrc` e rode `source ~/.bashrc`. Na opção A, feche o terminal ou rode `unset GEOAPIFY_KEY`.
 
---
 
## 5. Definir no Windows
 
O Windows tem comandos diferentes. Use o **PowerShell**.
 
### Opção A: só na sessão atual do terminal
 
```powershell
$env:GEOAPIFY_KEY = "sua_chave_aqui"
py app.py
```
 
Vale enquanto a janela do PowerShell estiver aberta.
 
### Opção B: de forma permanente, pelo terminal
 
```powershell
setx GEOAPIFY_KEY "sua_chave_aqui"
```
 
Importante:
- O `setx` grava a variável para o futuro, mas **não** a aplica ao terminal que está aberto. Feche e abra um novo PowerShell antes de usar.
- Se o valor contiver espaços ou caracteres especiais, mantenha entre aspas.
 
### Opção C: de forma permanente, pela interface gráfica
 
1. Pressione `Win` e pesquise por **"Editar as variáveis de ambiente do sistema"**.
2. Clique em **Variáveis de Ambiente**.
3. Em **Variáveis do usuário**, clique em **Novo**.
4. Nome: `GEOAPIFY_KEY`. Valor: a sua chave.
5. Clique em OK e feche todas as janelas. Abra um novo terminal para a mudança valer.
 
### Conferir
 
```powershell
echo $env:GEOAPIFY_KEY
```
 
Se aparecer a chave, está definida. Se aparecer vazio, não está.
 
### Para remover
 
```powershell
Remove-Item Env:GEOAPIFY_KEY
```
 
Esse comando remove só da sessão atual. Para remover a versão permanente, use a interface gráfica.
 
---
 
## 6. Diferença entre os métodos
 
| Método | Vale para | Precisa reiniciar o terminal? |
|---|---|---|
| `export` (Linux) ou `$env:` (Windows) | Só a sessão atual | Não, mas some ao fechar o terminal |
| Uma execução com `VAR=... comando` (Linux) | Só aquele comando | Não |
| `~/.bashrc` ou `~/.zshrc` (Linux) | Todos os terminais novos | Sim, ou use `source` |
| `setx` ou interface gráfica (Windows) | Todos os terminais novos | Sim, abra um novo PowerShell |
 
---
 
## 7. Cuidados
 
- **Não coloque a chave em arquivos que vão para o GitHub.** Se a chave vazar, revogue-a no painel da Geoapify e gere outra.
- **O botão "Run" do VS Code pode não enxergar a variável** definida só num terminal. Se isso acontecer, rode `python3 app.py` (Linux) ou `py app.py` (Windows) pelo terminal integrado do VS Code, que carrega as variáveis da sessão.
- **Alternativa com arquivo `.env`:** você pode guardar as variáveis num arquivo chamado `.env`, lido com a biblioteca `python-dotenv`. Nesse caso, adicione `.env` ao `.gitignore` para ele nunca ser enviado ao GitHub.
 
---
 
## 8. Resumo
 
1. Variável de ambiente é um valor guardado pelo sistema, disponível para os programas.
2. No Python, lemos com `os.environ.get("NOME")`.
3. Use para chaves e senhas, para não expor nada no código nem no GitHub.
4. No Linux Mint e no Ubuntu, use `export` para a sessão ou `~/.bashrc` para o permanente.
5. No Windows, use `$env:` para a sessão, `setx` ou a interface gráfica para o permanente.
6. Confira sempre com `echo $NOME` (Linux) ou `echo $env:NOME` (Windows).
 