export interface MockProduct {
	id: string;
	name: string;
	unitPrice: number;
}

export const WEEK8_MOCK_CATALOG: readonly MockProduct[] = [
	{ id: 'notebook-a5', name: 'สมุด', unitPrice: 129 },
	{ id: 'pen-gel', name: 'ปากกา', unitPrice: 35 },
	{ id: 'highlighter-set', name: 'ชุดปากกาเน้นข้อความ', unitPrice: 89 }
] as const;

export function findMockProduct(productId: string): MockProduct | undefined {
	return WEEK8_MOCK_CATALOG.find((item) => item.id === productId);
}