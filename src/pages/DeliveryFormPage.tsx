import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { deliveryApi } from '../api/deliveryApi';
import { orderApi } from '../api/orderApi';
import type { CreateDeliveryRequest, Delivery, Order } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { IconChevronLeft, IconTruck } from '../components/Icons';
import { EmptyState, ErrorBanner, ErrorState, LoadingState, SuccessBanner } from '../components/States';
import { formatMoney } from '../utils/format';
import { parseId } from '../utils/params';
import { useApi } from '../utils/useApi';
import type { OrderPlacedState } from './CheckoutPage';
import styles from './DeliveryFormPage.module.css';
import ui from '../styles/ui.module.css';

type FormFields = Omit<CreateDeliveryRequest, 'orderId' | 'scheduledDate'>;
type Errors = Partial<Record<keyof FormFields, string>>;

// Same limits as the @NotBlank/@Size rules on CreateDeliveryRequest
const FIELDS: { name: keyof FormFields; label: string; max: number; autoComplete: string; type?: string }[] = [
  { name: 'recipientName', label: 'Recipient name', max: 150, autoComplete: 'name' },
  { name: 'addressLine', label: 'Street address', max: 255, autoComplete: 'street-address' },
  { name: 'city', label: 'City', max: 100, autoComplete: 'address-level2' },
  { name: 'postalCode', label: 'Postal code', max: 20, autoComplete: 'postal-code' },
  { name: 'contactNumber', label: 'Contact number', max: 20, autoComplete: 'tel', type: 'tel' },
];

function validate(form: FormFields): Errors {
  const errors: Errors = {};
  for (const field of FIELDS) {
    const value = form[field.name].trim();
    if (!value) errors[field.name] = `${field.label} is required.`;
    else if (value.length > field.max) errors[field.name] = `At most ${field.max} characters.`;
  }
  return errors;
}

interface Loaded {
  order: Order;
  delivery: Delivery | null;
}

export interface DeliveryCreatedState {
  deliveryMessage?: string;
}

export function DeliveryFormPage() {
  const orderId = parseId(useParams().orderId);
  const location = useLocation();
  const placed = (location.state ?? {}) as OrderPlacedState;

  const { data, error, loading, reload } = useApi<Loaded>(async (signal) => {
    if (orderId === null) throw new ApiError(404, 'Order not found.');
    const [order, delivery] = await Promise.all([
      orderApi.get(orderId, signal),
      // 404 here just means no delivery has been added yet
      deliveryApi.getByOrderId(orderId, signal).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }),
    ]);
    return { order, delivery };
  }, [orderId]);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          {orderId !== null && (
            <Link to={`/orders/${orderId}`} className={ui.backLink}>
              <IconChevronLeft size={16} /> Order #{orderId}
            </Link>
          )}
          <h1 className={ui.pageTitle}>Delivery details</h1>
          <p className={ui.pageSubtitle}>Where should we deliver this order?</p>
        </div>
      </div>

      {placed.placedMessage && orderId !== null && (
        <SuccessBanner>
          {placed.placedMessage} Order #{orderId} is in. Add the delivery details below to finish.
        </SuccessBanner>
      )}

      {loading && !data ? (
        <div className={ui.card}>
          <LoadingState label="Loading the order…" />
        </div>
      ) : error ? (
        <div className={ui.card}>
          <ErrorState error={error} title="Couldn't open this order" onRetry={reload} />
        </div>
      ) : data && !data.order.deliveryNeeded ? (
        <div className={ui.card}>
          <EmptyState
            icon={<IconTruck size={26} />}
            title="No delivery for this order"
            action={
              <Link to={`/orders/${data.order.orderId}`} className={ui.btnSoft}>
                View order
              </Link>
            }
          >
            Order #{data.order.orderId} was placed without delivery, so it can't have a delivery address.
          </EmptyState>
        </div>
      ) : data && data.delivery ? (
        <div className={ui.card}>
          <EmptyState
            icon={<IconTruck size={26} />}
            title="Delivery details already added"
            action={
              <Link to={`/orders/${data.order.orderId}`} className={ui.btnSoft}>
                View order
              </Link>
            }
          >
            Delivering to {data.delivery.recipientName}, {data.delivery.addressLine}, {data.delivery.city}.
          </EmptyState>
        </div>
      ) : data ? (
        <DeliveryForm order={data.order} />
      ) : null}
    </div>
  );
}

function DeliveryForm({ order }: { order: Order }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormFields>({
    recipientName: user?.firstName ?? '',
    addressLine: '',
    city: '',
    postalCode: '',
    contactNumber: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);

  function update(name: keyof FormFields, value: string) {
    const next = { ...form, [name]: value };
    setForm(next);
    if (touched) setErrors(validate(next));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setServerError(null);
    setSubmitting(true);
    try {
      const delivery = await deliveryApi.create({
        orderId: order.orderId,
        recipientName: form.recipientName.trim(),
        addressLine: form.addressLine.trim(),
        city: form.city.trim(),
        postalCode: form.postalCode.trim(),
        contactNumber: form.contactNumber.trim(),
      });
      const state: DeliveryCreatedState = { deliveryMessage: delivery.message ?? 'Delivery created successfully' };
      navigate(`/orders/${order.orderId}`, { replace: true, state });
    } catch (err) {
      // 409 "A delivery already exists for order N" / "Order N was placed without delivery",
      // 404 "Order N not found", 503 "Could not verify the order right now…", 400 field errors
      setServerError(err);
      setSubmitting(false);
    }
  }

  const field = (name: keyof FormFields) => {
    const def = FIELDS.find((f) => f.name === name)!;
    return (
      <div className={ui.field}>
        <label className={ui.label} htmlFor={name}>
          {def.label}
        </label>
        <input
          id={name}
          type={def.type ?? 'text'}
          autoComplete={def.autoComplete}
          maxLength={def.max}
          className={errors[name] ? ui.inputInvalid : ui.input}
          value={form[name]}
          onChange={(e) => update(name, e.target.value)}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
        />
        {errors[name] && (
          <span id={`${name}-error`} className={ui.fieldError}>
            {errors[name]}
          </span>
        )}
      </div>
    );
  };

  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className={styles.layout}>
      <form className={`${ui.card} ${ui.form}`} onSubmit={handleSubmit} noValidate>
        {serverError ? <ErrorBanner error={serverError} onDismiss={() => setServerError(null)} /> : null}
        {field('recipientName')}
        {field('addressLine')}
        <div className={ui.formRow}>
          {field('city')}
          {field('postalCode')}
        </div>
        {field('contactNumber')}
        <div className={styles.actions}>
          <Link to={`/orders/${order.orderId}`} className={ui.btnGhost}>
            Skip for now
          </Link>
          <button type="submit" className={ui.btnPrimary} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save delivery details'}
          </button>
        </div>
      </form>

      <aside className={`${ui.card} ${styles.orderCard}`}>
        <h2 className={ui.cardTitle}>Order #{order.orderId}</h2>
        <dl className={ui.dl}>
          <dt>Items</dt>
          <dd>{itemCount}</dd>
          <dt>Total</dt>
          <dd>
            <strong>{formatMoney(order.totalAmount)}</strong>
          </dd>
        </dl>
        <p className={ui.small + ' ' + ui.muted}>
          If you skip this step, you can add the address later from the order page.
        </p>
      </aside>
    </div>
  );
}
