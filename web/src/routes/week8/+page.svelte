<script lang="ts">
	import { WEEK8_MOCK_CATALOG } from '../../lib/week8/mockCatalog';

	interface OrderReceipt {
		contract: string;
		orderId: string;
		orderStatus: string;
		productId: string;
		productName: string;
		unitPrice: number;
		quantity: number;
		totalPrice: number;
	}

	type SubmissionState = 'idle' | 'submitting' | 'success' | 'error';
	type ErrorKind = 'validation' | 'http' | 'network' | null;

	const defaultProductId = WEEK8_MOCK_CATALOG[0]?.id ?? '';

	let productId = $state(defaultProductId);
	let quantityInput = $state('1');
	let status = $state<SubmissionState>('idle');
	let errorKind = $state<ErrorKind>(null);
	let feedbackMessage = $state('');
	let receipt = $state<OrderReceipt | null>(null);

	function parseClientQuantity(raw: string): number | null {
		const trimmed = raw.trim();
		if (!/^\d+$/.test(trimmed)) {
			return null;
		}
		const parsed = Number(trimmed);
		if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 99) {
			return null;
		}
		return parsed;
	}

	async function handleSubmit(event: { preventDefault: () => void }) {
		event.preventDefault();

		const quantity = parseClientQuantity(quantityInput);
		if (!productId || quantity === null) {
			status = 'error';
			errorKind = 'validation';
			receipt = null;
			feedbackMessage = 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99';
			return;
		}

		status = 'submitting';
		errorKind = null;
		feedbackMessage = 'กำลังส่งคำสั่งซื้อ…';
		receipt = null;

		try {
			const response = await globalThis.fetch('/api/week8/orders', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ productId, quantity })
			});

			const body = (await response.json().catch(() => null)) as
				| (Partial<OrderReceipt> & { message?: string })
				| null;

			if (!response.ok) {
				status = 'error';
				errorKind = 'http';
				receipt = null;
				feedbackMessage =
					body?.message ??
					(response.status === 422
						? 'กรุณาตรวจสอบสินค้าและจำนวน'
						: `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ (HTTP ${response.status}) กรุณาลองใหม่อีกครั้ง`);
				return;
			}

			if (
				typeof body?.orderId !== 'string' ||
				typeof body?.productName !== 'string' ||
				typeof body?.unitPrice !== 'number' ||
				typeof body?.quantity !== 'number' ||
				typeof body?.totalPrice !== 'number'
			) {
				status = 'error';
				errorKind = 'http';
				receipt = null;
				feedbackMessage = 'ได้รับข้อมูลตอบกลับไม่ครบถ้วน กรุณาลองใหม่อีกครั้ง';
				return;
			}

			status = 'success';
			errorKind = null;
			feedbackMessage = 'สร้างคำสั่งซื้อจำลองสำเร็จ';
			receipt = {
				contract: body.contract ?? 'week8-web-mock-v1',
				orderId: body.orderId,
				orderStatus: body.orderStatus ?? 'CREATED',
				productId: body.productId ?? productId,
				productName: body.productName,
				unitPrice: body.unitPrice,
				quantity: body.quantity,
				totalPrice: body.totalPrice
			};
		} catch {
			status = 'error';
			errorKind = 'network';
			receipt = null;
			feedbackMessage = 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง';
		}
	}
</script>

<svelte:head>
	<title>Week 8 — Order Mock</title>
</svelte:head>

