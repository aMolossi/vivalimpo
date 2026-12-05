# VivaLimpo

Landing page de higienização com estimativa, comparador e atendimento.

## Como executar

Use um servidor de arquivos estáticos. Com PHP instalado, execute na raiz:

    php -S 127.0.0.1:8080 -t dist

Abra http://127.0.0.1:8080/. Para ativar o destinatário de WhatsApp, preencha o campo **whatsapp** em [dist/config.js](dist/config.js) com o código internacional e o número, apenas dígitos.

Execute os testes de regras com `node --test tests/*.test.cjs`.

## Licença

O código próprio está sob a [licença MIT](LICENSE). Marcas e imagens têm condições separadas e ficam fora dessa licença.

## Componentes de terceiros

- Ícones Lucide. O aviso está em [dist/assets/LUCIDE-LICENSE.txt](dist/assets/LUCIDE-LICENSE.txt).
