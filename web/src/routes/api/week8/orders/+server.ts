import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { WEEK8_MOCK_CATALOG } from '../../../../lib/week8/mockCatalog';

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 99;

export const POST: RequestHandler = async ({ request }) => {
	let payload: unknown;

	try {
		payload = await request.json();
	} catch {
		return json(
			{
				error: 'INVALID_JSON',
				message: 'รูปแบบข้อมูลคำขอไม่ถูกต้อง กรุณาตรวจสอบสินค้าและจำนวน'
			},
			{ status: 422 }
		);
	}

	if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
		return json(
			{
				error: 'VALIDATION_FAILED',
				message: 'กรุณาตรวจสอบสินค้าและจำนวน (1-99)'
			},
			{ status: 422 }
		);
	}

	const record = payload as Record<string, unknown>;
	const productId = typeof record.productId === 'string' ? record.productId.trim() : '';
	const quantity = record.quantity;

	const product = WEEK8_MOCK_CATALOG.find((p) => p.id === productId);
	const isValidQuantity =
		typeof quantity === 'number' &&
		Number.isInteger(quantity) &&
		quantity >= MIN_QUANTITY &&
		quantity <= MAX_QUANTITY;

	if (!product || !isValidQuantity) {
		return json(
			{
				error: 'VALIDATION_FAILED',
				message: 'กรุณาตรวจสอบสินค้าและจำนวน (จำนวนเต็ม 1-99)'
			},
			{ status: 422 }
		);
	}

	const unitPrice = product.unitPrice;
	const totalPrice = unitPrice * quantity;
	const orderId = `MOCK-${Date.now()}`;

	return json(
		{
			orderId,
			orderStatus: 'MOCK_CREATED',
			productId: product.id,
			productName: product.name,
			quantity,
			unitPrice,
			totalPrice
		},
		{ status: 201 }
	);
};