<main class="week8-order-page">
	<h1>สร้างคำสั่งซื้อจำลอง (Week 8)</h1>

	<form onsubmit={handleSubmit} novalidate aria-busy={status === 'submitting'}>
		<div class="field">
			<label for="week8-product">สินค้า</label>
			<select
				id="week8-product"
				name="productId"
				bind:value={productId}
				disabled={status === 'submitting'}
			>
				{#each WEEK8_MOCK_CATALOG as item (item.id)}
					<option value={item.id}>{item.name} — {item.unitPrice} บาท</option>
				{/each}
			</select>
		</div>

		<div class="field">
			<label for="week8-quantity">จำนวน</label>
			<input
				id="week8-quantity"
				name="quantity"
				type="text"
				inputmode="numeric"
				autocomplete="off"
				bind:value={quantityInput}
				disabled={status === 'submitting'}
				aria-describedby="week8-quantity-hint"
				aria-invalid={status === 'error' && errorKind === 'validation'}
			/>
			<small id="week8-quantity-hint">ระบุจำนวนเต็มตั้งแต่ 1 ถึง 99</small>
		</div>

		<button type="submit" disabled={status === 'submitting'}>
			{status === 'submitting' ? 'กำลังส่งคำสั่งซื้อ…' : 'ส่งคำสั่งซื้อ'}
		</button>
	</form>

	<section aria-live="polite" aria-atomic="true" class="feedback">
		{#if status === 'submitting'}
			<p role="status">กำลังส่งคำสั่งซื้อ…</p>
		{:else if status === 'error'}
			<div role="alert" data-error-kind={errorKind}>
				<strong>เกิดข้อผิดพลาด:</strong>
				<span>{feedbackMessage}</span>
			</div>
		{:else if status === 'success' && receipt}
			<div role="status" data-testid="order-receipt">
				<h2>{feedbackMessage}</h2>
				<dl>
					<dt>รหัสคำสั่งซื้อ</dt>
					<dd>{receipt.orderId}</dd>
					<dt>สถานะ</dt>
					<dd>{receipt.orderStatus}</dd>
					<dt>รายการสินค้า</dt>
					<dd>{receipt.productName} × {receipt.quantity}</dd>
					<dt>ราคาต่อหน่วย</dt>
					<dd>{receipt.unitPrice} บาท</dd>
					<dt>ยอดรวม</dt>
					<dd>{receipt.totalPrice} บาท</dd>
				</dl>
			</div>
		{/if}
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #0d1015;
		color: #e6edf3;
		font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
	}

	.week8-order-page {
		max-width: 560px;
		margin: 40px auto;
		padding: 24px;
		background: #141922;
		border: 1px solid #263041;
		border-radius: 16px;
		box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35);
	}

	h1 {
		margin: 0 0 20px;
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	form {
		display: grid;
		gap: 16px;
	}

	.field {
		display: grid;
		gap: 6px;
	}

	label {
		font-size: 0.9rem;
		font-weight: 600;
		color: #c9d4e3;
	}

	select,
	input {
		width: 100%;
		box-sizing: border-box;
		padding: 10px 12px;
		border-radius: 10px;
		border: 1px solid #334155;
		background: #0b0f16;
		color: #f8fafc;
		font-size: 0.95rem;
	}

	select:focus,
	input:focus {
		outline: 2px solid #7dd3fc;
		outline-offset: 1px;
		border-color: #7dd3fc;
	}

	input[aria-invalid='true'] {
		border-color: #f87171;
	}

	small {
		color: #94a3b8;
		font-size: 0.8rem;
	}

	button[type='submit'] {
		margin-top: 4px;
		padding: 11px 16px;
		border: 0;
		border-radius: 10px;
		background: #e2e8f0;
		color: #0b0f16;
		font-size: 0.95rem;
		font-weight: 700;
		cursor: pointer;
	}

	button[type='submit']:hover:not(:disabled) {
		background: #ffffff;
	}

	button[type='submit']:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.feedback {
		margin-top: 20px;
	}

	[role='alert'] {
		padding: 12px 14px;
		border-radius: 10px;
		background: rgba(248, 113, 113, 0.12);
		border: 1px solid rgba(248, 113, 113, 0.45);
		color: #fecaca;
	}

	[data-testid='order-receipt'] {
		padding: 16px;
		border-radius: 12px;
		background: #0d131c;
		border: 1px solid #243247;
	}

	[data-testid='order-receipt'] h2 {
		margin: 0 0 12px;
		font-size: 1rem;
		color: #86efac;
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 8px 16px;
		margin: 0;
	}

	dt {
		color: #94a3b8;
	}

	dd {
		margin: 0;
		text-align: right;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
</style>