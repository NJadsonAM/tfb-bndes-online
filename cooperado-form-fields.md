# Mapeamento inicial do formulário de cooperado por produto

Fonte analisada: `/home/ubuntu/upload/FormulárioCAPITALDEGIROPMEV122.07IOFER.xlsx-FormulárioCréditoPME-combinado.pdf`

## Blocos comuns observados

| Bloco | Campos observados |
|---|---|
| Identificação | Nome do cooperado, ano da proposta, produto, programa/linha financiamento, condição operacional |
| Informações da contratação | Data da contratação, data da primeira amortização BNDES |
| Beneficiária | CNPJ/CPF, valor/porte, cor ou etnia, receita operacional bruta, receita operacional anual bruta do grupo econômico, renda efetiva, data, CNPJ do líder do grupo, caracterização do capital social, e-mail, celular, agência/cooperativa |
| Enquadramento | Código CNAE de enquadramento, local do investimento, CNPJ do investimento |
| Informações do investimento | Objetivo, data de solicitação ao agente financeiro |
| Condições da operação | Carência, amortização, pagamento de juros na carência, custo financeiro da 1ª participação, momento de fixação da taxa, apresentação de financiamento, prazo para envio do pedido de liberação, remuneração do agente financeiro, nível de participação do BNDES, valor total do financiamento |
| Informações complementares | CNPJ da cooperativa singular de crédito |

## Campos específicos observados por produto

| Produto | Campos adicionais observados |
|---|---|
| Crédito PME | Informações adicionais de refinanciamento, incluindo objetivo de refinanciamento e contrato de referência |
| Finame BK | Número do CRTRC, sociedade controlada por fundo equity?, contato, TAC, número de empregados antes do projeto, número de empregados após o projeto, itens de investimento com tipo, código CFI, quantidade, valor unitário e valor financiado do item |
| Finame Materiais | CTT/SCSN elegível, detalhamento livre dos itens financiados |
| Procapcred / Capital de giro | Informações de garantia, principal garantia da operação, percentual coberto pela principal garantia |

## Observações para a implementação

1. O simulador deve ter um bloco de dados do cooperado persistente na tela, independente do cálculo.
2. O PDF da proposta deve incorporar os dados cadastrais e operacionais preenchidos.
3. Os campos condicionais devem variar conforme o produto selecionado, mantendo um núcleo comum compartilhado.
4. Há vários campos do formulário oficial que são derivados da simulação e podem ser preenchidos automaticamente pelo sistema.
