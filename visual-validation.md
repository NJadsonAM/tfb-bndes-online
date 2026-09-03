# Validação visual do simulador

A captura desktop após o refinamento confirmou uma assinatura CrediSIS textual sem imagem quebrada, hero institucional em verde profundo, hierarquia tipográfica com Space Grotesk/Inter, abas de produtos, status de sincronização e formulário com cards de leitura clara. A tabela de abas permanece navegável horizontalmente e o conteúdo principal mantém largura confortável.

A primeira captura mobile mostrou que o status de sincronização ficava estreito quando o botão compartilhava a mesma linha do texto. O CSS foi ajustado para uma grade de duas colunas, mantendo o ícone à esquerda, o texto em largura integral e o botão em uma linha própria.

A segunda captura mobile confirmou a correção: o status agora é legível, o botão ocupa a largura disponível, o hero não sofre overflow, as abas permanecem horizontais e o início do formulário é acessível com campos empilhados.
A primeira inspeção automatizada via Chromium preencheu os campos, mas as capturas retornaram o topo da página; portanto, elas não foram consideradas evidência da tabela ou do modal. A validação seguirá verificando explicitamente a presença do painel de resultados antes de capturar o estado final.
A inspeção automatizada corrigida confirmou o fluxo mobile completo: os campos obrigatórios foram preenchidos, a simulação foi gerada sem erro (`hasResults: true`, `hasErrors: false`), a captura do painel mostrou regras, resumo financeiro e o início do cronograma com tabela em container rolável, e a captura do modal confirmou conteúdo rolável, dados da proposta e ações empilhadas para os PDFs. A faixa fixa do ambiente de preview aparece nas capturas, mas não faz parte do site publicado.
