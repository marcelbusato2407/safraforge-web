import { useCallback, useEffect, useRef, useState } from "react";
import { LuImage, LuLoaderCircle, LuTrash2, LuUserRoundPlus } from "react-icons/lu";
import SearchableSelect from "../SearchableSelect/SearchableSelect";
import DatePicker from "../DatePicker/DatePicker";
import Modal from "../Modal/Modal";
import CustomerForm from "../CustomerForm/CustomerForm";
import { getProductOptionsApi } from "../../api/productApi";
import { createCustomerApi, getCustomerOptionsApi } from "../../api/customerApi";
import { getUserOptionsApi } from "../../api/userApi";
import { useError } from "../../contexts/ErrorContext";
import useFieldErrors from "../../hooks/useFieldErrors";
import useFileUrl from "../../hooks/useFileUrl";
import { getSessionUser, hasModule, isAdmin } from "../../utils/session";
import { PAYMENT_METHODS } from "../../utils/labels";
import { addDays, formatCurrency, formatQuantity, parseDecimal, today, unitShort } from "../../utils/format";
import styles from "./SalesOrderForm.module.css";

function toText(value) {
    return value === null || value === undefined || Number(value) === 0 ? "" : String(value).replace(".", ",");
}

function round(value, decimals) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

function buildInitialItems(order) {
    return order.items.map((item) => ({
        productId: item.productId,
        name: item.productName,
        unitOfMeasurement: item.unitOfMeasurement,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        discountAmount: Number(item.discountAmount ?? 0),
        observation: item.observation,
    }));
}

function ItemImage({ fileId, name }) {
    const url = useFileUrl(fileId);
    return url ? <img src={url} alt={name} /> : <LuImage size={22} />;
}

/*
 * Creates or edits a sales order. A new order can be saved as a draft or confirmed right away
 * (confirming reserves the stock and generates the contract). Users with the PAYMENTS module can
 * also plan the installments when confirming.
 */
