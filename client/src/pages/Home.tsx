import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, Clock3, FileDown, RefreshCw, ShieldCheck, TrendingUp } from "lucide-react";
import { buildProposalPdf, type ProposalPdfAudience } from "@/lib/proposalPdf";
import { trpc } from "@/lib/trpc";
import { annualRateFor, calculateCapitalYield, calculateSimulation, canUseTfb, maxPeriods, PERIOD_LABEL, PERIOD_MULTIPLIER, PRODUCTS, tfbForMonths, type Amortization, type Periodicity, type ProductKey } from "@shared/simulator";
import { buildCooperadoPdfRows, cooperativeDirectory, type CooperadoPdfData, type InvestmentItem } from "@shared/proposal";
import { formatCpfCnpj, formatMoneyInput, formatPhone, isValidCpfCnpj, isValidPhone, parseMoneyInput } from "@/lib/inputMasks";
import { revenueBandFor, revenueMatchesSize } from "@/lib/revenueBands";

type CooperadoData = CooperadoPdfData & {
    name: string; document: string; phone: string; email: string; agency: string; cooperative: string; cooperativeCode: string; cooperativeCnpj: string; size: string; incomeType: string; colorOrEthnicity: string; capitalSocialCharacterization: string; investmentCnpj: string; investmentForImplementation: string; cnae: string; investmentLocation: string; investmentState: string; objective: string; annualRevenue: string; groupRevenue: string; leaderDocument: string; employeesBefore: string; employeesAfter: string; contractReference: string; investmentDetails: string; investmentItems: InvestmentItem[]; guarantee: string;
};

const emptyInvestmentItem = (): InvestmentItem => ({ objective: "", cfiCode: "", quantity: "", unitValue: "", financedValue: "" });

const initialCooperadoData: CooperadoData = {
  name: "", document: "", phone: "", email: "", agency: "", cooperative: "", cooperativeCode: "", cooperativeCnpj: "", size: "Microempresa", incomeType: "Efetiva", colorOrEthnicity: "Não se aplica", capitalSocialCharacterization: "", investmentCnpj: "", investmentForImplementation: "Não", cnae: "", investmentLocation: "", investmentState: "", objective: "", annualRevenue: "", groupRevenue: "", leaderDocument: "", employeesBefore: "", employeesAfter: "", contractReference: "", investmentDetails: "", investmentItems: [emptyInvestmentItem()], guarantee: "",
};

const procapcredFixedData = {
  objective: "Outro",
  guarantee: "Sem Garantia",
  cnae: "K6424704: COOPERATIVAS DE CREDITO RURAL",
} as const;

function onlyDigits(value: string) { return value.replace(/\D/g, ""); }

