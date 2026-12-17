import { useCallback, useEffect, useState } from "react";
import { LuLoaderCircle } from "react-icons/lu";
import SearchableSelect from "../SearchableSelect/SearchableSelect";
import DatePicker from "../DatePicker/DatePicker";
import { getPendingDeliveryItemsApi } from "../../api/deliveryApi";
import { getCustomerApi } from "../../api/customerApi";
import { useError } from "../../contexts/ErrorContext";
import useFieldErrors from "../../hooks/useFieldErrors";
import { formatQuantity, parseDecimal, today, unitShort } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";
import useRetry from "../../hooks/useRetry";

const OTHER_ADDRESS = "other";

function formatAddress(address) {
    return [
        [address.street, address.number].filter(Boolean).join(", "),
        address.complement,
        address.district,
        `${address.city}/${address.state}`,
    ].filter(Boolean).join(" - ");
}

// Groups the pending items by order, for the order selector.
function ordersFromPending(pendingItems) {
    const map = new Map();
    pendingItems.forEach((item) => {
        if (!map.has(item.salesOrderId)) {
            map.set(item.salesOrderId, {
                id: item.salesOrderId,
                name: `Venda nº ${item.orderNumber} · ${item.customerName}`,
                customerId: item.customerId,
            });
        }
    });
    return [...map.values()];
}

/*
 * Schedules (or edits) a delivery: one order, the address, the date and how much of each product goes in the truck.
 * When editing, the quantities already in this delivery count as available again.
 */