export default function SalesOrderForm({ onSave, onCancel, title, order }) {

    const sessionUser = getSessionUser();
    const userIsAdmin = isAdmin();
    const canPlanPayments = hasModule("PAYMENTS") && !order;
    const canCreateCustomer = hasModule("CUSTOMERS");
    const showError = useError();
    const { errors, clearError, validate } = useFieldErrors();

    const bodyRef = useRef(null);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [sellers, setSellers] = useState([]);
    const [loadingOptions, setLoadingOptions] = useState(true);

    const [items, setItems] = useState(() => (order ? buildInitialItems(order) : []));
    const [quantityDrafts, setQuantityDrafts] = useState({});
    const [customerId, setCustomerId] = useState(order?.customerId ?? "");
    const [sellerId, setSellerId] = useState(order?.sellerId ?? sessionUser?.id ?? "");
    const [orderDate, setOrderDate] = useState(order?.orderDate ?? today());
    const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState(order?.estimatedDeliveryDate ?? "");
    const [freight, setFreight] = useState(toText(order?.freightAmount));
    const [discount, setDiscount] = useState(toText(order?.discountAmount));
    const [observation, setObservation] = useState(order?.observation ?? "");

    const [planInstallments, setPlanInstallments] = useState(false);
    const [installmentCount, setInstallmentCount] = useState("1");
    const [firstDueDate, setFirstDueDate] = useState(addDays(today(), 30));
    const [paymentMethod, setPaymentMethod] = useState("PIX");
    const [firstInstallmentPaid, setFirstInstallmentPaid] = useState(false);

    const [saving, setSaving] = useState(null);
    const [customerModalOpen, setCustomerModalOpen] = useState(false);

    const loadOptions = useCallback(async () => {
        try {
            setLoadingOptions(true);

            const [productList, customerList, sellerList] = await Promise.all([
                getProductOptionsApi(),
                getCustomerOptionsApi(),
                userIsAdmin ? getUserOptionsApi() : Promise.resolve([]),
            ]);

            setProducts(productList);
            setCustomers(customerList);
            setSellers(sellerList);
        } catch (error) {
            showError({
                title: "Erro ao carregar formulário",
                defaultMessage: "Não foi possível carregar os dados do formulário.",
                error,
                retry: loadOptions,
            });
        } finally {
            setLoadingOptions(false);
        }
    }, [showError, userIsAdmin]);

    useEffect(() => {
        loadOptions();
    }, [loadOptions]);

    // ---------- Items ----------

    function addProduct(productId) {
        const product = products.find((option) => String(option.id) === String(productId));
        if (!product) return;

        if (items.length > 0 && !items.some((item) => item.productId === product.id)) {
            requestAnimationFrame(() => bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" }));
        }

        setItems((current) => {
            if (current.some((item) => item.productId === product.id)) {
                return current.map((item) => (item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item));
            }

            return [...current, {
                productId: product.id,
                name: product.name,
                unitOfMeasurement: product.unitOfMeasurement,
                quantity: 1,
                unitPrice: Number(product.unitPrice),
                discountAmount: 0,
            }];
        });

        clearError("items");
    }

    function removeProduct(productId) {
        setItems((current) => current.filter((item) => item.productId !== productId));
    }

    function changeQuantity(productId, delta) {
        discardQuantityDraft(productId);
        setItems((current) =>
            current
                .map((item) => (item.productId === productId ? { ...item, quantity: round(item.quantity + delta, 3) } : item))
                .filter((item) => item.quantity > 0)
        );
    }

    function typeQuantity(productId, text) {
        const cleanText = text.replace(/[^\d.,]/g, "").replace(".", ",");
        if (!/^\d*(,\d{0,3})?$/.test(cleanText)) return;

        setQuantityDrafts((current) => ({ ...current, [productId]: cleanText }));

        const quantity = Number(cleanText.replace(",", "."));
        if (quantity > 0) {
            setItems((current) => current.map((item) => (item.productId === productId ? { ...item, quantity } : item)));
        }
    }

    function discardQuantityDraft(productId) {
        setQuantityDrafts((current) => {
            if (!(productId in current)) return current;
            const rest = { ...current };
            delete rest[productId];
            return rest;
        });
    }

    function changePrice(productId, text) {
        const price = parseDecimal(text);
        setItems((current) => current.map((item) => (item.productId === productId ? { ...item, priceText: text, unitPrice: price ?? 0 } : item)));
    }

    // Stock already reserved by this order (when editing a confirmed order) is available to it again.
    function availableStock(item) {
        const product = products.find((option) => option.id === item.productId);
        if (!product) return null;
        const reserved = order?.status === "CONFIRMED" ? Number(order.items.find((saved) => saved.productId === item.productId)?.quantity ?? 0) : 0;
        return Number(product.stockQuantity) + reserved;
    }

    // ---------- Totals ----------

    const productsAmount = items.reduce((sum, item) => sum + round(item.quantity * item.unitPrice, 2) - item.discountAmount, 0);
    const discountAmount = parseDecimal(discount) ?? 0;
    const freightAmount = parseDecimal(freight) ?? 0;
    const total = productsAmount - discountAmount + freightAmount;

    // ---------- Saving ----------

    function handleValidate(confirm) {
        const newErrors = {};

        if (!customerId) newErrors.customer = "Selecione um cliente";
        if (!sellerId) newErrors.seller = "Selecione um vendedor";
        if (!orderDate) newErrors.orderDate = "Informe a data da venda";
        if (orderDate && orderDate > today()) newErrors.orderDate = "A data da venda não pode ser futura";

        if (estimatedDeliveryDate && orderDate && estimatedDeliveryDate < orderDate) {
            newErrors.estimatedDeliveryDate = "A entrega não pode ser antes da data da venda";
        }

        if (freight && (parseDecimal(freight) === null || parseDecimal(freight) < 0)) newErrors.freight = "Informe um valor de frete válido";
        if (discount && (parseDecimal(discount) === null || parseDecimal(discount) < 0)) newErrors.discount = "Informe um desconto válido";
        if (discountAmount > productsAmount) newErrors.discount = "O desconto não pode ser maior que o valor dos produtos";

        if (items.length === 0) newErrors.items = "Selecione ao menos um produto";
        if (items.some((item) => !(item.unitPrice >= 0) || item.priceText === "")) newErrors.items = "Confira o preço dos produtos";

        if (confirm && planInstallments) {
            const count = Number(installmentCount);
            if (!Number.isInteger(count) || count < 1 || count > 24) newErrors.installments = "Escolha de 1 a 24 parcelas";
            if (!firstDueDate) newErrors.installments = "Informe o vencimento da primeira parcela";
        }

        return validate(newErrors);
    }

    async function handleSave(confirm) {
        if (!handleValidate(confirm)) return;

        const data = {
            customerId: Number(customerId),
            sellerId: Number(sellerId),
            orderDate,
            estimatedDeliveryDate: estimatedDeliveryDate || null,
            discountAmount: discountAmount,
            freightAmount: freightAmount,
            observation: observation.trim() || null,
            confirm,
            items: items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountAmount: item.discountAmount,
                observation: item.observation ?? null,
            })),
            installments: confirm && planInstallments ? {
                count: Number(installmentCount),
                firstDueDate,
                firstInstallmentPaid,
                paymentMethod: firstInstallmentPaid ? paymentMethod : null,
            } : null,
        };

        setSaving(confirm ? "confirm" : "draft");
        try {
            await onSave(data);
        } finally {
            setSaving(null);
        }
    }

    async function createCustomer(customerData) {
        try {
            const newCustomer = await createCustomerApi(customerData);
            setCustomers((current) => [...current, { id: newCustomer.id, name: newCustomer.name }]);
            setCustomerId(newCustomer.id);
            clearError("customer");
            setCustomerModalOpen(false);
        } catch (error) {
            showError({
                title: "Erro ao salvar cliente",
                defaultMessage: "Não foi possível salvar o cliente.",
                error,
                closeLabel: "Revisar dados",
            });
        }
    }

    const isDraft = !order || order.status === "DRAFT";
    const disabled = Boolean(saving) || loadingOptions;

    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>{title}</h2>
            </div>

            <div className={styles.scrollableBody} ref={bodyRef}>
                <div className={styles.body}>
                    <div className={styles.leftColumn}>
                        <div className={styles.row}>
                            <div className={styles.group}>
                                <label>Cliente</label>
                                {loadingOptions ? (
                                    <span className={styles.skeletonField} />
                                ) : (
                                    <div className={styles.fieldWithAction}>
                                        <div className={styles.fieldWithActionSelect}>
                                            <SearchableSelect
                                                options={customers}
                                                value={customerId}
                                                onSelect={(id) => {
                                                    setCustomerId(id);
                                                    clearError("customer");
                                                }}
                                                placeholder="Selecione um cliente"
                                                invalid={Boolean(errors.customer)}
                                            />
                                        </div>
                                        {canCreateCustomer && (
                                            <button
                                                type="button"
                                                className={styles.fieldActionButton}
                                                onClick={() => setCustomerModalOpen(true)}
                                                aria-label="Cadastrar novo cliente"
                                                title="Cadastrar novo cliente"
                                            >
                                                <LuUserRoundPlus size={22} />
                                            </button>
                                        )}
                                    </div>
                                )}
                                {errors.customer && <p className={styles.errorMessage}>{errors.customer}</p>}
                            </div>

                            <div className={styles.group}>
                                <label>Vendedor</label>
                                {!userIsAdmin ? (
                                    <input type="text" value={order?.sellerName ?? sessionUser?.name ?? ""} disabled />
                                ) : loadingOptions ? (
                                    <span className={styles.skeletonField} />
                                ) : (
                                    <SearchableSelect
                                        options={sellers}
                                        value={sellerId}
                                        onSelect={(id) => {
                                            setSellerId(id);
                                            clearError("seller");
                                        }}
                                        placeholder="Selecione o vendedor"
                                        invalid={Boolean(errors.seller)}
                                    />
                                )}
                                {errors.seller && <p className={styles.errorMessage}>{errors.seller}</p>}
                            </div>
                        </div>

                        <div className={styles.row}>
                            <div className={styles.group}>
                                <label>Data da venda</label>
                                <DatePicker
                                    value={orderDate}
                                    clearable={false}
                                    onChange={(date) => {
                                        setOrderDate(date);
                                        clearError("orderDate");
                                        clearError("estimatedDeliveryDate");
                                    }}
                                    placeholder="dd/mm/aaaa"
                                    invalid={Boolean(errors.orderDate)}
                                />
                                {errors.orderDate && <p className={styles.errorMessage}>{errors.orderDate}</p>}
                            </div>

                            <div className={styles.group}>
                                <label>Previsão de entrega (opcional)</label>
                                <DatePicker
                                    value={estimatedDeliveryDate}
                                    onChange={(date) => {
                                        setEstimatedDeliveryDate(date);
                                        clearError("estimatedDeliveryDate");
                                    }}
                                    placeholder="dd/mm/aaaa"
                                    invalid={Boolean(errors.estimatedDeliveryDate)}
                                />
                                {errors.estimatedDeliveryDate && <p className={styles.errorMessage}>{errors.estimatedDeliveryDate}</p>}
                            </div>
                        </div>

                        <div className={styles.row}>
                            <div className={styles.group}>
                                <label>Desconto na venda (R$)</label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0,00"
                                    value={discount}
                                    className={errors.discount ? styles.invalid : ""}
                                    onChange={(e) => {
                                        setDiscount(e.target.value);
                                        clearError("discount");
                                    }}
                                />
                                {errors.discount && <p className={styles.errorMessage}>{errors.discount}</p>}
                            </div>

                            <div className={styles.group}>
                                <label>Frete cobrado do cliente (R$)</label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0,00"
                                    value={freight}
                                    className={errors.freight ? styles.invalid : ""}
                                    onChange={(e) => {
                                        setFreight(e.target.value);
                                        clearError("freight");
                                    }}
                                />
                                {errors.freight && <p className={styles.errorMessage}>{errors.freight}</p>}
                            </div>
                        </div>

                        <div className={styles.group}>
                            <label>Observação (sai no contrato)</label>
                            <textarea rows={2} value={observation} onChange={(e) => setObservation(e.target.value)} />
                        </div>

                        {canPlanPayments && (
                            <>
                                <span className={styles.sectionTitle}>Recebimento</span>
                                <label className={styles.checkbox}>
                                    <input type="checkbox" checked={planInstallments} onChange={(e) => setPlanInstallments(e.target.checked)} />
                                    Definir as parcelas ao confirmar a venda
                                </label>

                                {planInstallments && (
                                    <>
                                        <div className={styles.row}>
                                            <div className={styles.group}>
                                                <label>Número de parcelas</label>
                                                <select value={installmentCount} onChange={(e) => setInstallmentCount(e.target.value)}>
                                                    {Array.from({ length: 24 }, (_, index) => index + 1).map((count) => (
                                                        <option key={count} value={count}>
                                                            {count === 1 ? "À vista (1 parcela)" : `${count} parcelas de ${formatCurrency(total / count)}`}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className={styles.group}>
                                                <label>Vencimento da 1ª parcela</label>
                                                <DatePicker value={firstDueDate} onChange={setFirstDueDate} clearable={false} />
                                                <span className={styles.hint}>As outras vencem no mesmo dia dos meses seguintes.</span>
                                            </div>
                                        </div>
                                        <div className={styles.row}>
                                            <label className={styles.checkbox}>
                                                <input type="checkbox" checked={firstInstallmentPaid} onChange={(e) => setFirstInstallmentPaid(e.target.checked)} />
                                                A 1ª parcela já foi paga hoje
                                            </label>
                                            {firstInstallmentPaid && (
                                                <div className={styles.group}>
                                                    <label>Forma de pagamento</label>
                                                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                                        {PAYMENT_METHODS.map((method) => (
                                                            <option key={method.value} value={method.value}>{method.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}
                                        </div>
                                        {errors.installments && <p className={styles.errorMessage}>{errors.installments}</p>}
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    <div className={`${styles.group} ${styles.rightColumn}`}>
                        <label>Produtos</label>
                        {loadingOptions ? (
                            <span className={styles.skeletonField} />
                        ) : (
                            <SearchableSelect options={products} value="" onSelect={addProduct} placeholder="Selecionar produto" clearAfterSelect />
                        )}

                        {items.length > 0 ? (
                            <ul className={styles.productList}>
                                {items.map((item) => {
                                    const product = products.find((option) => option.id === item.productId);
                                    const stock = availableStock(item);
                                    const unit = unitShort(item.unitOfMeasurement);
                                    const missingStock = stock !== null && item.quantity > stock;

                                    return (
                                        <li key={item.productId} className={styles.itemProduct}>
                                            <div className={styles.itemImage}>
                                                <ItemImage fileId={product?.imageFileId} name={item.name} />
                                            </div>

                                            <div className={styles.itemInfo}>
                                                <span className={styles.itemName}>{item.name}</span>
                                                <span className={styles.itemValue}>
                                                    R$ <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        className={styles.priceInput}
                                                        aria-label={`Preço de ${item.name}`}
                                                        value={item.priceText ?? String(item.unitPrice.toFixed(2)).replace(".", ",")}
                                                        onChange={(e) => changePrice(item.productId, e.target.value)}
                                                    /> / {unit}
                                                </span>
                                                {stock !== null && (
                                                    <span className={`${styles.itemValue} ${missingStock ? styles.stockWarning : ""}`}>
                                                        Em estoque: {formatQuantity(stock)} {unit}
                                                    </span>
                                                )}
                                            </div>

                                            <div className={styles.itemQuantity}>
                                                <button type="button" onClick={() => changeQuantity(item.productId, -1)}>−</button>
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    className={styles.itemQuantityInput}
                                                    aria-label={`Quantidade de ${item.name}`}
                                                    value={quantityDrafts[item.productId] ?? String(item.quantity).replace(".", ",")}
                                                    onChange={(e) => typeQuantity(item.productId, e.target.value)}
                                                    onBlur={() => discardQuantityDraft(item.productId)}
                                                    onFocus={(e) => e.target.select()}
                                                />
                                                <span>{unit}</span>
                                                <button type="button" onClick={() => changeQuantity(item.productId, 1)}>+</button>
                                            </div>

                                            <span className={styles.itemSubtotal}>
                                                {formatCurrency(round(item.quantity * item.unitPrice, 2) - item.discountAmount)}
                                            </span>

                                            <button
                                                type="button"
                                                className={styles.itemRemove}
                                                onClick={() => removeProduct(item.productId)}
                                                aria-label={`Remover ${item.name}`}
                                            >
                                                <LuTrash2 />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className={`${styles.emptyList} ${errors.items ? styles.emptyListInvalid : ""}`}>
                                {errors.items ?? "Nenhum produto selecionado"}
                            </p>
                        )}
                        {items.length > 0 && errors.items && <p className={styles.errorMessage}>{errors.items}</p>}
                    </div>
                </div>
            </div>

            <div className={styles.footer}>
                <div className={styles.totals}>
                    <strong className={styles.total}>{formatCurrency(total)}</strong>
                    {(discountAmount > 0 || freightAmount > 0) && (
                        <span className={styles.totalsDetail}>
                            Produtos {formatCurrency(productsAmount)}
                            {discountAmount > 0 && ` − desconto ${formatCurrency(discountAmount)}`}
                            {freightAmount > 0 && ` + frete ${formatCurrency(freightAmount)}`}
                        </span>
                    )}
                </div>

                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={Boolean(saving)}>Cancelar</button>
                    {isDraft && (
                        <button className={styles.secondary} onClick={() => handleSave(false)} disabled={disabled}>
                            {saving === "draft" && <LuLoaderCircle className={styles.loadingIcon} />}
                            Salvar rascunho
                        </button>
                    )}
                    <button className={styles.save} onClick={() => handleSave(true)} disabled={disabled}>
                        {saving === "confirm" && <LuLoaderCircle className={styles.loadingIcon} />}
                        {isDraft ? "Confirmar venda" : "Salvar"}
                    </button>
                </div>
            </div>

            <Modal open={customerModalOpen} onClose={() => setCustomerModalOpen(false)}>
                <CustomerForm title="Cadastrar novo cliente" onSave={createCustomer} onCancel={() => setCustomerModalOpen(false)} />
            </Modal>
        </div>
    );
}