function validateCooperado(data: CooperadoData, productKey: ProductKey) {
  const errors: string[] = [];
  if (!data.name.trim()) errors.push("Informe o nome do cooperado.");
  if (!data.document.trim()) errors.push("Informe o CPF ou CNPJ do cooperado.");
  else if (!isValidCpfCnpj(data.document)) errors.push("Informe um CPF ou CNPJ válido do cooperado.");
  if (!data.phone.trim()) errors.push("Informe o celular do cooperado.");
  else if (!isValidPhone(data.phone)) errors.push("Informe um celular válido com DDD.");
  if (!data.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push("Informe um e-mail válido do cooperado.");
  if (!data.cooperative.trim()) errors.push("Selecione a cooperativa do cooperado.");
  const isCnpj = onlyDigits(data.document).length === 14;
  if (!isCnpj && !data.investmentLocation.trim()) errors.push("Informe a cidade do cooperado.");
  if (!isCnpj && !data.investmentState.trim()) errors.push("Informe a sigla do estado (UF) do cooperado.");
  if (isCnpj && !data.capitalSocialCharacterization.trim()) errors.push("Selecione a caracterização do capital social para CNPJ.");
  const revenueBand = revenueBandFor(data.size);
  const annualRevenue = parseMoneyInput(data.annualRevenue);
  const groupRevenue = parseMoneyInput(data.groupRevenue);
  if (isCnpj && annualRevenue <= 0) errors.push("Informe a Receita operacional anual para classificar o porte da pessoa jurídica.");
  if (annualRevenue > 0 && !revenueMatchesSize(annualRevenue, revenueBand)) errors.push(`A Receita operacional anual não corresponde ao porte selecionado (${revenueBand.label}).`);
  if (groupRevenue > 0 && !revenueMatchesSize(groupRevenue, revenueBand)) errors.push(`A Receita anual do grupo não corresponde ao porte selecionado (${revenueBand.label}).`);
  if (productKey === "procapcred" && isCnpj && data.investmentForImplementation !== "Sim" && !data.investmentCnpj.trim()) errors.push("O CNPJ do investimento é obrigatório para o Procapcred quando a operação não é destinada à implantação.");
  if (productKey !== "finamebk" && productKey !== "materiais" && !data.objective.trim()) errors.push("Informe o objetivo do investimento.");
  if (productKey === "finamebk" || productKey === "materiais") {
    const items = data.investmentItems ?? [];
    if (!items.length) errors.push("Adicione pelo menos um item de investimento.");
    items.forEach((item, index) => {
      const label = `Item ${index + 1}`;
      if (!item.objective.trim()) errors.push(`${label}: informe o objetivo.`);
      if (productKey === "finamebk" && !item.cfiCode.trim()) errors.push(`${label}: informe o código CFI.`);
      if (!item.quantity.trim() || Number(item.quantity.replace(",", ".")) <= 0) errors.push(`${label}: informe uma quantidade maior que zero.`);
      if (parseMoneyInput(item.unitValue) <= 0) errors.push(`${label}: informe o valor unitário.`);
      if (parseMoneyInput(item.financedValue) <= 0) errors.push(`${label}: informe o valor financiado.`);
    });
  }
  if (productKey === "pme" && !data.contractReference.trim()) errors.push("Informe o contrato de referência do Crédito PME.");
  return errors;
}

const cooperativeOptions = cooperativeDirectory.map(item => [item.name, item.code, item.cnpj] as const);
const sizeOptions = ["Microempresa", "Pequena Empresa", "Média Empresa I", "Média Empresa II", "Grande Empresa"];
const incomeOptions = ["Efetiva", "Prevista"];
const colorOptions = ["Não se aplica", "Branca", "Preta", "Parda", "Amarela", "Indígena"];
const capitalSocialOptions = [
  "Empresa brasileira sem participação estrangeira",
  "Empresa brasileira com participação estrangeira inferior a 50% e controle estrangeiro",
  "Empresa brasileira com participação estrangeira inferior a 50% e controle nacional",
  "Empresa brasileira com participação estrangeira maior ou igual a 50%",
];

const tabs: { key: ProductKey; label: string }[] = [
  { key: "procapcred", label: "Procapcred" },
  { key: "move", label: "Move Motoristas" },
  { key: "pme", label: "Crédito PME" },
  { key: "procdd", label: "PRO CDD" },
  { key: "materiais", label: "Finame Materiais" },
  { key: "finamebk", label: "Finame BK" },
];

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const number = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const tfbNumber = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const dateTime = (value?: string) => value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

function formatDateLabel(value?: string) {
  if (!value) return "Sem cotação";
  const [day, month, year] = value.split(".");
  return day && month && year ? `${day}/${month}/${year}` : value;
}

export default function Home() {
  const [productKey, setProductKey] = useState<ProductKey>("procapcred");
  const [periodicity, setPeriodicity] = useState<Periodicity>("mensal");
  const [term, setTerm] = useState(60);
  const [grace, setGrace] = useState(0);
  const [amount, setAmount] = useState(50000);
  const [amortization, setAmortization] = useState<Amortization>("SAC");
  const [releaseDays, setReleaseDays] = useState<30 | 90>(30);
  const [cooperativeSpread, setCooperativeSpread] = useState(0.5);
  const [cooperado, setCooperado] = useState<CooperadoData>(initialCooperadoData);
  const [subproductId, setSubproductId] = useState(PRODUCTS.procapcred.subproducts[0].id);
  const [errors, setErrors] = useState<string[]>([]);
  const [showProposalPreview, setShowProposalPreview] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof calculateSimulation> | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const autoSyncTriggered = useRef(false);

  const product = PRODUCTS[productKey];
  const isCnpj = onlyDigits(cooperado.document).length === 14;
  const subproduct = product.subproducts.find(item => item.id === subproductId) ?? product.subproducts[0];
  const cached = trpc.tfb.cached.useQuery(undefined, { staleTime: 60_000 });
  const utils = trpc.useUtils();
  const sync = trpc.tfb.sync.useMutation({
    onSuccess: async data => {
      await utils.tfb.cached.invalidate();
      setSyncMessage(`Sincronizado em ${dateTime(data.data?.synchronizedAt)}.`);
    },
    onError: error => setSyncMessage(`Falha na sincronização automática: ${error.message}`),
  });

  useEffect(() => {
    if (cached.isLoading || cached.isError || autoSyncTriggered.current || sync.isPending) return;
    if (!cached.data?.data?.isSynchronizedToday) {
      autoSyncTriggered.current = true;
      sync.mutate();
    }
  }, [cached.data?.data?.isSynchronizedToday, cached.isLoading, cached.isError, sync.isPending]);

  const rates = releaseDays === 30 ? cached.data?.data?.taxas30 : cached.data?.data?.taxas90;
  const months = term * PERIOD_MULTIPLIER[periodicity];
  const tfb = product.hasTfb && rates ? tfbForMonths(rates, months) : null;
  const annualRate = annualRateFor({ product, subproduct, tfb, cooperativeSpread });
  const cacheReady = canUseTfb(cached.data?.data) && Boolean(rates);
  const cooperadoErrors = validateCooperado(cooperado, productKey);
  const maxTerm = maxPeriods(product, periodicity);
  const capitalYield = productKey === "procapcred" && result && cached.data?.data?.selicRate ? calculateCapitalYield({ amount, months, annualSelic: cached.data.data.selicRate, interestOperation: result.totalInterest, iofOperation: result.iof }) : null;

  useEffect(() => {
    const nextProduct = PRODUCTS[productKey];
    const nextSubproduct = nextProduct.subproducts[0];
    setSubproductId(nextSubproduct.id);
    setTerm(current => Math.min(current, maxPeriods(nextProduct, periodicity)));
    setGrace(productKey === "procapcred" ? 0 : current => Math.min(current, Math.floor(nextProduct.maxGraceMonths / PERIOD_MULTIPLIER[periodicity])));
    if (productKey === "procapcred") setCooperado(current => ({ ...current, ...procapcredFixedData, agency: "", cooperative: "", cooperativeCode: "", cooperativeCnpj: "", investmentCnpj: "" }));
    setResult(null);
    setErrors([]);
  }, [productKey]);

  useEffect(() => {
    setTerm(current => Math.min(current, maxTerm));
    setGrace(productKey === "procapcred" ? 0 : current => Math.min(current, Math.floor(product.maxGraceMonths / PERIOD_MULTIPLIER[periodicity])));
    setResult(null);
  }, [periodicity, maxTerm, product.maxGraceMonths]);

  const validation = useMemo(() => {
    const nextErrors: string[] = [];
    if (!Number.isFinite(amount) || amount <= 0) nextErrors.push("Informe um valor solicitado maior que zero.");
    if (amount > subproduct.ceiling) nextErrors.push(`O teto desta submodalidade é ${money.format(subproduct.ceiling)}.`);
    if (term <= 0 || term > maxTerm) nextErrors.push(`O prazo deve estar entre 1 e ${maxTerm} ${PERIOD_LABEL[periodicity].toLowerCase()}(s).`);
    const maxGracePeriods = Math.floor(product.maxGraceMonths / PERIOD_MULTIPLIER[periodicity]);
    if (productKey === "procapcred" && grace !== 0) nextErrors.push("O Procapcred não permite carência; mantenha o campo em 0.");
    if (productKey !== "procapcred" && (grace < 0 || grace > maxGracePeriods)) nextErrors.push(`A carência máxima é de ${maxGracePeriods} ${PERIOD_LABEL[periodicity].toLowerCase()}(s).`);
    if (grace >= term && grace > 0) nextErrors.push("A carência não pode ser igual ou superior ao prazo total.");
    if (productKey === "move" && grace > 0) nextErrors.push("A linha Move Motoristas não permite carência.");
    if (product.hasTfb && !cacheReady) nextErrors.push("A TFB oficial ainda não foi sincronizada.");
    return nextErrors;
  }, [amount, subproduct.ceiling, term, maxTerm, periodicity, grace, product.maxGraceMonths, productKey, product.hasTfb, cacheReady]);

  function changeProduct(next: ProductKey) {
    setProductKey(next);
  }

  function updateCooperado(field: keyof CooperadoData, value: string) {
    setCooperado(current => ({ ...current, [field]: value }));
  }

  function updateInvestmentItem(index: number, field: keyof InvestmentItem, value: string) {
    setCooperado(current => ({ ...current, investmentItems: current.investmentItems.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item) }));
  }

  function addInvestmentItem() {
    setCooperado(current => ({ ...current, investmentItems: [...current.investmentItems, emptyInvestmentItem()] }));
  }

  function removeInvestmentItem(index: number) {
    setCooperado(current => ({ ...current, investmentItems: current.investmentItems.filter((_, itemIndex) => itemIndex !== index) }));
  }

  const proposalCooperado = { ...cooperado, investmentDetails: cooperado.investmentItems.map((item, index) => `${index + 1}. ${item.objective} | CFI ${item.cfiCode} | Qtd. ${item.quantity} | Unitário ${item.unitValue} | Financiado ${item.financedValue}`).join("\n") };

  function calculate() {
    const allErrors = [...cooperadoErrors, ...validation];
    if (allErrors.length) {
      setErrors(allErrors);
      setResult(null);
      return;
    }
    setErrors([]);
    setResult(calculateSimulation({ amount, term, grace, periodicity, amortization, annualRate, iofExempt: product.iofExempt }));
  }

  function exportProposalPdf(audience: ProposalPdfAudience = "cooperativa") {
    if (!result) return;
    const { doc } = buildProposalPdf({
      cooperado: proposalCooperado,
      productKey,
      productTitle: product.title,
      subproductName: subproduct.name,
      amount,
      periodicity,
      term,
      months,
      grace,
      amortization,
      releaseDays,
      hasTfb: product.hasTfb,
      tfb,
      fixedRate: subproduct.fixedRate ?? null,
      spreadBndes: subproduct.spreadBndes ?? 0,
      cooperativeSpread,
      annualRate,
      result,
      capitalYield,
      logoDataUrl: undefined,
      audience,
    });
    const recipient = audience === "cooperado" ? "cooperado" : "cooperativa";
    doc.save(`proposta-${recipient}-${productKey}-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-lockup" aria-label="CrediSIS Cooperativa de Crédito">
            <div className="brand-mark" aria-hidden="true">C</div>
            <div className="brand-wordmark"><strong>CrediSIS</strong><span>Cooperativa de crédito</span></div>
          </div>
        </div>
        <div className="topbar-copy"><span>SIMULADOR INTEGRADO</span><strong>Taxas oficiais e cronograma operacional</strong></div>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">SIMULADOR FINANCEIRO</p>
          <h1>Escolha uma linha BNDES e simule com a TFB oficial.</h1>
          <p className="hero-copy">Todos os cálculos usam a cotação disponível no cache central. Sem cotação sincronizada, a simulação permanece bloqueada.</p>
        </div>
        <div className="hero-badge"><ShieldCheck size={20} /><span>Fonte oficial<br /><strong>BNDES</strong></span></div>
      </section>

      <nav className="product-tabs" aria-label="Produtos BNDES">
        {tabs.map(tab => <button key={tab.key} className={productKey === tab.key ? "tab active" : "tab"} onClick={() => changeProduct(tab.key)}>{tab.label}<ChevronRight size={15} /></button>)}
      </nav>

      <section className="status-strip" aria-live="polite">
        <div className={product.hasTfb && !cacheReady ? "status-icon pending" : "status-icon ready"}>{product.hasTfb && !cacheReady ? <Clock3 size={18} /> : <CheckCircle2 size={18} />}</div>
        <div className="status-content"><strong>{!product.hasTfb ? "Move Motoristas não utiliza TFB" : sync.isPending ? "Atualizando TFB oficial automaticamente" : cacheReady ? `TFB oficial sincronizada — cotação ${formatDateLabel(cached.data?.data?.quoteDate)}` : "TFB oficial aguardando sincronização"}</strong><span>{!product.hasTfb ? "Esta linha utiliza a taxa fixa própria do produto e pode ser simulada sem sincronização da TFB." : cacheReady ? `Última atualização: ${dateTime(cached.data?.data?.synchronizedAt)} · Série de liberação: até ${releaseDays} dias` : "O cálculo das linhas indexadas à TFB fica bloqueado até o backend confirmar as quatro taxas oficiais."}</span></div>
        {product.hasTfb && <button className="sync-button" onClick={() => sync.mutate()} disabled={sync.isPending}><RefreshCw size={16} className={sync.isPending ? "spin" : ""} />{sync.isPending ? "Sincronizando" : "Sincronizar BNDES"}</button>}
      </section>
      {syncMessage && <p className={syncMessage.startsWith("Falha") ? "sync-message error" : "sync-message"} role="status">{syncMessage}</p>}

      <div className="workspace">
        <section className="panel cooperator-panel">
          <div className="panel-heading"><div><p className="eyebrow">DADOS DO COOPERADO</p><h2>Cadastro para a proposta</h2></div><span className="product-code">OBRIGATÓRIO</span></div>
          <p className="form-help">Preencha os dados do cooperado. Eles serão incorporados à proposta PDF e os campos específicos aparecem conforme o produto selecionado.</p>
          <div className="form-grid cooperator-grid">
            <label className="field wide"><span>Nome do cooperado *</span><input value={cooperado.name} onChange={event => updateCooperado("name", event.target.value)} placeholder="Nome completo ou razão social" /></label>
            <label className="field"><span>CPF / CNPJ *</span><input value={formatCpfCnpj(cooperado.document)} onChange={event => updateCooperado("document", formatCpfCnpj(event.target.value))} placeholder="000.000.000-00" inputMode="numeric" /></label>
            <label className="field"><span>Porte</span><select value={cooperado.size} onChange={event => updateCooperado("size", event.target.value)}>{sizeOptions.map(option => <option key={option}>{option}</option>)}</select></label>
            <label className="field"><span>Renda</span><select value={cooperado.incomeType} onChange={event => updateCooperado("incomeType", event.target.value)}>{incomeOptions.map(option => <option key={option}>{option}</option>)}</select></label>
            <label className="field"><span>Cor ou etnia</span><select value={cooperado.colorOrEthnicity} onChange={event => updateCooperado("colorOrEthnicity", event.target.value)}>{colorOptions.map(option => <option key={option}>{option}</option>)}</select></label>
            <label className="field wide"><span>Caracterização do capital social {isCnpj ? "*" : "(opcional)"}</span><select aria-required={isCnpj} value={cooperado.capitalSocialCharacterization} onChange={event => updateCooperado("capitalSocialCharacterization", event.target.value)}><option value="">Selecione uma opção</option>{capitalSocialOptions.map(option => <option key={option}>{option}</option>)}</select></label>
            <label className="field"><span>Celular *</span><input type="tel" value={cooperado.phone} onChange={event => updateCooperado("phone", formatPhone(event.target.value))} placeholder="(00) 00000-0000" /></label>
            <label className="field"><span>E-mail *</span><input type="email" value={cooperado.email} onChange={event => updateCooperado("email", event.target.value)} placeholder="cooperado@empresa.com.br" /></label>
            <label className="field"><span>Agência</span><input value={cooperado.agency} onChange={event => updateCooperado("agency", event.target.value)} placeholder="Número da agência" disabled={productKey === "procapcred" || Boolean(cooperado.cooperative)} /></label>
            <label className="field"><span>Cooperativa *</span><select value={cooperado.cooperative} onChange={event => { const option = cooperativeOptions.find(item => item[0] === event.target.value); setCooperado(current => ({ ...current, cooperative: event.target.value, cooperativeCode: option?.[1] ?? "", cooperativeCnpj: option?.[2] ?? "", agency: option?.[1] ?? "", investmentCnpj: productKey === "procapcred" && current.investmentForImplementation !== "Sim" ? option?.[2] ?? "" : productKey === "procapcred" ? "" : current.investmentCnpj })); }}><option value="">Selecione a cooperativa</option>{cooperativeOptions.map(([label, code]) => <option value={label} key={code}>{label}</option>)}</select></label><label className="field"><span>CNPJ da cooperativa singular de crédito</span><input value={cooperado.cooperativeCnpj} readOnly aria-readonly="true" placeholder="Selecione a cooperativa" /></label>
            {productKey === "procapcred" ? <>{isCnpj && <label className="field wide"><span>Operação destinada à implantação? *</span><select value={cooperado.investmentForImplementation} onChange={event => { const value = event.target.value; setCooperado(current => ({ ...current, investmentForImplementation: value, investmentCnpj: value === "Sim" ? "" : current.cooperativeCnpj })); }}><option value="Não">Não</option><option value="Sim">Sim</option></select></label>}{isCnpj ? <label className="field wide"><span>CPF/CNPJ do investimento {cooperado.investmentForImplementation !== "Sim" ? "*" : "(dispensado para implantação)"}</span><input value={cooperado.investmentForImplementation === "Sim" ? "Dispensado para operação destinada à implantação" : cooperado.investmentCnpj} disabled /></label> : <label className="field wide"><span>CPF/CNPJ do investimento *</span><input value={cooperado.investmentCnpj} disabled /></label>}</> : <label className="field wide"><span>CPF/CNPJ do investimento</span><input value={cooperado.document} disabled /></label>}
            <label className="field"><span>Código CNAE</span><input value={productKey === "procapcred" ? procapcredFixedData.cnae : cooperado.cnae} onChange={event => updateCooperado("cnae", event.target.value)} placeholder="00.00-0-00" disabled={productKey === "procapcred"} /></label>
            <label className="field"><span>Receita operacional anual {isCnpj ? "*" : ""}</span><input value={cooperado.annualRevenue} onChange={event => updateCooperado("annualRevenue", formatMoneyInput(event.target.value))} placeholder="R$ 0,00" inputMode="decimal" /></label>
            <label className="field"><span>Receita anual do grupo</span><input value={cooperado.groupRevenue} onChange={event => updateCooperado("groupRevenue", formatMoneyInput(event.target.value))} placeholder="R$ 0,00" inputMode="decimal" /></label>
            <div className="field wide revenue-guidance"><span>Faixa de receita para o porte selecionado</span><small>{revenueBandFor(cooperado.size).label}. A Receita operacional anual e a Receita anual do grupo devem permanecer na mesma faixa.</small></div>
            <label className="field"><span>CNPJ do líder do grupo</span><input value={formatCpfCnpj(cooperado.leaderDocument)} onChange={event => updateCooperado("leaderDocument", formatCpfCnpj(event.target.value))} placeholder="00.000.000/0000-00" inputMode="numeric" /></label>
            <label className="field"><span>Cidade {isCnpj ? "(opcional)" : "*"}</span><input value={cooperado.investmentLocation} onChange={event => updateCooperado("investmentLocation", event.target.value)} placeholder="Nome da cidade" /></label>
            <label className="field"><span>Sigla do estado (UF) {isCnpj ? "(opcional)" : "*"}</span><select value={cooperado.investmentState} onChange={event => updateCooperado("investmentState", event.target.value)}><option value="">Selecione a UF</option>{["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"].map(state => <option key={state}>{state}</option>)}</select></label>
            {productKey !== "finamebk" && productKey !== "materiais" && <label className="field wide"><span>Objetivo do investimento *</span><textarea value={productKey === "procapcred" ? procapcredFixedData.objective : cooperado.objective} onChange={event => updateCooperado("objective", event.target.value)} placeholder="Descreva a finalidade do financiamento" rows={2} disabled={productKey === "procapcred"} /></label>}
            {productKey === "pme" && <label className="field wide"><span>Contrato de referência / refinanciamento *</span><input value={cooperado.contractReference} onChange={event => updateCooperado("contractReference", event.target.value)} placeholder="Número do contrato, se aplicável" /></label>}
            {(productKey === "finamebk" || productKey === "materiais") && <div className="field wide investment-items-editor"><div className="investment-items-heading"><div><span>Itens de investimento *</span><small>Adicione ou exclua itens conforme necessário.</small></div><button type="button" className="secondary-button compact-button" onClick={addInvestmentItem}>+ Adicionar item</button></div>{cooperado.investmentItems.map((item, index) => <div className="investment-item-row" key={index}><div className="investment-item-title"><strong>Item {index + 1}</strong><button type="button" className="remove-item-button" onClick={() => removeInvestmentItem(index)} disabled={cooperado.investmentItems.length === 1}>Excluir</button></div><div className="investment-item-grid"><label className="field wide"><span>Objetivo *</span><input value={item.objective} onChange={event => updateInvestmentItem(index, "objective", event.target.value)} placeholder={productKey === "finamebk" ? "Finame - financiamento a comprador de máquina/equipamento ou serviço" : "Descreva o material financiado"} /></label><label className="field"><span>Código CFI {productKey === "finamebk" ? "*" : "(opcional)"}</span><input value={item.cfiCode} onChange={event => updateInvestmentItem(index, "cfiCode", event.target.value)} placeholder="Código CFI" /></label><label className="field"><span>Quantidade *</span><input value={item.quantity} onChange={event => updateInvestmentItem(index, "quantity", event.target.value)} placeholder="0" inputMode="decimal" /></label><label className="field"><span>Valor unitário *</span><input value={item.unitValue} onChange={event => updateInvestmentItem(index, "unitValue", formatMoneyInput(event.target.value))} placeholder="R$ 0,00" inputMode="decimal" /></label><label className="field"><span>Valor financiado do item *</span><input value={item.financedValue} onChange={event => updateInvestmentItem(index, "financedValue", formatMoneyInput(event.target.value))} placeholder="R$ 0,00" inputMode="decimal" /></label></div></div>)}</div>}
            {productKey === "finamebk" && <><label className="field"><span>Empregados antes do projeto</span><input value={cooperado.employeesBefore} onChange={event => updateCooperado("employeesBefore", event.target.value)} /></label><label className="field"><span>Empregados após o projeto</span><input value={cooperado.employeesAfter} onChange={event => updateCooperado("employeesAfter", event.target.value)} /></label></>}
            {productKey === "procapcred" && <label className="field wide"><span>Principal garantia da operação</span><input value={procapcredFixedData.guarantee} onChange={event => updateCooperado("guarantee", event.target.value)} placeholder="Ex.: sem garantia, aval, fundo garantidor" disabled /></label>}
          </div>
        </section>
        <section className="panel form-panel">
          <div className="panel-heading"><div><p className="eyebrow">CONFIGURAÇÃO DA OPERAÇÃO</p><h2>{product.title}</h2></div><span className="product-code">{productKey.toUpperCase()}</span></div>
          <div className="form-grid">
            <label className="field wide"><span>Tipo de operação</span><select value={subproduct.id} onChange={event => setSubproductId(event.target.value)}>{product.subproducts.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
            <label className="field"><span>Valor solicitado (R$)</span><input type="text" value={money.format(amount)} onChange={event => setAmount(parseMoneyInput(event.target.value))} inputMode="decimal" /></label>
            <label className="field"><span>Periodicidade</span><select value={periodicity} onChange={event => setPeriodicity(event.target.value as Periodicity)}><option value="mensal">Mensal (parcelas todo mês)</option><option value="semestral">Semestral (parcelas a cada 6 meses)</option><option value="anual">Anual (parcelas a cada 12 meses)</option></select></label>
            <label className="field"><span>Prazo total ({periodicity === "mensal" ? "meses" : periodicity === "semestral" ? "semestres" : "anos"})</span><input type="number" min="1" max={maxTerm} value={term} onChange={event => setTerm(Number(event.target.value))} /><small>Limite: {maxTerm} · equivalente a {maxTerm * PERIOD_MULTIPLIER[periodicity]} meses</small></label>
            <label className="field"><span>Carência ({periodicity === "mensal" ? "meses" : periodicity === "semestral" ? "semestres" : "anos"})</span><input type="number" min="0" max={productKey === "procapcred" ? 0 : Math.floor(product.maxGraceMonths / PERIOD_MULTIPLIER[periodicity])} value={productKey === "procapcred" ? 0 : grace} onChange={event => setGrace(Number(event.target.value))} disabled={productKey === "procapcred"} /><small>{productKey === "procapcred" ? "Fixo: 0 · sem carência" : `Máximo: ${Math.floor(product.maxGraceMonths / PERIOD_MULTIPLIER[periodicity])}`}</small></label>
            <label className="field"><span>Sistema de amortização</span><select value={amortization} onChange={event => setAmortization(event.target.value as Amortization)}><option value="SAC">SAC — amortização constante</option><option value="PRICE">Price — prestação constante</option></select></label>
            {product.hasTfb && <label className="field"><span>Liberação dos recursos</span><select value={releaseDays} onChange={event => setReleaseDays(Number(event.target.value) as 30 | 90)}><option value="30">Em até 30 dias</option><option value="90">Em até 90 dias</option></select></label>}
          </div>

          <div className="rate-card">
            <div className="rate-card-heading"><div><p className="eyebrow">COMPOSIÇÃO DA TAXA</p><h3>{product.hasTfb ? "TFB — Taxa Fixa do BNDES" : "Taxa fixa do produto"}</h3></div><TrendingUp size={22} /></div>
            <div className="rate-grid">
              <div className="rate-cell primary"><span>{product.hasTfb ? `TFB (${releaseDays} dias)` : "Taxa fixa"}</span><strong>{product.hasTfb ? (tfb == null ? "—" : `${tfbNumber.format(tfb)}% a.a.`) : `${number.format(subproduct.fixedRate ?? 0)}% a.a.`}</strong></div>
              <div className="rate-cell"><span>Spread BNDES</span><strong>{number.format(subproduct.spreadBndes ?? 0)}% a.a.</strong></div>
              <label className="rate-cell editable"><span>Spread cooperativa</span><input type="number" min="0" step="0.01" value={cooperativeSpread} onChange={event => setCooperativeSpread(Number(event.target.value))} /><em>% a.a.</em></label>
              <div className="rate-cell total"><span>Taxa da operação</span><strong>{product.hasTfb && !cacheReady ? "Bloqueada" : `${number.format(annualRate)}% a.a.`}</strong></div>
            </div>
          </div>
          {productKey === "procapcred" && cached.data?.data?.selicRate && <p className="official-selic-note">Selic oficial da Cota Capital: <strong>{number.format(cached.data.data.selicRate)}% a.a.</strong> · cotação {cached.data.data.selicQuoteDate} · <a href={cached.data.data.selicSourceUrl} target="_blank" rel="noreferrer">fonte Banco Central do Brasil</a></p>}

          {errors.length > 0 && <div className="error-box" role="alert"><AlertTriangle size={18} /><div><strong>Revise os dados antes de simular</strong>{errors.map(error => <p key={error}>{error}</p>)}</div></div>}
          <button className="calculate-button" onClick={calculate}><TrendingUp size={18} />Gerar simulação</button>
        </section>

        <aside className="panel side-panel">
          <p className="eyebrow">REGRAS DA LINHA</p><h2>Validações operacionais</h2>
          <div className="rule-list">{product.alerts.map(alert => <div className="rule" key={alert}><CheckCircle2 size={16} /><span>{alert}</span></div>)}</div>
          <div className="source-box"><span>{product.hasTfb ? "Fontes oficiais das cotações" : "Taxa aplicada"}</span>{product.hasTfb ? <><a href="https://www.bndes.gov.br/wps/portal/site/home/financiamento/guia/custos-financeiros/tfb-taxa-fixa-bndes" target="_blank" rel="noreferrer">TFB: página oficial do BNDES</a><a href={cached.data?.data?.selicSourceUrl ?? "https://dadosabertos.bcb.gov.br/en/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom"} target="_blank" rel="noreferrer">Selic: Banco Central do Brasil (SGS 432)</a><small>{cacheReady ? `Sincronizado em ${dateTime(cached.data?.data?.synchronizedAt)}` : "Sincronização automática pendente"}</small></> : <small>Taxa fixa própria do produto; a TFB não participa deste cálculo.</small>}</div>
          <div className="compliance-alert"><strong>Alertas de conformidade CrediSIS</strong><span>Horário TOPDESK: Protocolar até às 14:00h.</span></div>
        </aside>
      </div>

      {result && <section className="panel results-panel"><div className="results-heading"><div><p className="eyebrow">RESULTADO DA SIMULAÇÃO</p><h2>Cronograma de parcelas</h2><p>{product.title} · {amortization} · {PERIOD_LABEL[periodicity]} · {term} períodos</p></div><button className="export-button" onClick={() => setShowProposalPreview(true)}><FileDown size={16} />Gerar PDF da Proposta</button></div><div className="metrics"><div><span>Taxa da operação</span><strong>{number.format(result.annualRate)}% a.a.</strong></div><div><span>Total de juros</span><strong>{money.format(result.totalInterest)}</strong></div><div><span>Total amortizado</span><strong>{money.format(result.totalPrincipal)}</strong></div><div><span>IOF estimado</span><strong>{money.format(result.iof)}</strong></div><div><span>CET (TIR/XIRR)</span><strong>{number.format(result.effectiveAnnualRate)}% a.a.</strong></div><div><span>Total pago</span><strong>{money.format(result.totalPaid)}</strong></div></div><p className="cet-note">CET calculado pela TIR/XIRR do fluxo financeiro: valor líquido recebido pelo cliente, IOF deduzido no ato e parcelas previstas no cronograma, com base de 365 dias.</p><div className="table-wrap"><table><thead><tr><th>Parcela</th><th>Vencimento</th><th>Prestação</th><th>Juros</th><th>Amortização</th><th>Saldo devedor</th></tr></thead><tbody>{result.schedule.map(row => <tr key={row.installment}><td>{row.installment}</td><td>{row.paymentDate ? new Date(row.paymentDate).toLocaleDateString("pt-BR") : "—"}</td><td>{money.format(row.payment)}</td><td>{money.format(row.interest)}</td><td>{money.format(row.principal)}</td><td>{money.format(row.balance)}</td></tr>)}</tbody></table></div>{showProposalPreview && <div className="proposal-modal-backdrop" role="presentation" onClick={() => setShowProposalPreview(false)}><section className="proposal-modal" role="dialog" aria-modal="true" aria-labelledby="proposal-preview-title" onClick={event => event.stopPropagation()}><div className="proposal-modal-header"><div><p className="eyebrow">REVISÃO DA PROPOSTA</p><h2 id="proposal-preview-title">Confirme os dados antes do download</h2></div><button className="modal-close" onClick={() => setShowProposalPreview(false)} aria-label="Fechar revisão">×</button></div><p className="proposal-modal-copy">Escolha o destinatário. O PDF da cooperativa contém a composição completa da taxa; o PDF do cooperado oculta o spread e o ganho da cooperativa.</p><div className="proposal-preview-grid">{buildCooperadoPdfRows(proposalCooperado, productKey).map(([label, value]) => <div key={label} className="proposal-preview-row"><span>{label}</span><strong>{value || "—"}</strong></div>)}</div><div className="proposal-modal-actions"><button className="secondary-button" onClick={() => setShowProposalPreview(false)}>Cancelar</button><button className="secondary-button" onClick={() => { setShowProposalPreview(false); void exportProposalPdf("cooperativa"); }}><FileDown size={16} />PDF da Cooperativa</button><button className="export-button" onClick={() => { setShowProposalPreview(false); void exportProposalPdf("cooperado"); }}><FileDown size={16} />PDF do Cooperado</button></div></section></div>}</section>}
      {capitalYield && <section className="panel capital-yield-panel"><div className="results-heading"><div><p className="eyebrow">PROCAPCRED</p><h2>Rendimento da Cota Capital</h2><p>Projeção com juros compostos pela Selic de {number.format(capitalYield.annualSelic)}% a.a.; taxa mensal equivalente de {number.format(capitalYield.monthlyRate * 100)}% a.m.</p></div></div><div className="metrics capital-metrics"><div><span>Juros da Operação</span><strong>{money.format(capitalYield.interestOperation)}</strong></div><div><span>IOF da Operação</span><strong>{money.format(capitalYield.iofOperation)}</strong></div><div><span>Valor Pago na Operação (com IOF)</span><strong>{money.format(capitalYield.paidOperation)}</strong></div><div><span>Capital Final da Operação</span><strong className="positive-value">{money.format(capitalYield.finalCapital)}</strong></div><div><span>Ganho de Capital</span><strong className="positive-value">{money.format(capitalYield.capitalGain)}</strong></div><div className="highlight"><span>Diferença Custos/Ganhos</span><strong>{money.format(capitalYield.costGainDifference)}</strong></div></div><h3 className="yield-title">Cronograma de Rendimento da Cota Capital</h3><div className="table-wrap yield-table"><table><thead><tr><th>#</th><th>a.m.</th><th>Mês</th><th>Acumulado</th></tr></thead><tbody>{capitalYield.schedule.map(row => <tr key={row.month}><td>{row.month}</td><td>{number.format(row.monthlyRate * 100)}%</td><td>{money.format(row.monthlyGain)}</td><td>{money.format(row.accumulated)}</td></tr>)}</tbody></table></div><small className="source-note">Fórmula: taxa mensal = (1 + Selic anual)^(1/12) − 1; capital final = capital inicial × (1 + taxa mensal)^meses; diferença custos/ganhos = ganho de capital − juros − IOF. Selic oficial: {number.format(capitalYield.annualSelic)}% a.a., cotação {cached.data?.data?.selicQuoteDate}; fonte: Banco Central do Brasil.</small></section>}

      <footer className="footer"><span>Simulador integrado CrediSIS</span><span>Taxas oficiais consultadas no BNDES · Valores sujeitos à confirmação na contratação</span></footer>
    </main>
  );
}