export default function DeliveryForm({ onSave, onCancel, title, delivery, preselectedOrderId }) {

    const showError = useError();

    const [retryKey, retry] = useRetry();
    const { errors, clearError, validate } = useFieldErrors();

    const [pendingItems, setPendingItems] = useState([]);
    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(true);

    const [salesOrderId, setSalesOrderId] = useState(delivery?.salesOrderId ?? preselectedOrderId ?? "");
    const [addressChoice, setAddressChoice] = useState(delivery ? (delivery.addressId ?? OTHER_ADDRESS) : "");
    const [otherAddress, setOtherAddress] = useState(delivery && !delivery.addressId ? delivery.deliveryAddress ?? "" : "");
    const [scheduledDate, setScheduledDate] = useState(delivery?.scheduledDate ?? today());
    const [driverName, setDriverName] = useState(delivery?.driverName ?? "");
    const [licensePlate, setLicensePlate] = useState(delivery?.licensePlate ?? "");
    const [freightCost, setFreightCost] = useState(delivery?.freightCost != null ? String(delivery.freightCost).replace(".", ",") : "");
    const [observation, setObservation] = useState(delivery?.observation ?? "");
    const [quantities, setQuantities] = useState({});
    const [saving, setSaving] = useState(false);

    const loadPending = useCallback(async () => {
        try {
            setLoading(true);
            setPendingItems(await getPendingDeliveryItemsApi(delivery?.salesOrderId));
        } catch (error) {
            showError({ title: "Erro ao carregar formulário", defaultMessage: "Não foi possível carregar as vendas a entregar.", error, retry });
        } finally {
            setLoading(false);
        }
    }, [showError, delivery, retry]);

    useEffect(() => {
        loadPending();
    }, [retryKey, loadPending]);

    const orders = ordersFromPending(pendingItems);
    const selectedOrder = orders.find((order) => String(order.id) === String(salesOrderId));
    const customerId = selectedOrder?.customerId ?? delivery?.customerId;

    // Lines of the selected order. When editing, the delivery's own quantity is added back to the available amount.
    const lines = pendingItems
        .filter((item) => String(item.salesOrderId) === String(salesOrderId))
        .map((item) => {
            const current = delivery?.items.find((line) => line.salesOrderItemId === item.salesOrderItemId);
            const currentQuantity = Number(current?.quantity ?? 0);
            return { ...item, available: Number(item.toScheduleQuantity) + currentQuantity, currentQuantity };
        })
        .filter((item) => item.available > 0);

    useEffect(() => {
        if (!customerId) return;

        getCustomerApi(customerId)
            .then((customer) => {
                setAddresses(customer.addresses ?? []);
                if (!delivery) {
                    const primary = customer.addresses?.find((address) => address.primary) ?? customer.addresses?.[0];
                    setAddressChoice(primary ? primary.id : OTHER_ADDRESS);
                }
            })
            .catch(() => setAddresses([]));
    }, [customerId, delivery]);

    function quantityOf(line) {
        if (line.salesOrderItemId in quantities) return quantities[line.salesOrderItemId];
        const initial = delivery ? line.currentQuantity : line.available;
        return initial > 0 ? String(initial).replace(".", ",") : "";
    }

    function handleValidate() {
        const newErrors = {};

        if (!salesOrderId) newErrors.order = "Selecione a venda";
        if (!addressChoice) newErrors.address = "Escolha o endereço";
        if (addressChoice === OTHER_ADDRESS && !otherAddress.trim()) newErrors.address = "Digite o endereço de entrega";
        if (!scheduledDate) newErrors.scheduledDate = "Informe a data";
        if (freightCost && (parseDecimal(freightCost) === null || parseDecimal(freightCost) < 0)) newErrors.freightCost = "Informe um valor válido";

        const chosen = lines.filter((line) => (parseDecimal(quantityOf(line)) ?? 0) > 0);
        if (chosen.length === 0) newErrors.items = "Informe a quantidade de pelo menos um produto";
        lines.forEach((line) => {
            const quantity = parseDecimal(quantityOf(line));
            if (quantity === null && quantityOf(line) !== "") newErrors.items = "Confira as quantidades";
            if (quantity > line.available) newErrors.items = `"${line.productName}" tem só ${formatQuantity(line.available)} para programar`;
        });

        return validate(newErrors);
    }

    async function handleSave() {
        if (!handleValidate()) return;

        setSaving(true);
        try {
            await onSave({
                salesOrderId: Number(salesOrderId),
                addressId: addressChoice === OTHER_ADDRESS ? null : Number(addressChoice),
                deliveryAddress: addressChoice === OTHER_ADDRESS ? otherAddress.trim() : null,
                scheduledDate,
                driverName: driverName.trim() || null,
                licensePlate: licensePlate.trim() || null,
                freightCost: parseDecimal(freightCost),
                observation: observation.trim() || null,
                items: lines
                    .map((line) => ({ salesOrderItemId: line.salesOrderItemId, quantity: parseDecimal(quantityOf(line)) ?? 0 }))
                    .filter((item) => item.quantity > 0),
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>{title}</h2>
            </div>

            <div className={styles.scrollableBody}>
                <div className={styles.fields}>
                    <div className={styles.group}>
                        <label>Venda</label>
                        {loading ? (
                            <span className={styles.skeletonField} />
                        ) : delivery ? (
                            <input type="text" disabled value={`Venda nº ${delivery.orderNumber} · ${delivery.customerName}`} />
                        ) : (
                            <SearchableSelect
                                options={orders}
                                value={salesOrderId}
                                placeholder={orders.length ? "Selecione a venda" : "Nenhuma venda com produtos para programar"}
                                invalid={Boolean(errors.order)}
                                onSelect={(id) => {
                                    setSalesOrderId(id);
                                    setQuantities({});
                                    clearError("order");
                                }}
                            />
                        )}
                        {errors.order && <p className={styles.errorMessage}>{errors.order}</p>}
                    </div>

                    {salesOrderId && (
                        <>
                            <div className={styles.group}>
                                <label>Endereço de entrega</label>
                                <select
                                    value={addressChoice}
                                    className={errors.address ? styles.invalid : ""}
                                    onChange={(e) => {
                                        setAddressChoice(e.target.value === OTHER_ADDRESS ? OTHER_ADDRESS : Number(e.target.value));
                                        clearError("address");
                                    }}
                                >
                                    <option value="" disabled>Selecione</option>
                                    {addresses.map((address) => (
                                        <option key={address.id} value={address.id}>{formatAddress(address)}</option>
                                    ))}
                                    <option value={OTHER_ADDRESS}>Outro endereço</option>
                                </select>
                                {addressChoice === OTHER_ADDRESS && (
                                    <input
                                        type="text"
                                        placeholder="Rua, número, bairro, cidade/UF"
                                        value={otherAddress}
                                        className={errors.address ? styles.invalid : ""}
                                        onChange={(e) => {
                                            setOtherAddress(e.target.value);
                                            clearError("address");
                                        }}
                                    />
                                )}
                                {errors.address && <p className={styles.errorMessage}>{errors.address}</p>}
                            </div>

                            <div className={styles.row}>
                                <div className={styles.group}>
                                    <label>Data programada</label>
                                    <DatePicker value={scheduledDate} onChange={setScheduledDate} clearable={false} invalid={Boolean(errors.scheduledDate)} />
                                    {errors.scheduledDate && <p className={styles.errorMessage}>{errors.scheduledDate}</p>}
                                </div>
                                <div className={styles.group}>
                                    <label>Custo do frete (opcional)</label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="0,00"
                                        value={freightCost}
                                        className={errors.freightCost ? styles.invalid : ""}
                                        onChange={(e) => {
                                            setFreightCost(e.target.value);
                                            clearError("freightCost");
                                        }}
                                    />
                                    {errors.freightCost && <p className={styles.errorMessage}>{errors.freightCost}</p>}
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.group}>
                                    <label>Motorista (opcional)</label>
                                    <input type="text" value={driverName} maxLength={100} onChange={(e) => setDriverName(e.target.value)} />
                                </div>
                                <div className={styles.group}>
                                    <label>Placa (opcional)</label>
                                    <input type="text" value={licensePlate} maxLength={8} placeholder="ABC1D23" onChange={(e) => setLicensePlate(e.target.value.toUpperCase())} />
                                </div>
                            </div>

                            <div className={styles.sectionTitle}>
                                <span>Produtos desta entrega</span>
                            </div>

                            {lines.length === 0 && <span className={styles.hint}>Todos os produtos desta venda já estão programados.</span>}

                            {lines.map((line) => (
                                <div key={line.salesOrderItemId} className={styles.listRow}>
                                    <div className={styles.group}>
                                        <label>{line.productName}</label>
                                        <span className={styles.hint}>
                                            Vendido {formatQuantity(line.soldQuantity)} · entregue {formatQuantity(line.deliveredQuantity)} · disponível para programar {formatQuantity(line.available)} {unitShort(line.unitOfMeasurement)}
                                        </span>
                                    </div>
                                    <div className={`${styles.group} ${styles.narrow}`}>
                                        <label>Quantidade</label>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            value={quantityOf(line)}
                                            onChange={(e) => {
                                                setQuantities((current) => ({ ...current, [line.salesOrderItemId]: e.target.value }));
                                                clearError("items");
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                            {errors.items && <p className={styles.errorMessage}>{errors.items}</p>}

                            <div className={styles.group}>
                                <label>Observação (opcional)</label>
                                <textarea rows={2} value={observation} onChange={(e) => setObservation(e.target.value)} />
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className={styles.footer}>
                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                    <button className={styles.save} onClick={handleSave} disabled={saving || loading || !salesOrderId}>
                        {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                        {saving ? "Salvando..." : "Salvar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
